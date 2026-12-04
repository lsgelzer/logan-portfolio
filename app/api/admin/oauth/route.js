import { NextResponse } from 'next/server'

/**
 * OAuth Setup Helper
 *
 * This route helps obtain Google OAuth refresh tokens for calendar and email access.
 * Protected by ADMIN_SECRET environment variable.
 *
 * Accounts:
 * - hello@logangelzer.com (Calendar) - creates events, checks free/busy
 * - logan.gelzer@gmail.com (Email) - sends contact form emails
 * - lsgelzer7@gmail.com (Busy times) - checked for conflicts
 * - logan@logo.media (Busy times) - checked for conflicts
 * - logan@shoptechs.com (Busy times) - checked for conflicts
 * - info@shoptechs.com (Busy times) - checked for conflicts
 *
 * Usage:
 * 1. Set up Google Cloud project and OAuth credentials
 * 2. Set ADMIN_SECRET, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET env vars
 * 3. Visit /api/admin/oauth?secret=YOUR_ADMIN_SECRET
 * 4. Authorize each account
 * 5. Copy the refresh tokens to your Vercel env vars
 */

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'

const ACCOUNT_CONFIG = {
  hello: {
    email: 'hello@logangelzer.com',
    label: 'Calendar',
    description: 'Creates booking events with Google Meet',
    scopes: [
      'https://www.googleapis.com/auth/calendar.readonly',
      'https://www.googleapis.com/auth/calendar.events',
    ],
    envVar: 'GOOGLE_REFRESH_TOKEN_HELLO',
    category: 'primary',
  },
  email: {
    email: 'logan.gelzer@gmail.com',
    label: 'Email',
    description: 'Sends contact form and booking request emails',
    scopes: [
      'https://www.googleapis.com/auth/gmail.send',
    ],
    envVar: 'GOOGLE_REFRESH_TOKEN_EMAIL',
    category: 'primary',
  },
  personal: {
    email: 'lsgelzer7@gmail.com',
    label: 'Busy times',
    description: 'Checked for scheduling conflicts',
    scopes: [
      'https://www.googleapis.com/auth/calendar.readonly',
    ],
    envVar: 'GOOGLE_REFRESH_TOKEN_PERSONAL',
    category: 'busy',
  },
  logomedia: {
    email: 'logan@logo.media',
    label: 'Busy times',
    description: 'Checked for scheduling conflicts',
    scopes: [
      'https://www.googleapis.com/auth/calendar.readonly',
    ],
    envVar: 'GOOGLE_REFRESH_TOKEN_LOGOMEDIA',
    category: 'busy',
  },
  shoptechs: {
    email: 'logan@shoptechs.com',
    label: 'Busy times',
    description: 'Checked for scheduling conflicts',
    scopes: [
      'https://www.googleapis.com/auth/calendar.readonly',
    ],
    envVar: 'GOOGLE_REFRESH_TOKEN_SHOPTECHS',
    category: 'busy',
  },
  shoptechs_info: {
    email: 'info@shoptechs.com',
    label: 'Busy times',
    description: 'Checked for scheduling conflicts',
    scopes: [
      'https://www.googleapis.com/auth/calendar.readonly',
    ],
    envVar: 'GOOGLE_REFRESH_TOKEN_SHOPTECHS_INFO',
    category: 'busy',
  },
}

function getBaseUrl(request) {
  const host = request.headers.get('host')
  const proto = request.headers.get('x-forwarded-proto') || 'https'
  return `${proto}://${host}`
}

