# Backend integration status

## Native card platform

- [x] Custom server-validated sessions.
- [x] Deny-by-default table access with authorized RPCs.
- [x] Structured card identity, channels, specialist details, and analytics.
- [x] Dynamic QR and public-card URLs remain first-party Zuntra features.
- [x] External design-provider integration retired.
- [ ] Move uploaded images from database data URLs into object storage.
- [ ] Complete production dependency audit before release.

## Security checklist

- [x] Browser mutations validate the Zuntra session server-side.
- [x] Workspace resources are ownership-bound.
- [x] Hidden contact values are removed from public responses.
- [x] URL and export helpers reject unsafe destinations.
- [ ] Apply the provider-table removal migration in production.
- [ ] Complete live multi-account and public-card smoke tests.

## October 26 product-completion foundation

- [x] Workspace invitation and owner/admin/member RPCs are connected to a permission-aware UI.
- [x] Contact stages, follow-up metadata, activity history, soft deletion, and 30-day restoration are additive and tenant checked.
- [x] Stripe Checkout and Customer Portal use server-side Edge Functions; no payment form or secret is shipped to the browser.
- [x] Stripe webhook signatures are verified and event IDs are stored for idempotency.
- [x] Account deletion re-checks the password and blocks deletion while an uncancelled paid subscription could continue charging.
- [x] Public-card offline caching excludes authenticated workspace routes and labels cached content.
- [x] Analytics attribution avoids full referrer URLs and user-agent fingerprints.
- [ ] Apply `20261026_contact_pipeline.sql`, `20261026_billing_foundation.sql`, and `20261027_account_deletion.sql` to the live project after checking the deployed schema.
- [ ] Deploy `create-checkout-session`, `create-portal-session`, and `stripe-webhook` in Stripe test mode.
- [ ] Configure the server-only variables documented in `.env.example` and register the Stripe webhook URL.
- [ ] Add a transactional email provider before pending invitations are described as email delivery.
- [ ] Move base64 image uploads into a private, validated object-storage flow.
