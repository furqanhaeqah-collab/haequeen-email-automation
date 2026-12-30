# Security Test Report

Date: 2026-12-30 (updated same day for MFA). Method: full source inspection of every API route and lib module against OWASP ASVS/API risks; static route-by-route authorization checklist. The cloned repository was **not** built or executed locally (execution-risk check on the clone), so no local typecheck/build/unit run is claimed. Verification is via the Vercel production build after push plus live endpoint checks recorded in the delivery report. No production data was modified and no test emails were sent to real customers.

## Route authorization checklist (static)
- Authenticated + workspace-scoped: contacts GET/POST/DELETE, contacts/import, campaign/send, settings GET/PATCH, sequences GET/PATCH, account/export, account/delete, resend-verification, guide-seen, auth/mfa/status, auth/mfa/setup, auth/mfa/enable, auth/mfa/disable.
- Public by design, hardened: login/register (rate limit + origin), auth/mfa/verify (requires short-lived mfa_pending cookie from a correct password; 5 failures / 15 min), forgot/reset password (generic response, hashed single-use token), verify-email (hashed token), unsubscribe (unguessable token), track/open (pixel), track/click (HMAC-signed only), sample-sheet (static file), webhook (mandatory secret), cron (mandatory secret, fail closed).

## Findings verified in source (pre-fix) → fix
- Webhook secret optional → mandatory + constant-time + rate limit. PASS (code).
- Cron secret optional → fail closed. PASS (code).
- Click open redirect → signed links only. PASS (code).
- Unescaped email HTML / header injection → escaping + CR/LF stripping. PASS (code).
- Arbitrary sender → anti-impersonation allowlist. PASS (code).
- No send limits/kill switch → hourly/daily limits + env kill switch. PASS (code).
- Weak passwords, no reset, no export/delete, no audit log, no headers, unbounded import → implemented. PASS (code).
- SQL injection: no raw queries; Prisma parameters throughout. PASS (static).
- Cross-account access: workspace derived from session; scoped queries; enqueue contact check added. PASS (static).

## MFA tests (2026-12-30)
- TOTP algorithm checked against RFC 6238 SHA1 test vectors (independent reference computation): T=59 → 287082, T=1111111109 → 081804, T=1234567890 → 005924 (6-digit truncations). PASS (algorithm).
- Static checks: MFA off by default (`mfaEnabled` default false, additive schema only); pending secret cannot log in (login checks `mfaEnabled` only, pending state is a separate 5-minute cookie rejected by `getSession()`); enable requires a valid code; disable requires password + code; recovery codes hashed, single-use, consumed on use; code attempts rate-limited; secret encrypted AES-256-GCM; QR generated server-side locally, secret never sent to third parties; no secret/code logging. PASS (static).
- Live after deploy: homepage, login page, forgot-password page render; MFA endpoints reject unauthenticated calls. Recorded in delivery report.
- Not done: enabling MFA on a real account end-to-end (owner enables it herself; no test account created on production, no production data modified).

## Not tested / failed
- Local build/typecheck/unit tests: NOT RUN (clone execution restriction). Mitigation: Vercel build must go green; live homepage/login/privacy/sample checks after deploy.
- Brute-force, CSRF, rate-limit behaviour under serverless multi-instance: code-reviewed only; in-memory limits are per-instance (documented remaining risk).
- Field-level encryption beyond MFA secrets, admin suspension UI: not implemented (documented, not faked).
- Email deliverability/SPF/DKIM/DMARC: pending owner domain verification in Resend.

## AI store-event automations (2026-12-30)
- Static checks: event type allowlist, email validation, secret fail-closed on server webhook, public endpoint domain/rate-limit checks, `(workspaceId,eventId)` dedupe, cart cancellation logic (order event + send-time recheck), marketing vs transactional unsubscribe handling, AI output JSON/length/HTML-strip guards, template fallback when no AI key.
- Live checks after deploy: homepage/login render, AI Automations page requires login, event webhook rejects requests without the secret, public endpoint rejects unknown keys/domains. No real customer emails sent; UI test events go only to the owner's own email.
- Not tested with a live AI key (none configured yet) or a real Shopify/WooCommerce store; template fallback covers sending until the owner sets `AI_API_KEY`.
