# Event cards and safe claiming

Blinq-style event flow: import the guest list, create a card per attendee, print badges with one QR (the attendee's card),
and let each attendee claim their card safely so it becomes theirs.

## Organizer steps (Events > open an event)
1. **Import attendees (CSV)**: name, email, company, ticket type.
2. **Create attendee cards**: one Event Pass card each. Public data only: name, role, company, event name, dates, venue. Never the email or admission code.
3. **Print badges**: one QR per badge, opening the attendee's card. The same QR works at the door (staff scan it on the check-in page).
4. **Email cards to attendees**: each gets a private claim link.

## What the attendee does
1. Opens the link. Sees "a card is waiting for you" and a masked email (a***@example.com).
2. Asks for a 6 digit code, which is emailed to the address on the guest list.
3. Enters the code, then signs in or creates an account with the same email.
4. The card moves into their own workspace. They can edit it and keep using it. The badge QR keeps working.

## Safety rules
| Secret | Rule |
|---|---|
| Claim link token | 256 bit random, only a hash stored, 90 days, one use, replaced if re-sent |
| 6 digit code | hashed, 10 minutes, 5 tries, one per minute, five per day |
| Proof after the code | 128 bit grant, hashed, 15 minutes, needed to finish |
| Account | must use the same email the card was sent to |

Raw tokens and codes are created and emailed only by the `card-claim` edge function (service role). A browser, and the organizer, never see them. Every bad link looks the same ("This link is no longer valid").
Unclaimed cards stay with the organizer. Door check-in keeps working after a card moves, because it matches through the registration.

## Setup
1. Apply `supabase/migrations/20261107` to `20261110` (the last four parts of `manual-apply/5-campaigns-webhooks.sql`).
2. Create a Resend account, verify your sending domain, and create an API key.
3. Set secrets: `RESEND_API_KEY`, `MAIL_FROM` (for example `HeyHeyy <cards@yourdomain.com>`), `PUBLIC_SITE_URL`.
4. `supabase functions deploy card-claim`.

## Not covered
Organizer cannot revoke a sent link yet (links expire in 90 days). Attendees on a public badge QR can be impersonated at the door by showing someone else's badge: staff see the name on scan and should match it to the badge.
