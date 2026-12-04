import { NextResponse } from 'next/server'

import { bookingConfig, getTomorrowDateString } from '@/lib/booking-config'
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
 * free/busy across all configured calendars.
 *
 * No same-day bookings: earliest slot is tomorrow in America/New_York.
 */
export async function GET(request) {
  try {
    const { bookingWindowDays } = bookingConfig

    const now = new Date()
    const endDate = new Date(now.getTime() + bookingWindowDays * 24 * 60 * 60 * 1000)

    let busyPeriods = []
    let calendarConnected = false
    let busyTimeErrors = []

    if (isCalendarConfigured()) {
      try {
        const { getAllBusyPeriods } = await import('@/lib/google-calendar')
        const result = await getAllBusyPeriods(now, endDate)

        if (result.configured) {
          busyPeriods = result.busyPeriods
          busyTimeErrors = result.errors
          calendarConnected = true

          if (busyTimeErrors.length > 0) {
            console.warn('[BOOKING] Some busy-time sources had errors:', busyTimeErrors)
          }
        }
      } catch (calendarError) {
        console.error('Calendar API error:', calendarError.message)
      }
    }

    if (!calendarConnected) {
      return NextResponse.json({
        success: true,
        configured: false,
        message: 'Calendar integration not configured.',
        minDate: getTomorrowDateString(),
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
      minDate: getTomorrowDateString(),
    })
  } catch (error) {
    console.error('Availability error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch availability' },
      { status: 500 }
    )
  }
}
