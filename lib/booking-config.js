/**
 * Booking Configuration
 * Centralized settings for the booking system.
 */

export const bookingConfig = {
  /**
   * Duration of booking slots in minutes
   */
  slotDurationMinutes: 30,

  /**
   * Buffer time between meetings in minutes
   */
  bufferMinutes: 15,

  /**
   * No same-day bookings. The earliest slot is the next calendar day
   * in America/New_York timezone.
   */
  noSameDayBookings: true,

  /**
   * How far in advance bookings can be made in days
   */
  bookingWindowDays: 30,

  /**
   * Working hours timezone
   */
  timezone: 'America/New_York',

  /**
   * Working hours configuration
   * Key is day of week (0 = Sunday, 1 = Monday, etc.)
   * Value is array of { start, end } in 24h format
   */
  workingHours: {
    0: [], // Sunday - not available
    1: [{ start: '09:00', end: '17:00' }], // Monday
    2: [{ start: '09:00', end: '17:00' }], // Tuesday
    3: [{ start: '09:00', end: '17:00' }], // Wednesday
    4: [{ start: '09:00', end: '17:00' }], // Thursday
    5: [{ start: '09:00', end: '17:00' }], // Friday
    6: [], // Saturday - not available
  },

  /**
   * Calendar IDs to check for availability
   * 'primary' refers to the authenticated user's default calendar
   */
  calendars: {
    primary: 'primary',
    secondary: 'lsgelzer7@gmail.com',
  },

  /**
   * Meeting details
   */
  meeting: {
    title: '30-min Discovery Call with Logan Gelzer',
    description: `Discovery call to discuss your Shopify project.

Agenda:
- Your current store/project situation
- Goals and challenges
- How I might be able to help
- Next steps and timeline

Looking forward to speaking with you!

—Logan Gelzer
Senior Shopify Expert
https://logangelzer.com
Contact: hello@logangelzer.com`,
  },

  /**
   * Rate limiting configuration
   */
  rateLimit: {
    maxRequestsPerHour: 10,
    maxBookingsPerDay: 3,
  },
}

/**
 * Get the earliest bookable date (tomorrow in America/New_York)
 * @returns {Date} - The start of tomorrow in ET as a UTC Date
 */
export function getEarliestBookableDate() {
  const now = new Date()
  const etFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: bookingConfig.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })

  const parts = etFormatter.formatToParts(now)
  const year = parseInt(parts.find((p) => p.type === 'year').value)
  const month = parseInt(parts.find((p) => p.type === 'month').value) - 1
  const day = parseInt(parts.find((p) => p.type === 'day').value)

  const tomorrowET = new Date(Date.UTC(year, month, day + 1, 5, 0, 0))

  return tomorrowET
}

/**
 * Get tomorrow's date string in YYYY-MM-DD format for the timezone
 * @returns {string} - Date string like "2026-12-05"
 */
export function getTomorrowDateString() {
  const now = new Date()
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000)
  const etFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: bookingConfig.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
  return etFormatter.format(tomorrow)
}

/**
 * Budget options for booking form (from $1,000)
 */
export const BOOKING_BUDGET_OPTIONS = [
  { value: '', label: 'Select a budget range' },
  { value: '1000-2500', label: '$1,000–$2,500' },
  { value: '2500-5000', label: '$2,500–$5,000' },
  { value: '5000-10000', label: '$5,000–$10,000' },
  { value: '10000-25000', label: '$10,000–$25,000' },
  { value: '25000+', label: '$25,000+' },
  { value: 'retainer', label: 'Ongoing retainer' },
]
