# Booking & Contact Form Setup Guide

This guide walks you through setting up the custom booking system and contact form for logangelzer.com.

## Overview

The site uses Google APIs for:
- **Calendar** — Check availability, create events with Google Meet
- **Gmail** — Send contact form inquiries and booking request emails

## Account Setup

| Account | Role | Scopes | Env Var |
|---------|------|--------|---------|
| `hello@logangelzer.com` | **Calendar** | calendar.readonly, calendar.events | `GOOGLE_REFRESH_TOKEN_HELLO` |
| `logan.gelzer@gmail.com` | **Email** | gmail.send | `GOOGLE_REFRESH_TOKEN_EMAIL` |
| `lsgelzer7@gmail.com` | **Busy times** | calendar.readonly | `GOOGLE_REFRESH_TOKEN_PERSONAL` |
| `logan@logo.media` | **Busy times** | calendar.readonly | `GOOGLE_REFRESH_TOKEN_LOGOMEDIA` |
| `logan@shoptechs.com` | **Busy times** | calendar.readonly | `GOOGLE_REFRESH_TOKEN_SHOPTECHS` |
| `info@shoptechs.com` | **Busy times** | calendar.readonly | `GOOGLE_REFRESH_TOKEN_SHOPTECHS_INFO` |

### hello@logangelzer.com (Calendar)
- Has Google account and Google Calendar (but no Gmail)
- Creates booking events with Google Meet as organizer
- Checks free/busy across all configured calendars
- Uses `'primary'` calendar ID

### logan.gelzer@gmail.com (Email)
- Sends contact form emails and booking request emails via Gmail API
- Emails sent TO hello@logangelzer.com
- Reply-To set to visitor's email
- Display name: "Logan Gelzer"

### Busy-Time Accounts
These accounts are checked for scheduling conflicts to prevent double-booking:
- `lsgelzer7@gmail.com` — Added as attendee to booking events
- `logan@logo.media` — Logo Media calendar
- `logan@shoptechs.com` — ShopTechs calendar
- `info@shoptechs.com` — ShopTechs info calendar

**Public contact email**: hello@logangelzer.com (shown on site, event descriptions)

---

## Shared Calendars (BUSY_CALENDAR_IDS)

If you have calendars shared with hello@logangelzer.com (free/busy access), you can check them all in a single API call without needing separate OAuth tokens.

Set `BUSY_CALENDAR_IDS` as a comma-separated list of calendar IDs:

```
BUSY_CALENDAR_IDS=team@company.com,projects@company.com
```

These will be queried using hello@'s token in the same freeBusy request.

---

## Booking Behavior

### No Same-Day Bookings
The earliest available slot is **tomorrow** in America/New_York timezone. This is enforced both in the UI (slot picker and request form date inputs) and on the server.

### Fallback Request Form
When the calendar token (`GOOGLE_REFRESH_TOKEN_HELLO`) is not configured, the `/book` page shows a **call request form** instead of the slot picker. Visitors can:
- Enter their name and email
- Provide their company/store URL
- Select 2-3 preferred dates and times (starting tomorrow)
- Add topic/notes

The form sends via the Gmail API (using `GOOGLE_REFRESH_TOKEN_EMAIL`) to hello@logangelzer.com.

### Error Handling
- If a busy-time source (OAuth token or shared calendar) errors, the system logs it but continues with other sources
- Missing tokens are skipped gracefully
- The slot picker still works with partial data, though some conflicts may not be detected

---

## Independent Features

- **Slot picker booking** requires `GOOGLE_REFRESH_TOKEN_HELLO`
- **Request form** and **contact form** require `GOOGLE_REFRESH_TOKEN_EMAIL`
- Busy-time tokens are optional — missing ones are skipped

---

## Prerequisites

- Access to the Google Cloud Console
- Access to all Google accounts you want to authorize
- Access to Vercel dashboard for environment variables

---

## Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click the project dropdown at the top → **New Project**
3. Name it: `Logan Portfolio`
4. Click **Create**
5. Make sure the new project is selected

---

## Step 2: Enable Required APIs

1. Go to **APIs & Services** → **Library**
2. Search for and enable each of these:
   - **Google Calendar API** — for booking availability and event creation
   - **Gmail API** — for contact form email delivery
3. Click each one and press **Enable**

---

## Step 3: Configure OAuth Consent Screen

