# Privacy Policy (summary — live version at /privacy)

HaeQueen Email Automation helps a business owner send email to their own customers.

- **Roles:** the business owner is responsible for having consent from their customers (controller); HaeQueen processes that data only to provide the tool (processor). Customer lists are never sold or used for HaeQueen's own marketing.
- **Collected:** account name/email and hashed password; sender settings; customer name/email/phone/tags and send timing uploaded by the owner; store events sent by the owner's website/store (event type, customer name/email, order id/total and item summary); email queue/delivery/open/click records; unsubscribe status; masked security audit events.
- **Sub-processors:** Vercel (hosting), TiDB Cloud (database), Resend (email delivery). If the site owner enables AI email writing (`AI_API_KEY`), the configured AI provider also processes limited event data to draft the email: business name, customer first name, event type, order id/total and item summary. Passwords, API keys and full customer lists are never sent to the AI provider. Without an AI key, built-in templates are used and no AI provider is involved. No analytics or payment processor is used by this app.
- **Tracking:** sent emails contain an open pixel and signed click links; every email carries an unsubscribe link and unsubscribed contacts are suppressed for marketing email.
- **Rights:** owners can export their workspace data (`GET /api/account/export`), delete contacts, and delete their whole account. Customers should unsubscribe via the email link or contact the sending business.
- **Security:** hashed passwords/tokens, workspace isolation, sending limits, audit logging. No legal compliance certification is claimed; see SECURITY_AUDIT.md for remaining risks.
- **Contact:** furqanhaeqah@gmail.com · WhatsApp +92 302 4227822 · haequeen.com
