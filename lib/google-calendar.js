/**
 * Google Calendar API utilities
 * Handles OAuth token refresh and Calendar API calls
 *
 * Account roles:
 * - hello@logangelzer.com (GOOGLE_REFRESH_TOKEN_HELLO): Calendar owner, creates events
 * - lsgelzer7@gmail.com (GOOGLE_REFRESH_TOKEN_PERSONAL): Busy times only
 * - logan@logo.media (GOOGLE_REFRESH_TOKEN_LOGOMEDIA): Busy times only
 * - logan@shoptechs.com (GOOGLE_REFRESH_TOKEN_SHOPTECHS): Busy times only
 * - info@shoptechs.com (GOOGLE_REFRESH_TOKEN_SHOPTECHS_INFO): Busy times only
 *
 * Additional busy calendars can be added via BUSY_CALENDAR_IDS env var
 * (comma-separated calendar IDs shared with hello@).
 */

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'
const GOOGLE_CALENDAR_API = 'https://www.googleapis.com/calendar/v3'

/**
 * Get OAuth credentials from environment
 */
function getCredentials() {
  const clientId = process.env.GOOGLE_CLIENT_ID
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET

  const busyTimeTokens = {
    hello: process.env.GOOGLE_REFRESH_TOKEN_HELLO,
    personal: process.env.GOOGLE_REFRESH_TOKEN_PERSONAL,
    logomedia: process.env.GOOGLE_REFRESH_TOKEN_LOGOMEDIA,
    shoptechs: process.env.GOOGLE_REFRESH_TOKEN_SHOPTECHS,
    shoptechs_info: process.env.GOOGLE_REFRESH_TOKEN_SHOPTECHS_INFO,
  }

  const sharedCalendarIds = process.env.BUSY_CALENDAR_IDS
    ? process.env.BUSY_CALENDAR_IDS.split(',').map((id) => id.trim()).filter(Boolean)
    : []

  if (!clientId || !clientSecret) {
    throw new Error('Missing Google OAuth credentials (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET)')
  }

  return {
    clientId,
    clientSecret,
    busyTimeTokens,
    sharedCalendarIds,
  }
}

/**
 * Exchange refresh token for access token
 */
async function getAccessToken(refreshToken) {
  if (!refreshToken) {
    return null
  }

  const { clientId, clientSecret } = getCredentials()

  try {
    const response = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      console.error('Token refresh failed:', error)
      return null
    }

    const data = await response.json()
    return data.access_token
  } catch (error) {
    console.error('Token refresh error:', error.message)
    return null
  }
}

/**
 * Get access tokens for all configured accounts
 */
export async function getAccessTokens() {
  const { busyTimeTokens } = getCredentials()

  const tokenPromises = Object.entries(busyTimeTokens).map(async ([name, refreshToken]) => {
    const accessToken = refreshToken ? await getAccessToken(refreshToken) : null
    return [name, accessToken]
  })

  const results = await Promise.all(tokenPromises)
  return Object.fromEntries(results)
}

/**
 * Check free/busy status for a single calendar
 * @param {string} accessToken - OAuth access token
 * @param {string[]} calendarIds - Calendar IDs to check
 * @param {Date} timeMin - Start of time range
 * @param {Date} timeMax - End of time range
 * @returns {Array<{start: string, end: string}>} - Array of busy periods
 */
