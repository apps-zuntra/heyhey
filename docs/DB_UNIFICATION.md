# One database for web and mobile: gap report and fix plan

## The problem
The two apps are not on the same data model today.

| | Web (this repo) | Mobile (`/zuntra/tapzy`, Flutter) |
|---|---|---|
| Auth | Custom: `zuntra_login` returns a token, sent as `p_token` | Supabase Auth: `auth.signUp`, `auth.currentUser`, RLS on `auth.uid()` |
| Tables | `zuntra_*` (deny-all, RPC only) | `profiles`, `workspaces`, `cards`, `contacts`, `events`... (direct `.from()` queries) |
| Source | `supabase/full_schema.sql` + migrations | `tapzy/supabase/migrations/0001`, `0002` |

A user created on mobile does not exist on web and the reverse. Migrations `20261119` and `20261120` already add the mobile-only features to the web schema (NFC, insights, profile, slug check, edit contact, leave workspace, first password). Mobile code (`lib/data/repo.dart`, 400 lines) has **not** been switched over.

## Decision: web schema is the single source of truth
The web backend has more features (billing, campaigns, webhooks, merge, CMS) and is already live. Mobile moves to it. No second database.

## Mobile → unified mapping

### Tables
| Mobile table | Unified |
|---|---|
| `profiles` | `zuntra_user_accounts` (`zuntra_update_profile`) |
| `workspaces` / `workspace_members` / `departments` | `zuntra_workspaces` / `zuntra_workspace_members` / `zuntra_departments` |
| `cards` | `zuntra_cards` (`zuntra_list_cards`, `_create_card`, `_update_card`, `_delete_card`) |
| `contacts` | `zuntra_leads` (`zuntra_list_leads`, `_add_contact`, `_edit_contact`; `job_title` column added) |
| `card_events` | `zuntra_card_events` |
| `events` / `event_registrations` | `zuntra_events` / `zuntra_registrations` |
| `nfc_tags` | `zuntra_nfc_tags` |

### Functions (mobile `rpc(...)` → unified)
| Mobile | Unified (add `p_token` unless public) |
|---|---|
| `get_public_card` | `zuntra_public_card` (public) |
| `log_card_event`, `log_card_share` | `zuntra_log_card_event` (public; `share` is an event type) |
| `submit_contact_exchange` | `zuntra_exchange_contact` (public) |
| `get_public_event`, `register_for_event` | `zuntra_public_event`, `zuntra_register_event` |
| `check_in_ticket` | `zuntra_check_in` (`zuntra_event_for_ticket` finds the event) |
| `invite_member`, `list_members` | `zuntra_invite_member`, `zuntra_list_members` |
| `slug_available` | `zuntra_slug_available` (public) |
| `workspace_insights`, `card_insights` | `zuntra_workspace_insights`, `zuntra_card_insights` |
| `delete_my_account` | `zuntra_delete_account` (password) / `zuntra_delete_account_confirmed` (phone-only) |
| `register_nfc_tag`, `update_nfc_tag`, `resolve_nfc_tag`, `my_nfc_tags`, `claim_nfc_tag`, `create_nfc_transfer`, `cancel_nfc_transfer` | same names with `zuntra_` prefix (+ `zuntra_delete_nfc_tag`) |
| `google-wallet-pass` (edge fn) | same, `{slug}` |

### Auth swap (the big one)
Remove `supabase.auth.*` from mobile. Use `zuntra_login`, `zuntra_register`, `zuntra_signin_with_code`, `zuntra_continue_with_phone`, `zuntra_validate_session`, `zuntra_signout`. Store the returned token in secure storage and pass it as `p_token`. Session expiry and "sign out all devices" (`zuntra_signout_all`) already exist.
The Tapzy database has no real users (confirmed), so there is **no user data migration**: drop the old Tapzy database and start every account fresh on the unified one.

## What web has that mobile does not
Campaigns and lead forms, webhooks, billing/Stripe, lead merge, archive/restore leads, lead activities timeline, contact requests, change email/password, email + phone verification, recovery code, team signatures, card claims, CMS. All have RPCs in `docs/MOBILE_API.md`.

## What mobile has that the web UI does not
The backend now exists but the **web UI does not call it yet** (0 hits in `src/`):
- Workspace and card **insights** screens (`zuntra_workspace_insights`, `zuntra_card_insights`)
- Edit a contact (`zuntra_edit_contact`) and job title field
- Edit profile name/photo (`zuntra_update_profile`)
- Card link availability check (`zuntra_slug_available`)
- Leave workspace (`zuntra_leave_workspace`)
- Delete event / registration (`zuntra_delete_event`, `zuntra_delete_registration`)
- Set a first password for phone-only accounts (`zuntra_set_first_password`)
- NFC transfer between users (`zuntra_create_nfc_transfer`, `_claim_`, `_cancel_`); web only lists tags
- Mobile-only by nature: camera scanner UI, home-screen widgets, NFC read/write

## Plan
**Web (you)**
1. Wire the 8 unused RPCs above into the admin UI.
2. Add Realtime subscriptions (`zuntra_cards`, `zuntra_leads`, `zuntra_card_events`).
3. Apply migrations `20261119`, `20261120` to the live database; confirm with a test call.

**Mobile (lead)**
1. Replace the data layer in `lib/data/repo.dart` using the mapping above.
2. Replace auth with the token flow.
3. Delete `tapzy/supabase/migrations`, which would create a second schema; the web repo owns the schema from now on.
4. Add mobile screens for the web-only features, in priority order: leads pipeline, billing link, campaigns.

**Both**
- One checklist per feature, ticked only when it works on both, with the same account.
- Never add a table or function in one repo without a migration in the web repo.

## Open questions
- Is `20261119` / `20261120` applied to production yet?
