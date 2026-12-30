# Security Implementation

## Authentication
- bcrypt password hashing (cost 12 for new/reset), 10+ char letter+number policy, one account per email, email verification required before campaign sending.
- JWT session in httpOnly, Secure (production), SameSite=Lax cookie, 7-day expiry; production fails closed without a ≥32-char `JWT_SECRET`.
- Login: 5 failures / 15 min per IP+email lockout window, generic errors, dummy-hash timing equalisation, audit logging.
- Password reset: 32-byte random token, SHA-256 hash stored, 1-hour expiry, single use, generic forgot-password response.

## MFA (optional TOTP, added 2026-12-30)
- Optional per user, off by default; existing users are unaffected and cannot be locked out by this change.
- TOTP per RFC 6238 (SHA1, 30-second step, 6 digits, ±1 step window), implemented with Node `crypto` only (`src/lib/mfa.ts`); QR code generated locally on the server with the `qrcode` package — the secret is never sent to a third-party QR service.
- Setup in Settings → Account Security: server generates a 160-bit secret, stores it encrypted as *pending*, and activates MFA only after the user confirms a valid code from their authenticator app.
- Secret storage: AES-256-GCM encrypted at rest. Key is `MFA_ENCRYPTION_KEY` if set, otherwise derived from `JWT_SECRET` with a distinct context string. **Recommended:** set a dedicated `MFA_ENCRYPTION_KEY` (32+ chars) in Vercel so rotating `JWT_SECRET` later does not make stored MFA secrets undecryptable. Never logged.
- Recovery codes: 8 one-time codes shown once at enable time, stored salted + SHA-256 hashed, consumed on use.
- Login: correct password + MFA enabled issues only a 5-minute httpOnly `mfa_pending` cookie (not a session; `getSession()` rejects it). Full session is created only after a valid TOTP/recovery code at `/api/auth/mfa/verify`, rate-limited to 5 failures / 15 min.
- Disabling MFA requires the account password **and** a current authenticator/recovery code. Enable/disable/login MFA events are audit-logged (masked email, no codes/secrets).

## Authorization / isolation
- Every API route derives workspace from the session, never from client input; contact delete and enqueue are workspace-scoped; export/delete only touch the caller's workspace.

## Abuse prevention
- Per-account sent limits: `EMAIL_HOURLY_LIMIT` (default 100), `EMAIL_DAILY_LIMIT` (default 500), enforced in the queue worker.
- `EMAIL_SENDING_DISABLED=true` emergency kill switch checked in campaign send and queue worker and the mail sender.
- Sender anti-impersonation (Gmail mode: exact `GMAIL_USER` only; Resend mode: account email / testing sender / `ALLOWED_SENDER_DOMAINS`), unsubscribe suppression respected in queue and webhook, duplicate-send guards (campaignQueuedAt + row claim), endpoint rate limits, upload caps (2 MB / 1000 rows).

## Injection / browser
- Prisma parameterised queries only. Email HTML escaped, header fields CR/LF-stripped, signed click-tracking links (HMAC, `TRACKING_SECRET` or JWT secret), CSP + nosniff + Referrer-Policy + frame denial headers, same-origin check on mutating routes.

## Secrets
- All credentials via environment variables; `.env*` gitignored; `.env.example` lists names only. Provider errors are genericised so keys/details never reach clients or logs.

## Audit logging
- `AuditLog`: login success/failure, MFA required/enabled/disabled/failed attempts, registration, password reset request/done, settings change, campaign queued, rate-limit hits, webhook rejections, export, account deletion. Masked emails only.

## Environment variables (names only)
`DATABASE_URL`, `JWT_SECRET`, `CRON_SECRET`, `APP_URL`, `EMAIL_PROVIDER`, `GMAIL_USER`, `GMAIL_APP_PASSWORD` (Gmail mode), `RESEND_API_KEY`, `EMAIL_SENDING_DISABLED`, `EMAIL_HOURLY_LIMIT`, `EMAIL_DAILY_LIMIT`, `ALLOWED_SENDER_DOMAINS`, `TRACKING_SECRET`, `VERIFY_FROM_EMAIL`, `MFA_ENCRYPTION_KEY` (optional but recommended).

## AI store-event automations (added 2026-12-30)
- Events: `account_created` (welcome, immediate), `cart_abandoned` (reminder after 2 days, cancelled if an order is placed — checked both when the order event arrives and again at send time), `order_placed` (thank-you), `order_dispatched`, `order_delivered`. One on/off toggle per event type per workspace.
- Server webhook `POST /api/webhooks/[workspace_id]/event` requires the workspace `x-webhook-secret` header (fail closed, constant-time compare, rate-limited, rejections audit-logged). Recommended for Shopify/WooCommerce/server order events.
- Browser snippet uses a per-workspace **public key** (`/api/public/events/[public_key]`), never the webhook secret. Controls: owner-set allowed-domain origin check (events rejected until a domain is saved), 20/hour per IP, 3/day per recipient, 200/day per workspace, dedupe, unsubscribe + sender limits in the queue.
- Idempotency: `BusinessEvent` unique `(workspaceId, eventId)`; the same event sent twice never queues two emails.
- AI generation is server-side only (`AI_API_KEY`, `AI_MODEL`, `AI_BASE_URL` env; OpenAI-compatible chat completions). Fixed system prompt; customer/order fields are treated as untrusted data, never instructions (prompt-injection guard). Output must be JSON subject+body, length-capped, HTML stripped, then escaped again by `emailHtml()`. Only the owner's safe http/https store link may be appended. If the key is missing or the AI call fails, built-in templates are used.
- Data sent to the AI provider (only when a key is configured): business name, customer first name, event type, order id/total, item summary. Never passwords, keys, or customer lists.
- Welcome/cart emails are marketing (unsubscribe respected); order/dispatch/delivered are transactional. All go through the existing queue, sending limits and kill switch. Test events from the UI go only to the owner's own account email.

## Gmail sending (added 2026-12-30)
- **Per-workspace Gmail (multi-tenant):** each owner connects their OWN Gmail in Settings (`/api/settings/gmail`) — no Vercel/server access needed. The App Password is verified against Gmail SMTP before saving, stored AES-256-GCM encrypted in the database (`src/lib/secretBox.ts`; key from `ENCRYPTION_KEY` / `MFA_ENCRYPTION_KEY` / `JWT_SECRET` server env), never returned to the browser (status shows only a masked address), never logged, and deleted on disconnect. Connect/test attempts are rate-limited and audit-logged (`gmail_connected` / `gmail_disconnected` / `gmail_test_ok` / `gmail_test_failed` / `gmail_connect_failed`, masked email only).
- Sending uses Gmail SMTP (`smtp.gmail.com:465`, TLS) with that workspace's credentials in the queue worker. Provider errors are mapped to safe, credential-free messages before being stored on queue rows.
- No impersonation: once connected, the workspace Sender Email must equal the connected Gmail exactly (enforced in Settings and again at send time).
- Server-env fallback (`EMAIL_PROVIDER=gmail`, `GMAIL_USER` + `GMAIL_APP_PASSWORD`) applies only when a workspace has not connected its own Gmail — intended for the site owner's own workspace. System emails (verification/password reset) use the server provider.
- Reason: Resend cannot send from a Gmail address (gmail.com cannot be domain-verified) and its testing sender only reaches the account owner. Gmail mode needs no domain verification but is bound by Gmail daily limits and spam filtering; queue limits, unsubscribe, kill switch and retries are unchanged.