async function getFreeBusySingle(accessToken, calendarIds, timeMin, timeMax) {
  const response = await fetch(`${GOOGLE_CALENDAR_API}/freeBusy`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      timeMin: timeMin.toISOString(),
      timeMax: timeMax.toISOString(),
      items: calendarIds.map((id) => ({ id })),
    }),
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to get free/busy: ${error}`)
  }

  const data = await response.json()

  const allBusyPeriods = []
  for (const calendarId of calendarIds) {
    const calendar = data.calendars?.[calendarId]
    if (calendar?.busy) {
      allBusyPeriods.push(...calendar.busy)
    }
  }

  return allBusyPeriods
}

/**
 * Check free/busy status across ALL configured calendars
 * Merges busy periods from:
 * - hello@'s calendar (primary)
 * - All configured busy-time accounts
 * - Any shared calendars in BUSY_CALENDAR_IDS
 *
 * If a configured source errors, we log it loudly but continue.
 * We don't block the entire day on error — just log which source failed.
 *
 * @param {Date} timeMin - Start of time range
 * @param {Date} timeMax - End of time range
 * @returns {Object} - { busyPeriods: Array, errors: Array }
 */
export async function getAllBusyPeriods(timeMin, timeMax) {
  const tokens = await getAccessTokens()
  const { sharedCalendarIds } = getCredentials()
  const { calendars } = await import('./booking-config.js').then((m) => m.bookingConfig)

  const allBusyPeriods = []
  const errors = []

  if (!tokens.hello) {
    errors.push({ source: 'hello@logangelzer.com', error: 'Token not configured' })
    return { busyPeriods: [], errors, configured: false }
  }

  const busyTimeSources = [
    { name: 'hello@logangelzer.com', token: tokens.hello, calendarIds: [calendars.primary] },
    { name: 'lsgelzer7@gmail.com', token: tokens.personal, calendarIds: ['primary'] },
    { name: 'logan@logo.media', token: tokens.logomedia, calendarIds: ['primary'] },
    { name: 'logan@shoptechs.com', token: tokens.shoptechs, calendarIds: ['primary'] },
    { name: 'info@shoptechs.com', token: tokens.shoptechs_info, calendarIds: ['primary'] },
  ]

  if (sharedCalendarIds.length > 0) {
    busyTimeSources.push({
      name: 'BUSY_CALENDAR_IDS (shared)',
      token: tokens.hello,
      calendarIds: sharedCalendarIds,
    })
  }

  for (const source of busyTimeSources) {
    if (!source.token) {
      continue
    }

    try {
      const busy = await getFreeBusySingle(source.token, source.calendarIds, timeMin, timeMax)
      allBusyPeriods.push(...busy)
    } catch (error) {
      console.error(`[BUSY-TIME ERROR] ${source.name}: ${error.message}`)
      errors.push({ source: source.name, error: error.message })
    }
  }

  return { busyPeriods: allBusyPeriods, errors, configured: true }
}

/**
 * Legacy function for backwards compatibility
 */
export async function getFreeBusy(accessToken, calendarIds, timeMin, timeMax) {
  return getFreeBusySingle(accessToken, calendarIds, timeMin, timeMax)
}

/**
 * Check if a specific time slot is available across all calendars
 * @param {Date} startTime - Start of slot
 * @param {Date} endTime - End of slot
 * @returns {boolean} - True if slot is free
 */
export async function isSlotAvailable(startTime, endTime) {
  const { busyPeriods, configured } = await getAllBusyPeriods(startTime, endTime)

  if (!configured) {
    throw new Error('Calendar integration not configured')
  }

  for (const busy of busyPeriods) {
    const busyStart = new Date(busy.start)
    const busyEnd = new Date(busy.end)

    if (startTime < busyEnd && endTime > busyStart) {
      return false
    }
  }

  return true
}

/**
 * Create a calendar event with Google Meet
 * @param {Object} params - Event parameters
 * @returns {Object} - Created event details
 */
export async function createCalendarEvent({
  summary,
  description,
  startTime,
  endTime,
  attendeeEmail,
  attendeeName,
}) {
  const tokens = await getAccessTokens()
  const { calendars, meeting } = await import('./booking-config.js').then((m) => m.bookingConfig)

  if (!tokens.hello) {
    throw new Error('Calendar integration not configured')
  }

  const event = {
    summary: summary || meeting.title,
    description: description || meeting.description,
    start: {
      dateTime: startTime.toISOString(),
      timeZone: 'UTC',
    },
    end: {
      dateTime: endTime.toISOString(),
      timeZone: 'UTC',
    },
    attendees: [
      { email: attendeeEmail, displayName: attendeeName },
      { email: calendars.secondary },
    ],
    conferenceData: {
      createRequest: {
        requestId: `booking-${Date.now()}-${Math.random().toString(36).slice(2)}`,
        conferenceSolutionKey: { type: 'hangoutsMeet' },
      },
    },
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'email', minutes: 24 * 60 },
        { method: 'popup', minutes: 30 },
      ],
    },
  }

  const response = await fetch(
    `${GOOGLE_CALENDAR_API}/calendars/${encodeURIComponent(calendars.primary)}/events?conferenceDataVersion=1&sendUpdates=all`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tokens.hello}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(event),
    }
  )

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to create event: ${error}`)
  }

  const createdEvent = await response.json()

  return {
    id: createdEvent.id,
    htmlLink: createdEvent.htmlLink,
    meetLink: createdEvent.hangoutLink || createdEvent.conferenceData?.entryPoints?.[0]?.uri,
    start: createdEvent.start.dateTime,
    end: createdEvent.end.dateTime,
  }
}
