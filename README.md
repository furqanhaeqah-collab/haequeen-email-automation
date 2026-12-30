# HaeQueen Email Automation

Lightweight multi-tenant email automation for small businesses. Next.js App Router, TypeScript, Tailwind, Lucide, Prisma + MySQL, Gmail SMTP or Resend email sending.

## Features

- Register/login with one account per email, email verification, password reset, optional TOTP MFA.
- Upload & Send: Google Sheet link, CSV or XLSX (sample sheet with dropdowns), per-client email type and send timing, gradual queue sending.
- Sequences: welcome / inquiry / review templates with variables.
- **AI Automations (store events):** connect a website/store once and emails go automatically:
  - `account_created` → welcome email immediately
  - `cart_abandoned` → cart reminder after 2 days (cancels if the customer orders)
  - `order_placed` → thank-you email
  - `order_dispatched` → dispatched email
  - `order_delivered` → delivered email
- Security: workspace isolation, webhook secret (fail closed), rate limits, per-account sending limits, kill switch, audit log, security headers, data export/delete. See `SECURITY_AUDIT.md`.

## Connect your store (AI Automations)

Open **AI Automations** in the app for copy-paste code and step-by-step setup.

1. **Any website (easy):** add your domain in AI Automations, copy the snippet, paste before `</body>`, then call e.g. `HaeQueenAI.accountCreated({name, email})` or `HaeQueenAI.orderPlaced({name, email, orderId, total, items})` from your signup/checkout code or buttons. The snippet contains only a public key, never the webhook secret.
2. **Shopify / WooCommerce / server (recommended for orders):** POST JSON to `/api/webhooks/[workspace_id]/event` with header `x-webhook-secret`. Keep the secret on your server / store settings only. Send a unique `event_id` per event so duplicates never email twice.

Example payload:

```json
{
  "type": "order_placed",
  "event_id": "order-1001-placed",
  "customer": {"name": "Ali Khan", "email": "ali@example.com"},
  "order_id": "1001",
  "order_total": "Rs 2,500",
  "items": [{"name": "Shoes", "quantity": 1}]
}
```

AI writing is optional: set `AI_API_KEY` (and optionally `AI_MODEL`, `AI_BASE_URL`) in Vercel Environment Variables — server-side only. Without a key, built-in professional templates write the emails. The store must send the event; the tool cannot detect store activity by itself.

## Setup

1. Copy `.env.example` to `.env` / set values in Vercel Environment Variables. Never commit real secrets.
2. `npm install`
3. `npx prisma generate && npx prisma db push`
4. `npm run dev`
5. Cron every 1 minute: `POST /api/cron/process-queue` with header `x-cron-secret: $CRON_SECRET` (external cron service or Vercel Cron).

## Email sending provider

Choose with `EMAIL_PROVIDER` in the server environment (Vercel → Settings → Environment Variables), then redeploy:

- **Connect your Gmail (recommended, no domain verification, no server access):** each business owner opens **Settings → Connect your Gmail** inside the tool, creates a Gmail App Password (Google Account → Security → 2-Step Verification on → App passwords), and pastes their Gmail address + App Password there. It is tested, stored AES-256-GCM encrypted, never shown again, and can be disconnected any time. Sender Email becomes that Gmail — Gmail cannot send as any other address. Honest limits: Gmail caps daily sending (about 500/day for a normal account) and bulk mail can land in spam more easily.
- **`gmail` server fallback (site owner only):** `EMAIL_PROVIDER=gmail` with `GMAIL_USER` / `GMAIL_APP_PASSWORD` in the server environment, used only when a workspace has not connected its own Gmail.
- **`resend`:** set `RESEND_API_KEY`. Sending to other people needs your own verified domain in Resend (SPF/DKIM/DMARC); the testing sender `onboarding@resend.dev` only reaches your own account email, and a Gmail address cannot be verified in Resend.
- **`smtp`:** generic `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS`.

## Limitations

- Gmail mode is limited by Gmail's daily cap and spam filtering; for large lists a verified sending domain (Resend) is better.
- Google Sheet must be link-shared. No billing/roles yet. Tracking is approximate.
- Browser-snippet events are rate-limited and domain-checked; for order events the secret server webhook is more trustworthy.