export async function GET(request) {
  const { searchParams } = new URL(request.url)
  const secret = searchParams.get('secret')
  const account = searchParams.get('account')
  const code = searchParams.get('code')
  const state = searchParams.get('state')

  const adminSecret = process.env.ADMIN_SECRET
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET

  if (!adminSecret) {
    return NextResponse.json(
      { error: 'ADMIN_SECRET not configured' },
      { status: 500 }
    )
  }

  if (!clientId || !clientSecret) {
    return NextResponse.json(
      { error: 'Google OAuth credentials not configured' },
      { status: 500 }
    )
  }

  if (code && state) {
    let parsedState
    try {
      parsedState = JSON.parse(Buffer.from(state, 'base64').toString())
    } catch {
      return NextResponse.json({ error: 'Invalid state' }, { status: 400 })
    }

    if (parsedState.secret !== adminSecret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const baseUrl = getBaseUrl(request)
    const redirectUri = `${baseUrl}/api/admin/oauth`

    try {
      const tokenResponse = await fetch(GOOGLE_TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      })

      const tokens = await tokenResponse.json()

      if (tokens.error) {
        return NextResponse.json(
          { error: tokens.error_description || tokens.error },
          { status: 400 }
        )
      }

      const config = ACCOUNT_CONFIG[parsedState.account]
      const envVar = config?.envVar || 'GOOGLE_REFRESH_TOKEN'

      return new NextResponse(
        `<!DOCTYPE html>
<html>
<head>
  <title>OAuth Success</title>
  <style>
    body { font-family: system-ui; max-width: 600px; margin: 40px auto; padding: 20px; }
    pre { background: #f5f5f5; padding: 16px; border-radius: 8px; overflow-x: auto; word-break: break-all; white-space: pre-wrap; }
    .success { color: #059669; }
    code { font-size: 14px; }
    .label { display: inline-block; background: #e5e7eb; padding: 2px 8px; border-radius: 4px; font-size: 12px; margin-left: 8px; }
  </style>
</head>
<body>
  <h1 class="success">✓ OAuth Authorization Successful</h1>
  <p>Account: <strong>${config?.email || parsedState.account}</strong> <span class="label">${config?.label || ''}</span></p>
  <h2>Refresh Token</h2>
  <p>Add this to your Vercel environment variables as:</p>
  <pre><code>${envVar}=${tokens.refresh_token}</code></pre>
  <p><strong>Important:</strong> Keep this token secret. Do not commit it to version control.</p>
  <h2>Next Steps</h2>
  <ol>
    <li>Go to your Vercel project dashboard</li>
    <li>Navigate to Settings → Environment Variables</li>
    <li>Add the environment variable shown above</li>
    <li>Redeploy your project</li>
  </ol>
  <p><a href="/api/admin/oauth?secret=${encodeURIComponent(parsedState.secret)}">← Authorize another account</a></p>
</body>
</html>`,
        {
          headers: { 'Content-Type': 'text/html' },
        }
      )
    } catch (error) {
      return NextResponse.json(
        { error: 'Failed to exchange code for tokens' },
        { status: 500 }
      )
    }
  }

  if (secret !== adminSecret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!account || !ACCOUNT_CONFIG[account]) {
    const primaryAccounts = Object.entries(ACCOUNT_CONFIG).filter(([, c]) => c.category === 'primary')
    const busyAccounts = Object.entries(ACCOUNT_CONFIG).filter(([, c]) => c.category === 'busy')

    return new NextResponse(
      `<!DOCTYPE html>
<html>
<head>
  <title>OAuth Setup</title>
  <style>
    body { font-family: system-ui; max-width: 600px; margin: 40px auto; padding: 20px; }
    a { color: #059669; }
    .btn { display: block; background: #059669; color: white; padding: 16px 24px; text-decoration: none; border-radius: 8px; margin: 12px 0; }
    .btn:hover { background: #047857; }
    .btn.secondary { background: #6b7280; }
    .btn.secondary:hover { background: #4b5563; }
    .btn small { display: block; font-weight: normal; opacity: 0.9; margin-top: 4px; }
    .section { margin-top: 32px; }
    .section h2 { font-size: 16px; color: #374151; margin-bottom: 8px; }
    .note { background: #fef3c7; padding: 12px 16px; border-radius: 8px; margin-top: 24px; font-size: 14px; }
  </style>
</head>
<body>
  <h1>Google OAuth Setup</h1>
  
  <div class="section">
    <h2>Primary Accounts (Required)</h2>
    ${primaryAccounts.map(([key, config]) => `
    <a class="btn" href="/api/admin/oauth?secret=${encodeURIComponent(secret)}&account=${key}">
      ${config.email} (${config.label})
      <small>${config.description}</small>
    </a>`).join('')}
  </div>
  
  <div class="section">
    <h2>Busy-Time Accounts (Optional)</h2>
    <p style="font-size: 14px; color: #6b7280; margin-bottom: 12px;">These calendars are checked for scheduling conflicts.</p>
    ${busyAccounts.map(([key, config]) => `
    <a class="btn secondary" href="/api/admin/oauth?secret=${encodeURIComponent(secret)}&account=${key}">
      ${config.email} (${config.label})
      <small>${config.description}</small>
    </a>`).join('')}
  </div>
  
  <div class="note">
    <strong>Note:</strong> Booking works with the calendar token (hello@). Contact form works with the email token (logan.gelzer@). Busy-time tokens are optional — missing ones are skipped gracefully.
  </div>
</body>
</html>`,
      {
        headers: { 'Content-Type': 'text/html' },
      }
    )
  }

  const config = ACCOUNT_CONFIG[account]
  const baseUrl = getBaseUrl(request)
  const redirectUri = `${baseUrl}/api/admin/oauth`

  const authState = Buffer.from(
    JSON.stringify({ secret, account })
  ).toString('base64')

  const authUrl = new URL(GOOGLE_AUTH_URL)
  authUrl.searchParams.set('client_id', clientId)
  authUrl.searchParams.set('redirect_uri', redirectUri)
  authUrl.searchParams.set('response_type', 'code')
  authUrl.searchParams.set('scope', config.scopes.join(' '))
  authUrl.searchParams.set('access_type', 'offline')
  authUrl.searchParams.set('prompt', 'consent')
  authUrl.searchParams.set('state', authState)
  authUrl.searchParams.set('login_hint', config.email)

  return NextResponse.redirect(authUrl.toString())
}
