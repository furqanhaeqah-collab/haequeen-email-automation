# HaeQueen Email Automation MVP
Lightweight multi-tenant email automation for small businesses. Next.js App Router, TypeScript, Tailwind, Lucide, Prisma + MySQL, Resend or SES SMTP via Nodemailer.
## Database Schema
Prisma schema in `prisma/schema.prisma`: Workspace, User, Contact, Sequence, SequenceStep, ScheduledEmail. Every tenant-owned row carries `workspaceId`; queries filter by session workspace. Unique contact email per workspace, unsubscribe token, queue index on status+sendAt.
## Folder Structure
```
prisma/schema.prisma
src/app/ (dashboard, contacts, sequences, settings, login, register)
src/app/api/ (auth, contacts, contacts/import, webhooks/[workspace_id]/lead, unsubscribe/[token], cron/process-queue, track/open, track/click)
src/components/Nav.tsx
src/lib/ (db, auth, templates, enqueue, email)
```
## Setup
1. Copy `.env.example` to `.env`, set DATABASE_URL, JWT_SECRET, CRON_SECRET, APP_URL, Resend or SMTP keys.
2. `npm install`
3. `npx prisma generate && npx prisma db push`
4. `npm run dev`
5. Cron every 1 min (gradual sending ke liye): `curl -X POST $APP_URL/api/cron/process-queue -H "x-cron-secret: $CRON_SECRET"` (Vercel Cron/Inngest/BullMQ can call same route).
## Features
Register creates workspace + welcome/inquiry/review sequences. Upload & Send workflow: Google Sheet link (Anyone with the link) or CSV upload with columns name,email,type (welcome/inquiry/review); Settings mein Sender Name/Email save; wapas Upload & Send par Send button -> saare ready clients scheduled_emails queue mein, har email configurable gap (10s-5min, default 1 min) se ahista ahista; dobara Send se duplicate nahi (campaignQueuedAt), nayi sheet upload ready reset kar deti hai. Webhook lead capture triggers welcome (or inquiry with `"sequence":"inquiry"`). Variables {{first_name}} {{business_name}}. Queue retries 3x, skips unsubscribed. Tracking pixel + click redirect, unsubscribe appended. Dashboard contacts/sent/open/click/pending.
## Limitations
MVP: no email verification/domain SPF-DKIM setup (configure in Resend/SES), Google Sheet must be link-shared (no private-sheet OAuth yet), no password reset, no billing/roles, tracking approximate (Apple Mail privacy), verify sender domain before production, add rate limits/captcha on public webhook for scale.
