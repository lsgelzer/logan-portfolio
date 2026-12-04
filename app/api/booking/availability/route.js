import { NextResponse } from 'next/server'

import { bookingConfig } from '@/lib/booking-config'
import { generateAvailableSlots, groupSlotsByDate } from '@/lib/booking-slots'

export const dynamic = 'force-dynamic'

function isCalendarConfigured() {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.GOOGLE_REFRESH_TOKEN_HELLO
  )
}

/**
 * GET /api/booking/availability
 * Returns available booking slots for the next booking window
 *
 * Uses hello@logangelzer.com (GOOGLE_REFRESH_TOKEN_HELLO) to check
 * free/busy across both calendars.
 */
export async function GET(request) {
  try {
    const { bookingWindowDays, calendars } = bookingConfig

    const now = new Date()
    const endDate = new Date(now.getTime() + bookingWindowDays * 24 * 60 * 60 * 1000)

    let busyPeriods = []
    let calendarConnected = false

    if (isCalendarConfigured()) {
      try {
        const { getAccessTokens, getFreeBusy } = await import('@/lib/google-calendar')
        const tokens = await getAccessTokens()

        if (tokens.hello) {
          const calendarIds = [calendars.primary, calendars.secondary].filter(Boolean)
          busyPeriods = await getFreeBusy(tokens.hello, calendarIds, now, endDate)
          calendarConnected = true
        }
      } catch (calendarError) {
        console.error('Calendar API error:', calendarError.message)
      }
    }

    if (!calendarConnected) {
      return NextResponse.json({
        success: true,
        configured: false,
        message: 'Calendar integration not configured. Please email to schedule.',
      })
    }

    const slots = generateAvailableSlots(now, endDate, busyPeriods)
    const groupedSlots = groupSlotsByDate(slots)

    return NextResponse.json({
      success: true,
      configured: true,
      timezone: bookingConfig.timezone,
      slotDuration: bookingConfig.slotDurationMinutes,
      dates: groupedSlots,
    })
  } catch (error) {
    console.error('Availability error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch availability' },
      { status: 500 }
    )
  }
}
