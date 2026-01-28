# CEO Personal OS - Shopify Integration Setup

This guide walks you through setting up the Shopify webhook integration for selling CEO Personal OS as a digital product.

## Overview

When a customer purchases on Shopify:
1. Shopify sends a webhook to your Vercel site
2. Your site generates a unique access code
3. Customer receives email with the code
4. Customer enters code at `yoursite.com/access.html` to unlock content

## Step 1: Set Up Vercel Postgres

1. Go to your Vercel dashboard: https://vercel.com/dashboard
2. Select your project (ceo-planner)
3. Go to **Storage** tab
4. Click **Create Database** → **Postgres**
5. Name it `ceo-personal-os-db`
6. Vercel will automatically add the `POSTGRES_*` environment variables

## Step 2: Run Database Migration

After creating the Postgres database, run the migration:

1. Install Vercel CLI if you haven't:
   ```bash
   npm i -g vercel
   ```

2. Link your project:
   ```bash
   cd ceo-personal-os-site
   vercel link
   ```

3. Pull environment variables:
   ```bash
   vercel env pull .env.local
   ```

4. Run the migration using Vercel's SQL editor:
   - Go to Vercel Dashboard → Storage → Your Postgres DB
   - Click **Query** tab
   - Copy/paste contents of `sql/001_access_codes.sql`
   - Click **Run**

## Step 3: Set Up Resend (Email Service)

1. Sign up at https://resend.com (free tier: 3,000 emails/month)
2. Go to **API Keys** → Create new key
3. Add to Vercel:
   - Dashboard → Settings → Environment Variables
   - Add `RESEND_API_KEY` = your key
   - Add `EMAIL_FROM` = `CEO Personal OS <noreply@yourdomain.com>`

**Note:** For production, verify your domain in Resend for better deliverability.

## Step 4: Configure Shopify Webhook

1. In Shopify Admin, go to **Settings** → **Notifications**
2. Scroll to **Webhooks** section
3. Click **Create webhook**
4. Configure:
   - **Event:** Order creation
   - **Format:** JSON
   - **URL:** `https://your-site.vercel.app/api/webhook/shopify`
5. Copy the **Webhook signing secret**
6. Add to Vercel environment variables:
   - `SHOPIFY_WEBHOOK_SECRET` = the signing secret

## Step 5: Add Site URL

Add your site URL to Vercel environment variables:
- `SITE_URL` = `https://your-site.vercel.app`

This is used in the email template for the access link.

## Step 6: Deploy

```bash
vercel --prod
```

Or push to your connected Git repository.

## Step 7: Test the Integration

### Option A: Test with Shopify Test Order
1. Create a test order in Shopify (using Bogus Gateway)
2. Check Vercel logs for webhook processing
3. Verify email was sent

### Option B: Test Webhook Manually
```bash
curl -X POST https://your-site.vercel.app/api/webhook/shopify \
  -H "Content-Type: application/json" \
  -d '{
    "id": "TEST-001",
    "email": "test@example.com",
    "customer": {
      "first_name": "Test",
      "email": "test@example.com"
    }
  }'
```

## Environment Variables Summary

| Variable | Required | Description |
|----------|----------|-------------|
| `POSTGRES_*` | Yes | Auto-added by Vercel Postgres |
| `RESEND_API_KEY` | Yes | From Resend dashboard |
| `EMAIL_FROM` | Yes | Sender email address |
| `SITE_URL` | Yes | Your Vercel URL |
| `SHOPIFY_WEBHOOK_SECRET` | Recommended | From Shopify webhook settings |

## Troubleshooting

### Webhook not triggering
- Check Shopify webhook logs (Settings → Notifications → Webhooks)
- Verify the URL is correct and accessible
- Check Vercel Function logs

### Emails not sending
- Verify `RESEND_API_KEY` is correct
- Check Resend dashboard for failed sends
- For production, verify your sending domain

### Access code not working
- Check database for the code: Vercel → Storage → Query
  ```sql
  SELECT * FROM access_codes WHERE code = 'CEO-XXXX-XXXX-XXXX-XXXX';
  ```
- Verify code hasn't been revoked

### Rate limited on code entry
- Wait 15 minutes or clear rate limit in database
- Check for brute force attempts in logs

## Security Notes

1. **Never commit** `.env` or `.env.local` files
2. **Webhook secret** verifies requests are from Shopify
3. **Rate limiting** prevents brute force code guessing
4. **Session tokens** expire after 30 days

## Support

For issues with this integration, check:
1. Vercel Function logs
2. Resend email logs
3. Shopify webhook history