1. Go to **APIs & Services** → **OAuth consent screen**
2. Select **External** user type → **Create**
3. Fill in the **App information**:
   - **App name**: `Logan Gelzer Booking`
   - **User support email**: `hello@logangelzer.com`
   - **App logo**: (optional)
4. Under **App domain**, add:
   - **Application home page**: `https://logangelzer.com`
5. **Developer contact information**:
   - Email: `hello@logangelzer.com`
6. Click **Save and Continue**

### Add Scopes

7. Click **Add or Remove Scopes**
8. Add these scopes (search or paste the full URLs):

   | Scope | Purpose |
   |-------|---------|
   | `https://www.googleapis.com/auth/calendar.readonly` | Read calendar availability |
   | `https://www.googleapis.com/auth/calendar.events` | Create calendar events |
   | `https://www.googleapis.com/auth/gmail.send` | Send contact form emails |

9. Click **Update** → **Save and Continue**

### Add Test Users

10. Click **Add Users**
11. Add all email addresses you want to authorize
12. Click **Save and Continue** → **Back to Dashboard**

> **Note**: While the app is in "Testing" mode, only these test users can authorize.

---

## Step 4: Create OAuth Credentials

1. Go to **APIs & Services** → **Credentials**
2. Click **Create Credentials** → **OAuth client ID**
3. Select **Web application**
4. Name it: `Logan Portfolio Web`
5. Under **Authorized redirect URIs**, add:

   ```
   https://logangelzer.com/api/admin/oauth
   ```

   If you use `www`:
   ```
   https://www.logangelzer.com/api/admin/oauth
   ```

   For local development (optional):
   ```
   http://localhost:3000/api/admin/oauth
   ```

6. Click **Create**
7. **Copy the Client ID and Client Secret** — you'll need these next

---

## Step 5: Set Environment Variables in Vercel

Go to your Vercel project → **Settings** → **Environment Variables**

Add these for **Production**, **Preview**, and **Development**:

| Variable | Value | Description |
|----------|-------|-------------|
| `GOOGLE_CLIENT_ID` | `xxx.apps.googleusercontent.com` | OAuth Client ID from Step 4 |
| `GOOGLE_CLIENT_SECRET` | `GOCSPX-xxx` | OAuth Client Secret from Step 4 |
| `ADMIN_SECRET` | *(generate one)* | Random secret for admin routes |

To generate `ADMIN_SECRET`, run this in your terminal:
```bash
openssl rand -hex 32
```

**Deploy the site** after adding these variables.

---

## Step 6: Obtain Refresh Tokens

After deploying with the environment variables:

1. Visit this URL (replace `YOUR_ADMIN_SECRET`):
   ```
   https://logangelzer.com/api/admin/oauth?secret=YOUR_ADMIN_SECRET
   ```

2. You'll see buttons for each account. Authorize the ones you need:

### Primary Accounts (Required)
- **hello@logangelzer.com (Calendar)** — Creates events, checks availability
- **logan.gelzer@gmail.com (Email)** — Sends contact and booking request emails

### Busy-Time Accounts (Optional)
- **lsgelzer7@gmail.com** — Personal calendar conflicts
- **logan@logo.media** — Logo Media calendar
- **logan@shoptechs.com** — ShopTechs calendar  
- **info@shoptechs.com** — ShopTechs info calendar

---

## Step 7: Final Steps

1. **Redeploy** the Vercel project after adding all tokens

2. **Test the booking flow** at `/book`:
   - With `GOOGLE_REFRESH_TOKEN_HELLO`: You should see the slot picker
   - Without it: You should see the request form

3. **Test the contact form** at `/#contact`:
   - Submit a test inquiry
   - Check that hello@logangelzer.com receives the email

---

## Environment Variables Summary

| Variable | Required | Description |
|----------|----------|-------------|
| `GOOGLE_CLIENT_ID` | Yes | OAuth Client ID |
| `GOOGLE_CLIENT_SECRET` | Yes | OAuth Client Secret |
| `ADMIN_SECRET` | Yes | Secret for `/api/admin/oauth` route |
| `GOOGLE_REFRESH_TOKEN_HELLO` | For slot picker | Refresh token for hello@logangelzer.com |
| `GOOGLE_REFRESH_TOKEN_EMAIL` | For contact/request forms | Refresh token for logan.gelzer@gmail.com |
| `GOOGLE_REFRESH_TOKEN_PERSONAL` | Optional | Refresh token for lsgelzer7@gmail.com |
| `GOOGLE_REFRESH_TOKEN_LOGOMEDIA` | Optional | Refresh token for logan@logo.media |
| `GOOGLE_REFRESH_TOKEN_SHOPTECHS` | Optional | Refresh token for logan@shoptechs.com |
| `GOOGLE_REFRESH_TOKEN_SHOPTECHS_INFO` | Optional | Refresh token for info@shoptechs.com |
| `BUSY_CALENDAR_IDS` | Optional | Comma-separated calendar IDs shared with hello@ |

