# Email signatures

HeyHeyy generates table-based HTML with inline styles so a copied signature keeps its layout in common email clients. Contact details always come from the selected digital card; the saved signature settings contain presentation choices only.

## Persistence

Each card has at most one row in `zuntra_signatures`. The row stores its workspace ID, validated settings JSON, and the last update time. The browser reads and writes it only through `zuntra_get_signature` and `zuntra_save_signature`; direct table access is disabled and RLS is enabled.

Existing designs in `localStorage` under `heyheyy.signature.<cardId>` are migrated the first time that card is opened after the database migration is installed. The server copy then becomes authoritative. localStorage remains a last-known-good offline fallback, and edits made while the RPC is unavailable stay on that device until a later edit can sync.

The database accepts fewer than 8 KB per settings object. Unknown keys, invalid option values, non-hex colours, and non-HTTPS web links are rejected.

## Owner setup

1. Open the Supabase SQL Editor for the production project.
2. Apply `supabase/migrations/20261111_signatures.sql`, or paste the matching final section of `supabase/manual-apply/5-campaigns-webhooks.sql`.
3. Open a card’s email signature studio. An existing browser-only design should show “Saved to workspace” after it is moved.
4. Change the button label, close the studio, clear site storage or open another browser, sign in, and reopen the same card. The new label should load from the server.

The automated PGlite test performs the same persistence check without browser storage and verifies member access, outsider denial, validation, grants, and migration idempotency. A production Supabase project is still required for the final live check.

## Installing

The Settings section contains separate, current steps for Gmail, new Outlook, classic Outlook for Windows, and Apple Mail for Mac. Each guide has its own copy button. The clipboard payload includes rich `text/html` plus a readable `text/plain` version; older browsers fall back to copying the rendered preview.

Send a test message after installation. Gmail may clip very long messages, Outlook may strip unsupported CSS, and Apple Mail can invert colours in dark mode. The studio links to each vendor’s official guide beside the steps.

## Client test renders

The preview panel has Live, Gmail, Outlook, and Dark mode views. Gmail removes positioning, floats, animation, and filters; Outlook also removes properties commonly ignored by the Word rendering engine; Dark mode maps light surfaces and dark text to a forced-dark palette. Gmail and dark mode use a narrower viewport.

These are deterministic approximations, not screenshots from the mail clients. The panel labels them as such, and a real test email remains the release check.

## Team templates

Workspace owners and admins can enable one team template from the Team section. It stores layout, font, size, brand colour, default contact-field choices, button copy, and campaign choices once per workspace. Every rendered signature still fills in the selected cardholder’s own name, title, company, portrait, and contact details.

The template is the base. Admins explicitly unlock any of five personal override groups: layout, brand, contact fields, card button, and campaign. A card’s saved design is not deleted when a group is locked; it starts applying again if the group is later unlocked or the team template is disabled.

`zuntra_get_team_signature` is available to any workspace member. `zuntra_save_team_signature` requires an owner or admin. The `zuntra_team_signatures` table has RLS enabled and no direct browser grants.

## Campaign image

The Banners section can add one HTTPS image beneath the existing signature and text call to action. The image has required descriptive text in the preflight checklist, an optional HTTPS destination, and optional inclusive start and end dates. An open start or end makes the window one-sided. Before the start and after the end, the image row is not present in copied HTML at all. This pass does not add click tracking.
