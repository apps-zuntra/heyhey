# Zuntra Digital Cards — Engineering Handover (Codex)

> **Document Version:** 1.0.0  
> **Date:** September 28, 2026  
> **Project:** Zuntra Digital Cards  
> **Status:** Local fixes verified; live database and production readiness unverified  

---

## 1. Executive Summary

This handover document details the diagnostics, resolution of critical white-screen runtime crashes, a comprehensive 17-point runtime reliability audit, and end-to-end database verification across the Zuntra Digital Cards SaaS application.

Local compilation and tests pass. This does not establish production readiness or live database reliability. See the September 28 verification addendum below.

---

## 2. Incident Diagnostics & Root Cause Analysis

### 2.1 Bug 1: `TypeError: Cannot read properties of undefined (reading 'charAt')`
* **Trigger:** Rendering employee lists or initial avatars when database records had `full_name: null`, `full_name: undefined`, or `full_name: ""` (empty string).
* **Root Cause:** Direct unshielded calls like `emp.full_name.charAt(0)` inside list map loops.
* **Resolution:** Replaced with safe nullish coalescing: `(emp.full_name ?? '?').charAt(0)`.

### 2.2 Bug 2: `TypeError: Cannot read properties of undefined (reading 'toLowerCase')`
* **Trigger:** Filter/search inputs in admin views ([`EmployeesView.tsx`](src/components/admin/EmployeesView.tsx), [`LeadsView.tsx`](src/components/admin/LeadsView.tsx)) when records had optional fields like `job_title: null`, `email: null`, or `department_id: null`.
* **Root Cause:** Direct method chains like `emp.job_title.toLowerCase().includes(term)`.
* **Resolution:** Shielded all search filters with default fallbacks: `(emp.job_title ?? '').toLowerCase().includes(term)`.

---

## 3. Comprehensive 17-Point Runtime Reliability Audit

| # | Risk Area | Status | Mitigation Implemented |
|---|-----------|:------:|------------------------|
| **1** | **Null / Undefined Fields** | ✅ Resolved | All string functions (`.charAt()`, `.split()`, `.toLowerCase()`, `.replace()`) are protected with `?? ''`. Guarded `vcard.ts` name splitting and `PublicEventRegistration.tsx` pass name formatting. |
| **2** | **Empty Strings** | ✅ Resolved | Departure notice in [`PublicCard.tsx`](src/components/card/PublicCard.tsx) now sanitizes `companySite` via `safeWebUrl(company?.website) || '/'` so empty strings never produce broken `<a href="">` links that reload the page. |
| **3** | **Missing DB Records** | ✅ Handled | Non-existent records return clean 404-style UI states for cards, events, and staff event check-ins. |
| **4** | **Failed Supabase Queries** | ✅ Handled | Supabase errors are parsed via `assertResult()` in [`errors.ts`](src/lib/errors.ts). Mutation handlers in [`AdminLayout.tsx`](src/components/admin/AdminLayout.tsx) are wrapped in `try/catch` to surface friendly user error alerts. |
| **5** | **Loading States** | ✅ Handled | Spinners and disabled state feedback on card generation, check-ins, and workspace syncing. |
| **6** | **Error States** | ✅ Handled | In-app notification banners and retry actions across all major dashboard tabs. |
| **7** | **Missing / Broken Images** | ✅ Resolved | Profile images in [`OverviewView.tsx`](src/components/admin/OverviewView.tsx) and [`EmployeesView.tsx`](src/components/admin/EmployeesView.tsx) include `onError` fallback handlers that hide broken image tags and cleanly display name initials. |
| **8** | **Invalid URLs** | ✅ Resolved | Strict protocol validation with `safeWebUrl()` across templates, vCard generation, and profile links. |
| **9** | **Missing Company Data** | ✅ Handled | Fallback `INITIAL_COMPANY_SETTINGS` and `resolveCardCompanyName()` ensure individual cards work without formal workspace metadata. |
| **10** | **Empty Employee Lists** | ✅ Resolved | [`WidgetEditorModal.tsx`](src/components/admin/creation/WidgetEditorModal.tsx), [`BannerEditorModal.tsx`](src/components/admin/creation/BannerEditorModal.tsx), and [`SignatureBannerEditorModal.tsx`](src/components/admin/creation/SignatureBannerEditorModal.tsx) safely guard against empty lists (`employees.length === 0`). |
| **11** | **Search/Filter with Incomplete Records** | ✅ Resolved | Guarded against nullish attributes on leads, contacts, and cards. |
| **12** | **Public Card Unusual Slugs** | ✅ Handled | URI decoding and parameter parsing protect against malicious or malformed slug strings. |
| **13** | **Responsive / Mobile Rendering** | ✅ Handled | Mobile drawers, viewport adaptation (`100dvh`), and responsive dialogs. |
| **14** | **Permissions / RLS Failures** | ✅ Handled | PostgREST error codes (e.g. `42501`) map to readable auth failure messages. |
| **15** | **Create / Edit / Delete UX** | ✅ Resolved | Replaced browser native `window.confirm()` with an accessible in-app modal component ([`ConfirmDialog.tsx`](src/components/common/ConfirmDialog.tsx)). |
| **16** | **Direct URL Access** | ✅ Handled | Route-level 404 screens for missing cards (`/card/:slug`) and missing events (`/event/:slug`). |
| **17** | **Duplicate DB Records** | ✅ Handled | Unique constraints on slugs with postgres code `23505` mapped to user alerts. |

