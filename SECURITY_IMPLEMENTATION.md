# Security Implementation

## Authentication
- bcrypt password hashing (cost 12 for new/reset), 10+ char letter+number policy, one account per email, email verification required before campaign sending.
- JWT session in httpOnly, Secure (production), SameSite=Lax cookie, 7-day expiry; production fails closed without a ≥32-char `JWT_SECRET`.
- Login: 5 failures / 15 min per IP+email lockout window, generic errors, dummy-hash timing equalisation, audit logging.
- Password reset: 32-byte random token, SHA-256 hash stored, 1-hour expiry, single use, generic forgot-password response.

## Authorization / isolation
- Every API route derives workspace from the session, never from client input; contact delete and enqueue are workspace-scoped; export/delete only touch the caller's workspace.

## Abuse prevention
- Per-account sent limits: `EMAIL_HOURLY_LIMIT` (default 100), `EMAIL_DAILY_LIMIT` (default 500), enforced in the queue worker.
- `EMAIL_SENDING_DISABLED=true` emergency kill switch checked in campaign send and queue worker and the mail sender.
- Sender anti-impersonation (account email / testing sender / `ALLOWED_SENDER_DOMAINS`), unsubscribe suppression respected in queue and webhook, duplicate-send guards (campaignQueuedAt + row claim), endpoint rate limits, upload caps (2 MB / 1000 rows).

## Injection / browser
- Prisma parameterised queries only. Email HTML escaped, header fields CR/LF-stripped, signed click-tracking links (HMAC, `TRACKING_SECRET` or JWT secret), CSP + nosniff + Referrer-Policy + frame denial headers, same-origin check on mutating routes.

## Secrets
- All credentials via environment variables; `.env*` gitignored; `.env.example` lists names only. Provider errors are genericised so keys/details never reach clients or logs.

## Audit logging
- `AuditLog`: login success/failure, registration, password reset request/done, settings change, campaign queued, rate-limit hits, webhook rejections, export, account deletion. Masked emails only.

## Environment variables (names only)
`DATABASE_URL`, `JWT_SECRET`, `CRON_SECRET`, `APP_URL`, `EMAIL_PROVIDER`, `RESEND_API_KEY`, `EMAIL_SENDING_DISABLED`, `EMAIL_HOURLY_LIMIT`, `EMAIL_DAILY_LIMIT`, `ALLOWED_SENDER_DOMAINS`, `TRACKING_SECRET`, `VERIFY_FROM_EMAIL`.
