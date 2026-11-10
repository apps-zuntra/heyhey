# Outgoing webhooks

Every new contact is sent to the webhook addresses a workspace owner or admin has added under **Integrations**
(Zapier "Catch Hook", Make, n8n, or any CRM that accepts webhooks). Up to 5 per workspace.

## How it works

1. A contact is captured. A database trigger queues one delivery per active webhook in `zuntra_webhook_deliveries`.
   Nothing is lost if the receiver is down.
2. The `webhook-dispatch` edge function claims due deliveries, signs each request and POSTs it.
3. A failed delivery is retried after 1 minute, 5 minutes, 30 minutes and 2 hours, then marked failed.
   Sent and failed history is kept for 14 days and shown per webhook.

Each request is a JSON `POST` with these headers: `x-heyheyy-event`, `x-heyheyy-delivery`, `x-heyheyy-timestamp`,
`x-heyheyy-signature` (`sha256=` plus an HMAC-SHA256 of `timestamp.body` made with the webhook's signing secret).
The secret is shown once, when the webhook is created or rotated.

## Deploying (needs your Supabase access)

1. Apply `supabase/migrations/20261106_webhooks.sql` (after `20261105_campaigns_lead_forms.sql`).
2. `supabase functions deploy webhook-dispatch`
3. Schedule it every minute so retries keep running (Supabase dashboard, Edge Functions, schedule `webhook-dispatch`,
   or pg_cron + pg_net). The app also calls it right after each contact is captured, so the first attempt is immediate.

Until the function is deployed, contacts are still queued safely and are sent as soon as it is.

## Safety

- Addresses must be `https`, on the standard port, to a public host name. IP addresses, `localhost` and internal
  names are refused when saved and again before every send. Redirects are never followed and a receiver that takes
  more than 8 seconds is cut off.
- A DNS name that is later pointed at a private address is not detected. Treat webhook addresses as trusted by the admin who adds them.
- Only owners and admins can list, add, test or delete webhooks. Secrets are never returned by the list.
- Only the service role can claim deliveries; browsers cannot read secrets or the queue.

## Not built

Events other than "new contact" (for example contact updated), and per-campaign webhooks.