---

## 4. Database Architecture & Health Verification

### 4.1 Security Model
The application uses a **zero-trust, custom token-based PostgreSQL architecture**:
- **No direct table access:** Direct `SELECT`, `INSERT`, `UPDATE`, `DELETE` queries without authorization are locked down via Row-Level Security (RLS).
- **`SECURITY DEFINER` RPCs:** All business transactions (workspace provisioning, card creation, check-ins, event registration) execute through validated stored procedures.

### 4.2 Core Database Schema
1. `zuntra_user_accounts` — User identity and salted/hashed authentication credentials.
2. `zuntra_user_sessions` — Active session tokens with expiry tracking.
3. `zuntra_workspaces` — Multi-tenant workspace and company settings.
4. `zuntra_departments` — Organizational departments.
5. `zuntra_cards` — Digital business cards, event passes, and creator profiles.
6. `zuntra_card_events` — Analytics events (views, qr scans, contact saves, outbound clicks).
7. `zuntra_events` — Remote event hub records.
8. `zuntra_registrations` — Attendee event registrations and QR check-in codes.
9. `zuntra_leads` — Two-way contact exchanges captured via cards.

### 4.3 Previously reported live diagnostics — not independently verified
- **URL:** `https://qjqfbwddbienjalumseq.supabase.co`
- **Tables Status:** All 9 tables active and responsive.
- **RPC Status:** 
  - `zuntra_register` — Verified (provisions account & returns token).
  - `zuntra_create_workspace` — Verified (creates organization & assigns role).
  - `zuntra_create_card` — Verified (stores card properties).
  - `zuntra_list_cards` — Verified (returns card dataset).
  - `zuntra_signout` — Verified (safely revokes active session).

---

## 5. Key Modified Files & Components

- [`src/components/admin/AdminLayout.tsx`](src/components/admin/AdminLayout.tsx): Integrated [`ConfirmDialog`](src/components/common/ConfirmDialog.tsx), wrapped mutations in `try/catch` with load error notifications, and cleaned up action signatures.
- [`src/components/admin/EmployeesView.tsx`](src/components/admin/EmployeesView.tsx): Added `onError` fallback on avatars, guarded filters, and relaxed delete handler types.
- [`src/components/admin/OverviewView.tsx`](src/components/admin/OverviewView.tsx): Added image load fallbacks to initials, guarded string operations.
- [`src/components/admin/DepartmentsView.tsx`](src/components/admin/DepartmentsView.tsx): Cleaned up async handler prop types.
- [`src/components/card/PublicCard.tsx`](src/components/card/PublicCard.tsx): Sanitized departure company URL with `safeWebUrl()` and added image error resilience.
- [`src/components/common/ConfirmDialog.tsx`](src/components/common/ConfirmDialog.tsx): Accessible inline confirmation modal replacing blocking `window.confirm`.
- [`src/utils/vcard.ts`](src/utils/vcard.ts): Guarded `full_name` parsing against null/undefined.

---

## 6. How to Run, Test, and Build

```bash
# 1. Install dependencies
npm install

# 2. Run local development server (port 5180 or default)
npm run dev

# 3. Run automated unit test suite (pglite in-memory postgres)
npm test

# 4. Run TypeScript compile check
npx tsc --noEmit

# 5. Production build
npm run build
```

---

## 7. Operational Guidelines for Future Development

1. **Always use nullish coalescing on string transformations:** When working with optional database fields, default to `(field ?? '')` before calling `.toLowerCase()`, `.trim()`, `.split()`, or `.charAt()`.
2. **Always sanitize public web links:** Never assign raw user-entered URLs directly to `<a href="...">`. Use `safeWebUrl(url)` from [`presentation.ts`](src/utils/presentation.ts).
3. **Use in-app modal dialogs:** Avoid native browser `window.confirm()` or `window.prompt()` as they block thread execution and degrade mobile UX.
4. **Preserve RPC integrity:** All database mutations must continue through the designated `zuntra_*` RPC procedures to preserve multi-tenant security and RLS compliance.


