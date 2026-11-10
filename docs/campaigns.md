# Campaigns and event lead capture

One campaign per event. While it is running, every card in the workspace:

- tags new contacts with the campaign,
- shows the campaign's custom questions (up to 3) on the exchange form,
- optionally hides the card behind that form (lead capture mode),
- stamps the campaign's hidden fields (up to 5) onto each contact. Only the team sees them, and editing them later updates contacts already captured.

If two campaigns overlap, the one that started last wins. A campaign that is paused, archived, not started or ended does nothing.

## Deploying

Apply `supabase/migrations/20261105_campaigns_lead_forms.sql` before shipping this build.
It replaces `zuntra_exchange_contact` (new optional `contact_answers` argument) and adds the campaign functions.
Until it is applied: the Campaigns screen shows an error, the Contacts list still loads, and cards behave as before.
The migration is safe to run twice.

## Offline

A lead that cannot be sent because the device has no connection is kept on that device
(`heyheyy.lead-queue.v1` in local storage) and sent automatically when the connection returns or the app is next opened.
Rejected input (bad email, closed card) is never queued.

## Not built

CRM connections and webhooks, business-card scanning, bulk enrichment, printable event badges, per-template forms.
