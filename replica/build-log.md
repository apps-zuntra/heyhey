# Build log

| Date | Area | Status | Notes |
| --- | --- | --- | --- |
| 2026-10-26 | Route-addressable workspace shell | Done | Existing `/app/:workspace/*` routes verified by tests and production build. |
| 2026-10-26 | Draft and publish card lifecycle | Done | Existing unpublished/published states, review screen, sharing guard, and editor controls verified. |
| 2026-10-26 | Workspace invitations and roles | Done locally | Connected existing owner/admin/member RPCs to access-management UI; live migration deployment still required. |
| 2026-10-26 | Contact pipeline and trash | Done locally | Added stages, follow-up metadata, tags, activity records, soft delete, 30-day restore, UI filters, and focused cross-tenant tests. |
| 2026-10-26 | Stripe subscriptions | Partial | Added test-mode Checkout, Portal, subscription projection, and signed idempotent webhook functions. Requires Stripe products, test keys, Edge Function deployment, and webhook registration. |
| 2026-10-26 | Account deletion | Done locally | Password-confirmed deletion with active-subscription guard. Requires migration deployment. |
| 2026-10-26 | Installable/offline app | Done locally | Added manifest, service worker, public-only asset/page caching, and seven-day cached public card fallback. Authenticated data is excluded. |
| 2026-10-26 | Analytics attribution | Done locally | Added unique sessions, source/domain and coarse-device breakdowns, and exchange conversion without full referrers or user-agent fingerprints. |

## Still provider- or operations-dependent

- Apply the additive migrations to the live Supabase project after schema review.
- Deploy the three Stripe Edge Functions and configure test secrets/prices/webhook.
- Apple Wallet signing requires an Apple Developer pass certificate and identifiers.
- Google Wallet and Google Contacts require Google Cloud projects, OAuth consent, and provider review.
- Custom domains require a hosting API, domain ownership verification, and customer DNS changes.
- Transactional invitation/renewal email requires a verified sending domain and Resend/Postmark credentials.
- SSO and SCIM require a chosen identity provider and enterprise tenant test accounts.
- OCR quality needs a selected OCR engine and a representative consented card-image test set.