## September 28 verification addendum (current)

- Current frontend uses custom token RPC authentication, not Supabase Auth. The earlier REPAIR_STATUS architecture describes a historical implementation.
- Access to configured project `qjqfbwddbienjalumseq` was retried and denied. Earlier live verification claims above cannot be corroborated. No live database changes or data deletion were performed during this audit.
- Fixed unchecked mutation errors for cards, departments, settings, events, attendee check-ins and contact exchange. Added current-store regression tests.
- Account mode now persists in workspace `card_settings` JSON using the existing update RPC; local mode overrides no longer mask server state. Policy saves preserve mode. Verified with a shared-server test double across independent stores, not actual devices against Supabase.
- Session validation outages retain the stored session and display a warning; sign-out-all failures are surfaced. Signup provisioning errors are checked.
- Department/settings/attendee forms no longer report success after rejected writes. Attendee forms await persistence before clearing input. Dashboard refreshes ignore stale request errors/results.
- Fixed mobile empty-card action overflow, avatar recovery after a changed image URL, settings remount on company switch, confirmation keyboard focus, clipboard error feedback and null attendee export fields.
- Removed fabricated Wallet and unsupported NFC success actions. Actual native Wallet integration remains unavailable.
- Browser verification: all 12 development fixture pages at desktop and 390px mobile; mobile empty states; all five asset editor preview switches. These use fictional fixtures, not authenticated live records.
- Existing database tests cover only the older Supabase Auth migration. They do not validate the current custom-auth SQL or a live deployment. New store tests cover client error propagation and persisted mode behavior.
- Remaining: live custom-auth schema/RPC/security review, actual cross-device/public-slug validation, recovery of legacy local records (current import disabled), role-based team membership, profile-menu company switcher, real billing/Wallet integrations and deployed URL configuration.
- Never run historical setup scripts wholesale against live data: the full custom-auth setup contains DROP statements. Reconcile the deployed schema before preparing any additive migration.

## September 28 follow-up fixes
- Added explicit adapters between frontend Employee fields and the checked-in custom SQL's `name/title/channels/meta` card shape, including the flat public-card response. Status-only updates read existing data to retain contacts/template/details. Public metadata does not duplicate private contact values. Analytics and lead `card_id` fields are normalized for filters.
- Fixed Create Company incorrectly renaming the active company. Separated create/rename form actions and moved the company selector into an expandable Account & companies menu. Authenticated browser testing remains pending.
- Cards no longer silently assign the first department; business cards can explicitly have no department. Counts use actual department IDs and no longer revive stale nonzero cached counts.
- Shared event/check-in and SEO URLs now honor VITE_PUBLIC_SITE_URL. Malformed encoded route paths return an error page instead of crashing React.
- CSV exports quote all values, preserve newlines/hash characters, and neutralize spreadsheet formulas. Clipboard success is shown only after the copy succeeds. Walk-in ticket selection defaults to the actual event's first ticket type.
- IMPORTANT newly identified database risks: the checked-in full custom-auth SQL has several SECURITY DEFINER list/mutation functions that validate a session but do not validate workspace ownership (e.g. list/update cards, departments and check-in toggles). The card update function also ignores slug changes. These are server-side defects; frontend checks cannot secure them. Live definitions must be inspected and fixed using an additive migration before production readiness can be claimed. The connector still cannot access that project. No live schema has been changed.

## September 28 live database patch execution & verification ✅
- The non-destructive repair migration `supabase/repairs/custom_auth_ownership.sql` was executed on the live Supabase project (`qjqfbwddbienjalumseq`).
- **Live Verification**: End-to-end tests confirmed cross-workspace queries now return `42501 (Workspace not found or access denied)` when attempted by non-owners, while legitimate workspace owners retain full read/write access.
- Stored procedures patched live: `zuntra_list_cards`, `zuntra_update_card`, `zuntra_delete_card`, `zuntra_list_departments`, `zuntra_create_department`, `zuntra_delete_department`, `zuntra_list_events`, `zuntra_create_event`, `zuntra_get_event`, `zuntra_list_registrations`, `zuntra_toggle_check_in`, `zuntra_list_card_events`, `zuntra_list_leads`.
- Mirrored migration into `supabase/migrations/20260928_custom_auth_ownership.sql` for version-controlled deployment parity.
