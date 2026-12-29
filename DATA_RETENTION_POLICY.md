# Data Retention Policy

| Data | Retention | Deletion |
|---|---|---|
| Account + workspace | Until owner deletes the account | `POST /api/account/delete` (password + typed DELETE) cascades workspace, contacts, sequences, emails |
| Contacts (name, email, phone, tags) | Until owner deletes the contact or account | `DELETE /api/contacts` (workspace-scoped) or account deletion |
| Queued/sent email records | Kept for delivery/open/click reporting; review and purge sent records older than 12 months | Account deletion removes all; periodic purge is a manual/ops task today |
| Audit logs (masked emails) | 12 months recommended for abuse investigation | Manual purge; logs intentionally survive account deletion |
| Verification/reset tokens | Hashed only; verification 24 h, reset 1 h, single use | Cleared on use/expiry replacement |
| Backups | Managed by TiDB Cloud / hosting provider | Follow provider retention; restrict console access to the owner |

Data minimisation: only fields needed to send and track email are stored. Passwords are bcrypt hashes; tokens are SHA-256 hashes. No payment, analytics or AI-provider data is collected by this app.
