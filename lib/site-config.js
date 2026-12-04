/**
 * Site Configuration
 * Centralized configuration for external services and contact settings.
 *
 * Environment Variables:
 * - NEXT_PUBLIC_BOOKING_URL: Calendar/scheduling URL (e.g., Calendly, Cal.com)
 * - NEXT_PUBLIC_GA4_MEASUREMENT_ID: Google Analytics 4 measurement ID (e.g., G-XXXXXXXXXX)
 * - NEXT_PUBLIC_FORM_ENDPOINT: Form submission endpoint (e.g., Formspree, Netlify Forms)
 */

export const siteConfig = {
  /**
   * Booking/scheduling URL for "Book a call" CTAs.
   * Defaults to built-in /book page. Override with NEXT_PUBLIC_BOOKING_URL
   * to use an external service (e.g., Calendly).
   */
  bookingUrl: process.env.NEXT_PUBLIC_BOOKING_URL || '/book',

  /**
   * Google Analytics 4 measurement ID.
   * TODO: Set NEXT_PUBLIC_GA4_MEASUREMENT_ID in Vercel environment variables
   * Example: G-XXXXXXXXXX
   */
  ga4MeasurementId: process.env.NEXT_PUBLIC_GA4_MEASUREMENT_ID || null,

  /**
   * Form submission endpoint for project inquiries.
   * If NEXT_PUBLIC_FORM_ENDPOINT is set, uses that external service.
   * Otherwise, uses built-in /api/contact route (requires Gmail OAuth setup).
   * Example: https://formspree.io/f/xxxxxxxx
   */
  formEndpoint: process.env.NEXT_PUBLIC_FORM_ENDPOINT || '/api/contact',

  /**
   * Contact email for mailto fallback and display
   */
  contactEmail: 'hello@logangelzer.com',

  /**
   * Rates and minimums for display
   */
  rates: {
    hourly: 100,
    minimum: 1000,
  },
}

/**
 * Get the booking URL. Defaults to /book, can be overridden via NEXT_PUBLIC_BOOKING_URL.
 */
export function getBookingHref() {
  return siteConfig.bookingUrl || '/book'
}

/**
 * Check if external booking is configured
 */
export function hasExternalBooking() {
  return Boolean(siteConfig.bookingUrl)
}

/**
 * Budget options for project inquiry form
 */
export const BUDGET_OPTIONS = [
  { value: '', label: 'Select a budget range' },
  { value: '1000-2500', label: '$1,000–$2,500' },
  { value: '2500-5000', label: '$2,500–$5,000' },
  { value: '5000-10000', label: '$5,000–$10,000' },
  { value: '10000-25000', label: '$10,000–$25,000' },
  { value: '25000+', label: '$25,000+' },
  { value: 'retainer', label: 'Ongoing retainer' },
]
