# Booking & Contact Form Setup Guide

This guide walks you through setting up the custom booking system and contact form for logangelzer.com.

## Overview

The site uses Google APIs for:
- **Calendar** — Check availability across two calendars, create events with Google Meet
- **Gmail** — Send contact form inquiries via email

Both features use the same OAuth credentials but require different scopes.

## Prerequisites

- Access to the Google Cloud Console
- Access to both Google accounts:
  - `hello@logangelzer.com` (primary — creates events, sends emails)
  - `lsgelzer7@gmail.com` (secondary — checked for conflicts, added as attendee)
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
11. Add both email addresses:
    - `hello@logangelzer.com`
    - `lsgelzer7@gmail.com`
12. Click **Save and Continue** → **Back to Dashboard**

> **Note**: While the app is in "Testing" mode, only these test users can authorize.
> To allow anyone to use the booking form, you'll need to publish the app (see Step 7).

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

### Authorize the hello@ account (Calendar + Gmail)

1. Visit this URL (replace `YOUR_ADMIN_SECRET`):
   ```
   https://logangelzer.com/api/admin/oauth?secret=YOUR_ADMIN_SECRET
   ```

2. Click **"hello@logangelzer.com (Primary)"**

3. Sign in with the `hello@logangelzer.com` Google account

4. Review the permissions:
   - See and download your calendars
   - See, edit, share, and delete calendars you can access
   - Send email on your behalf

5. Click **Allow**

6. Copy the refresh token shown on the success page

7. Add it to Vercel as:
   ```
   GOOGLE_REFRESH_TOKEN_HELLO=<the refresh token>
   ```

### Authorize the personal account (Calendar only)

8. Go back to the OAuth URL and click **"lsgelzer7@gmail.com (Secondary)"**

9. Sign in and authorize (this one only requests calendar access)

10. Add the token to Vercel as:
    ```
    GOOGLE_REFRESH_TOKEN_PERSONAL=<the refresh token>
    ```

---

## Step 7: Final Steps

1. **Redeploy** the Vercel project after adding all 5 environment variables

2. **Test the booking flow** at `/book`:
   - You should see available time slots
   - Book a test slot to verify it creates an event

3. **Test the contact form**:
   - Submit a test inquiry
   - Check that hello@logangelzer.com receives the email

### Publish the OAuth App (Optional)

If the app is still in "Testing" mode, only the two test users can authorize.
This is fine for the booking system (Logan uses it), but if you want the contact
form to work without any OAuth errors, you may want to publish:

1. Go to **OAuth consent screen** → **Publishing status**
2. Click **Publish App**
3. For sensitive scopes, Google may require verification

---

## Environment Variables Summary

| Variable | Required | Description |
|----------|----------|-------------|
| `GOOGLE_CLIENT_ID` | Yes | OAuth Client ID |
| `GOOGLE_CLIENT_SECRET` | Yes | OAuth Client Secret |
| `ADMIN_SECRET` | Yes | Secret for `/api/admin/oauth` route |
| `GOOGLE_REFRESH_TOKEN_HELLO` | Yes | Refresh token for hello@logangelzer.com |
| `GOOGLE_REFRESH_TOKEN_PERSONAL` | Yes | Refresh token for lsgelzer7@gmail.com |
| `NEXT_PUBLIC_GA4_MEASUREMENT_ID` | No | Google Analytics 4 (e.g., `G-XXXXXXXXXX`) |
| `NEXT_PUBLIC_BOOKING_URL` | No | Override booking URL (default: `/book`) |
| `NEXT_PUBLIC_FORM_ENDPOINT` | No | Override contact form (default: `/api/contact`) |

---

## OAuth Scopes Reference

### hello@logangelzer.com (Primary)
- `calendar.readonly` — Check availability
- `calendar.events` — Create events with Google Meet
- `gmail.send` — Send contact form emails

### lsgelzer7@gmail.com (Secondary)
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

## Troubleshooting

### "Calendar integration not configured"
- The `/book` page shows an email fallback
- Check that all 5 environment variables are set in Vercel
- Redeploy after adding variables

### "Email service not configured"
- Contact form shows mailto fallback
- Check `GOOGLE_REFRESH_TOKEN_HELLO` is set
- Re-authorize hello@ if you added Gmail scope later

### "Access blocked: This app's request is invalid"
- The redirect URI doesn't match what's in Google Cloud Console
- Add the exact URI shown in the error to your OAuth client

### Need to re-authorize an account
- If you change scopes (like adding Gmail), you must re-authorize
- Visit `/api/admin/oauth?secret=...` and authorize again
- The new token will have the updated scopes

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