**Legacy support**: `GOOGLE_REFRESH_TOKEN_PRIMARY` is accepted as a fallback for `GOOGLE_REFRESH_TOKEN_EMAIL`.

---

## OAuth Scopes by Account

### hello@logangelzer.com (Calendar)
- `calendar.readonly` — Check availability
- `calendar.events` — Create events with Google Meet

### logan.gelzer@gmail.com (Email)
- `gmail.send` — Send contact form and request emails

### All Busy-Time Accounts
- `calendar.readonly` — Check availability only

---

## Exact Authorized Redirect URI(s)

Add these to your OAuth client in Google Cloud Console:

**Production:**
```
https://logangelzer.com/api/admin/oauth
```

**If using www:**
```
https://www.logangelzer.com/api/admin/oauth
```

**Local development (optional):**
```
http://localhost:3000/api/admin/oauth
```

---

## Admin URL to Obtain Tokens

```
https://logangelzer.com/api/admin/oauth?secret=YOUR_ADMIN_SECRET
```

Replace `YOUR_ADMIN_SECRET` with the value you set in Vercel.

---

## Configuration

Edit `lib/booking-config.js` to customize:

| Setting | Default | Description |
|---------|---------|-------------|
| `slotDurationMinutes` | 30 | Length of each slot |
| `bufferMinutes` | 15 | Gap between meetings |
| `noSameDayBookings` | true | Earliest slot is tomorrow |
| `bookingWindowDays` | 30 | How far ahead to show |
| `timezone` | America/New_York | Working hours timezone |
| `workingHours` | Mon-Fri 9am-5pm | Availability by day |

---

## How It Works

### Slot Picker Booking Flow
1. Visitor selects a slot on `/book`
2. `/api/booking/availability` checks free/busy across all configured calendars
3. `/api/booking/create` creates the event on hello@'s calendar
4. Event includes Google Meet link and lsgelzer7@ as attendee
5. Event description shows hello@logangelzer.com as contact

### Call Request Form Flow (Fallback)
1. When calendar token is missing, `/book` shows a request form
2. Visitor enters name, email, company, preferred times, and notes
3. `/api/book-request` sends email via Gmail API (logan.gelzer@)
4. Email sent TO hello@logangelzer.com with Reply-To: visitor

### Contact Form Flow
1. Visitor submits the contact form at `/#contact`
2. `/api/contact` sends email via Gmail API (logan.gelzer@)
3. Email sent FROM logan.gelzer@gmail.com TO hello@logangelzer.com
4. Reply-To set to visitor's email address

---

## Troubleshooting

### "No slot picker, only request form"
- Check that `GOOGLE_REFRESH_TOKEN_HELLO` is set in Vercel
- Redeploy after adding the variable

### "Email service not configured" on forms
- Check that `GOOGLE_REFRESH_TOKEN_EMAIL` is set
- Re-authorize logan.gelzer@gmail.com if needed

### "Access blocked: This app's request is invalid"
- The redirect URI doesn't match what's in Google Cloud Console
- Add the exact URI shown in the error to your OAuth client

### Need to re-authorize an account
- Visit `/api/admin/oauth?secret=...` and click the account to authorize
- The new token will replace the old one

### Some busy times not detected
- Check the server logs for `[BUSY-TIME ERROR]` messages
- Ensure the account tokens are set and valid
- For shared calendars, ensure they're in `BUSY_CALENDAR_IDS`

### Rate limiting
- Booking: 10 requests/hour per IP
- Contact/Request: 5 requests/hour per IP
- Configurable in the route files

---

## Security Notes

- **Never commit secrets** to version control
- The OAuth setup route is protected by `ADMIN_SECRET`
- Honeypot fields protect against spam bots
- Server-side validation prevents same-day bookings
- No customer PII is logged
