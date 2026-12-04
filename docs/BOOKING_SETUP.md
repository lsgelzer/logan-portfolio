# Booking & Contact Form Setup Guide

This guide walks you through setting up the custom booking system and contact form for logangelzer.com.

## Overview

The site uses Google APIs for:
- **Calendar** — Check availability, create events with Google Meet
- **Gmail** — Send contact form inquiries via email

## Three-Account Setup

| Account | Role | Scopes | Env Var |
|---------|------|--------|---------|
| `hello@logangelzer.com` | **Calendar** | calendar.readonly, calendar.events | `GOOGLE_REFRESH_TOKEN_HELLO` |
| `logan.gelzer@gmail.com` | **Email** | gmail.send | `GOOGLE_REFRESH_TOKEN_EMAIL` |
| `lsgelzer7@gmail.com` | **Busy times** | calendar.readonly | `GOOGLE_REFRESH_TOKEN_PERSONAL` |

### hello@logangelzer.com (Calendar)
- Has Google account and Google Calendar (but no Gmail)
- Creates booking events with Google Meet as organizer
- Checks free/busy across both calendars
- Uses `'primary'` calendar ID

### logan.gelzer@gmail.com (Email)
- Sends contact form emails via Gmail API
- Emails sent TO hello@logangelzer.com
- Reply-To set to visitor's email
- Display name: "Logan Gelzer"

### lsgelzer7@gmail.com (Busy times)
- Checked for scheduling conflicts
- Added as attendee to booking events
- Calendar read-only access

**Public contact email**: hello@logangelzer.com (shown on site, event descriptions)

---

## Independent Features

- **Booking** works with only the calendar tokens set (`GOOGLE_REFRESH_TOKEN_HELLO` required, `GOOGLE_REFRESH_TOKEN_PERSONAL` optional)
- **Contact form** works with only the email token set (`GOOGLE_REFRESH_TOKEN_EMAIL`)
- Each feature fails gracefully when its token is missing, showing a fallback

---

## Prerequisites

- Access to the Google Cloud Console
- Access to all three Google accounts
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
11. Add all three email addresses:
    - `hello@logangelzer.com`
    - `logan.gelzer@gmail.com`
    - `lsgelzer7@gmail.com`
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

2. You'll see three buttons. Click each one and authorize:

### hello@logangelzer.com (Calendar)
- Click **"hello@logangelzer.com (Calendar)"**
- Sign in with the hello@ Google account
- Authorize calendar access
- Copy the token and add to Vercel as `GOOGLE_REFRESH_TOKEN_HELLO`

### logan.gelzer@gmail.com (Email)
- Click **"logan.gelzer@gmail.com (Email)"**
- Sign in with the logan.gelzer@ account
- Authorize Gmail send access
- Copy the token and add to Vercel as `GOOGLE_REFRESH_TOKEN_EMAIL`

### lsgelzer7@gmail.com (Busy times)
- Click **"lsgelzer7@gmail.com (Busy times)"**
- Sign in with the lsgelzer7@ account
- Authorize calendar read access
- Copy the token and add to Vercel as `GOOGLE_REFRESH_TOKEN_PERSONAL`

---

## Step 7: Final Steps

1. **Redeploy** the Vercel project after adding all tokens

2. **Test the booking flow** at `/book`:
   - You should see available time slots
   - Book a test slot to verify it creates an event on hello@'s calendar

3. **Test the contact form**:
   - Submit a test inquiry
   - Check that hello@logangelzer.com receives the email

---

## Environment Variables Summary

| Variable | Required | Description |
|----------|----------|-------------|
| `GOOGLE_CLIENT_ID` | Yes | OAuth Client ID |
| `GOOGLE_CLIENT_SECRET` | Yes | OAuth Client Secret |
| `ADMIN_SECRET` | Yes | Secret for `/api/admin/oauth` route |
| `GOOGLE_REFRESH_TOKEN_HELLO` | For booking | Refresh token for hello@logangelzer.com |
| `GOOGLE_REFRESH_TOKEN_EMAIL` | For contact | Refresh token for logan.gelzer@gmail.com |
| `GOOGLE_REFRESH_TOKEN_PERSONAL` | Optional | Refresh token for lsgelzer7@gmail.com |

**Legacy support**: `GOOGLE_REFRESH_TOKEN_PRIMARY` is accepted as a fallback for `GOOGLE_REFRESH_TOKEN_EMAIL`.

---

## OAuth Scopes by Account

### hello@logangelzer.com (Calendar)
- `calendar.readonly` — Check availability
- `calendar.events` — Create events with Google Meet

### logan.gelzer@gmail.com (Email)
- `gmail.send` — Send contact form emails

### lsgelzer7@gmail.com (Busy times)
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
| `minimumNoticeHours` | 24 | Advance booking required |
| `bookingWindowDays` | 30 | How far ahead to show |
| `timezone` | America/New_York | Working hours timezone |
| `workingHours` | Mon-Fri 9am-5pm | Availability by day |

---

## How It Works

### Booking Flow
1. Visitor selects a slot on `/book`
2. `/api/booking/availability` checks free/busy via hello@'s token
3. `/api/booking/create` creates the event on hello@'s calendar
4. Event includes Google Meet link and lsgelzer7@ as attendee
5. Event description shows hello@logangelzer.com as contact

### Contact Form Flow
1. Visitor submits the contact form
2. `/api/contact` sends email via Gmail API using logan.gelzer@'s token
3. Email sent FROM logan.gelzer@gmail.com TO hello@logangelzer.com
4. Reply-To set to visitor's email address

---

## Troubleshooting

### "Calendar integration not configured"
- The `/book` page shows an email fallback
- Check that `GOOGLE_REFRESH_TOKEN_HELLO` is set in Vercel
- Redeploy after adding variables

### "Email service not configured"
- Contact form shows mailto fallback
- Check that `GOOGLE_REFRESH_TOKEN_EMAIL` is set
- Re-authorize logan.gelzer@gmail.com if needed

### "Access blocked: This app's request is invalid"
- The redirect URI doesn't match what's in Google Cloud Console
- Add the exact URI shown in the error to your OAuth client

### Need to re-authorize an account
- Visit `/api/admin/oauth?secret=...` and click the account to authorize
- The new token will replace the old one

### Rate limiting
- Booking: 10 requests/hour per IP
- Contact: 5 requests/hour per IP
- Configurable in the route files

---

## Security Notes

- **Never commit secrets** to version control
- The OAuth setup route is protected by `ADMIN_SECRET`
- Honeypot fields protect against spam bots
- Server-side availability check prevents double-booking
- No customer PII is logged
