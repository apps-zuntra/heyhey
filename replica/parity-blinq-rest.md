## Parity: 58.8 / 100

features 58.8  (25 counted, must-haves 5 of 7 done)

Not shippable yet: 2 must-have features are not done.

## By area, weakest first
- identity                       0.0  (3 features)
- integrations                  42.9  (4 features)
- billing                       50.0  (6 features)
- account                       61.1  (8 features)
- onboarding                   100.0  (2 features)
- admin                        100.0  (2 features)

## Missing, in build order
- [must] billing: Cancel my subscription, partial  (Via Stripe billing portal; works once Stripe is configured)
- [must] billing: Subscribe with a card (checkout), partial  (Built with Stripe test mode; live keys not set)
- [should] account: Change my email address, no  (No RPC or screen; email is fixed at sign-up)
- [should] account: Email notification preferences and unsubscribe, no  (No notification emails are sent yet so nothing to unsubscribe from)
- [should] account: Verify my email address, no  (Accounts are usable without proving the address)
- [should] billing: Free trial, no  (No trial period configured)
- [should] integrations: Connect to a CRM, no  (No connection or webhook)
- [should] integrations: Export contacts to Zapier, no  (Needs outgoing webhook)
- [should] billing: Invoices and billing contact, partial  (Via Stripe billing portal; not shown inside the app)
- [could] account: System requirements page, no  (Help content only)
- [could] billing: Credits and refer and earn, no  (Not built)
- [could] identity: Enforced SSO (Azure AD and Okta), no  (Enterprise; large)
- [could] identity: SAML for Google Workspace, no  (Enterprise; large)
- [could] identity: SCIM user provisioning, no  (Enterprise; large)

## Left out on purpose (not scored)
- Refund requests: Handled by support policy not software
