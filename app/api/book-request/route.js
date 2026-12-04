import { NextResponse } from 'next/server'

import { bookingConfig, getTomorrowDateString } from '@/lib/booking-config'
import { siteConfig } from '@/lib/site-config'

export const dynamic = 'force-dynamic'

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'
const GMAIL_SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send'

const rateLimitMap = new Map()

function checkRateLimit(ip) {
  const now = Date.now()
  const hourAgo = now - 60 * 60 * 1000

  if (!rateLimitMap.has(ip)) {
    rateLimitMap.set(ip, [])
  }

  const requests = rateLimitMap.get(ip).filter((t) => t > hourAgo)
  rateLimitMap.set(ip, requests)

  if (requests.length >= 5) {
    return false
  }

  requests.push(now)
  return true
}

function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

function sanitizeInput(str) {
  if (!str) return ''
  return str.replace(/[<>]/g, '').trim().slice(0, 2000)
}

function isValidFutureDate(dateStr) {
  const tomorrow = getTomorrowDateString()
  return dateStr >= tomorrow
}

async function getAccessToken() {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET
  const refreshToken =
    process.env.GOOGLE_REFRESH_TOKEN_EMAIL || process.env.GOOGLE_REFRESH_TOKEN_PRIMARY

  if (!clientId || !clientSecret || !refreshToken) {
    return null
  }

  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  })

  if (!response.ok) {
    console.error('Failed to get access token:', await response.text())
    return null
  }

  const data = await response.json()
  return data.access_token
}

function formatPreferredTimes(times) {
  return times
    .filter((t) => t.date && t.time)
    .map((t, i) => `${i + 1}. ${t.date} at ${t.time}`)
    .join('\n')
}

function createEmailMessage({ name, email, company, notes, preferredTimes, timezone }) {
  const subject = `Call Request from ${name}`
  const bodyLines = [
    `New call request from the website:`,
    '',
    `Name: ${name}`,
    `Email: ${email}`,
  ]

  if (company) bodyLines.push(`Company/Store: ${company}`)
  bodyLines.push(`Timezone: ${timezone}`)
  bodyLines.push('')

  if (preferredTimes && preferredTimes.length > 0) {
    const formattedTimes = formatPreferredTimes(preferredTimes)
    if (formattedTimes) {
      bodyLines.push('Preferred times:')
      bodyLines.push(formattedTimes)
      bodyLines.push('')
    }
  }

  if (notes) {
    bodyLines.push('Topic/Notes:')
    bodyLines.push(notes)
  }

  const body = bodyLines.join('\n')

  const emailContent = [
    'From: "Logan Gelzer" <logan.gelzer@gmail.com>',
    `To: ${siteConfig.contactEmail}`,
    `Reply-To: ${email}`,
    `Subject: ${subject}`,
    'Content-Type: text/plain; charset=utf-8',
    '',
    body,
  ].join('\r\n')

  return Buffer.from(emailContent).toString('base64url')
}

async function sendViaGmail(formData) {
  const accessToken = await getAccessToken()

  if (!accessToken) {
    return { success: false, error: 'Email service not configured' }
  }

  const rawMessage = createEmailMessage(formData)

  const response = await fetch(GMAIL_SEND_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ raw: rawMessage }),
  })

  if (!response.ok) {
    const error = await response.text()
    console.error('Gmail API error:', error)
    return { success: false, error: 'Failed to send message' }
  }

  return { success: true }
}

/**
 * POST /api/book-request
 * Handles call request form submissions when calendar is not connected
 *
 * Uses logan.gelzer@gmail.com (GOOGLE_REFRESH_TOKEN_EMAIL) to send emails
 * TO hello@logangelzer.com with Reply-To set to the visitor's email.
 */
export async function POST(request) {
  try {
    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0] ||
      request.headers.get('x-real-ip') ||
      'unknown'

    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { success: false, error: 'Too many requests. Please try again later.' },
        { status: 429 }
      )
    }

    const body = await request.json()
    const { name, email, company, notes, preferredTimes, timezone, website } = body

    // Honeypot check
    if (website) {
      console.log('Honeypot triggered')
      return NextResponse.json(
        { success: false, error: 'Invalid submission' },
        { status: 400 }
      )
    }

    // Validation
    if (!name || name.trim().length < 2) {
      return NextResponse.json(
        { success: false, error: 'Please enter your name' },
        { status: 400 }
      )
    }

    if (!email || !validateEmail(email)) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid email address' },
        { status: 400 }
      )
    }

    if (!preferredTimes || !Array.isArray(preferredTimes)) {
      return NextResponse.json(
        { success: false, error: 'Please select at least one preferred time' },
        { status: 400 }
      )
    }

    const validTimes = preferredTimes.filter((t) => t.date && t.time)
    if (validTimes.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Please select at least one preferred date and time' },
        { status: 400 }
      )
    }

    for (const time of validTimes) {
      if (!isValidFutureDate(time.date)) {
        return NextResponse.json(
          { success: false, error: 'Preferred dates must be tomorrow or later' },
          { status: 400 }
        )
      }
    }

    const sanitizedData = {
      name: sanitizeInput(name),
      email: email.trim(),
      company: sanitizeInput(company),
      notes: sanitizeInput(notes),
      preferredTimes: validTimes.map((t) => ({
        date: t.date,
        time: sanitizeInput(t.time),
      })),
      timezone: sanitizeInput(timezone) || bookingConfig.timezone,
    }

    const result = await sendViaGmail(sanitizedData)

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error,
        },
        { status: 503 }
      )
    }

    return NextResponse.json({
      success: true,
      message: "Thanks! I'll review your request and send a calendar invite soon.",
    })
  } catch (error) {
    console.error('Book request error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Something went wrong. Please try again.',
      },
      { status: 500 }
    )
  }
}
