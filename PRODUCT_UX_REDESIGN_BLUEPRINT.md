# Zuntra Digital Cards — Product UX Redesign Blueprint

**Audience:** Product, Design, Frontend, Backend, and QA  
**Purpose:** Define a premium, scalable product structure for individual professionals, teams, departments, enterprise administrators, and event organizers.  
**Status:** Implementation proposal based on the current frontend and engineering handover. Existing product capabilities are distinguished from proposed capabilities below.

---

## 1. Product direction

Zuntra should feel like a professional identity and networking workspace, not a collection of loosely connected card editors. The main product model should be:

1. A person owns a professional identity and one or more digital cards.
2. A workspace organizes people, teams, brand rules, and shared events.
3. Public cards and event passes make identity useful outside the workspace.
4. Contacts and analytics show what happened after a card or event was shared.
5. Governance controls become visible when the workspace has the roles and services to support them.

The experience should start simple for an individual and reveal team and enterprise controls only when relevant. Personal and company modes should be views over a consistent product model, not separate products with different terminology.

### Experience principles

- **Identity first:** The user should always know which person, card, and workspace they are editing.
- **One clear next action:** Each screen should prioritize one primary action and keep secondary tools contextual.
- **Progressive complexity:** Solo users see a short, focused navigation. Team and enterprise workspaces gain People, Departments, Events, and Governance when enabled.
- **Public flows are mobile-first:** A recipient should be able to view, save, share, and connect from a phone without creating an account.
- **Trustworthy capabilities:** Do not present SSO, SCIM, approval workflows, audit logs, Wallet passes, billing controls, or other integrations as active until they are implemented and verified.
- **Safe defaults:** New cards should be drafts until reviewed and published; sharing controls should be explicit; event admission credentials should be treated as private.

---

## 2. Current product review

### Strengths to retain

- The product supports public business cards, multiple card templates, QR sharing, contact exchange, lead export, analytics, departments, event registration, digital passes, and staff check-in.
- The frontend already has an individual/company account mode, organization selection, card-level visibility settings, and a range of creation tools.
- Public card and event pages are distinct from the protected workspace.
- The custom RPC data layer and ownership controls provide a foundation for multi-tenant access. UX changes must preserve the RPC-only mutation path.
- Existing UI work has addressed the anonymous landing showcase, employee mobile list, lead cards, modal footers, and several visual consistency issues.

### Structural friction found in the current implementation

1. **Workspace screens are mostly local tabs.** `AdminLayout` switches an `activeTab` state while the browser remains at `/admin`. A user cannot reliably bookmark or share a destination, and browser back/forward does not describe in-app navigation.
2. **The navigation mixes different kinds of things.** Cards, Events, Departments, Themes, Assets, Analytics, Billing, and Company Settings all sit at one level. Some are daily work; others are configuration or account administration.
3. **Personal and company modes duplicate labels and behaviors.** They use different navigation lists rather than a common hierarchy with role- and workspace-aware visibility.
4. **“My Cards & Team” combines two separate tasks.** A person looking for their card and an administrator managing many employees need different views, filters, and actions.
5. **Creation tools are scattered.** A global create menu offers cards, passes, widgets, banners, and signatures, while related design defaults also appear elsewhere. People have to understand asset types before they know the intended outcome.
6. **Contacts terminology is unclear.** “Contacts & Leads” mixes the prospect record with the workspace’s follow-up process. “Leads” should describe captured prospects; “Contacts” should describe the card owner’s saved people only if that feature exists.
7. **Enterprise Governance overstates its current capability.** The page contains useful organization/brand summaries, but provisioning, approvals, audit log, and compliance are empty placeholder panels. Those need to be hidden, marked as unavailable, or implemented before being promoted as enterprise functionality.
8. **Authentication language is inconsistent with the product flow.** The password recovery screen copy suggests an email reset link, while current behavior tells signed-out users to sign in and change the password in settings. The labels and flow need to match the actual supported recovery method.
9. **The event organizer and attendee experiences are adjacent but not modeled as distinct journeys.** Event creation, attendee management, public registration, attendee passes, and staff scanning should have explicit states and handoffs.
10. **The current route set needs a stable product hierarchy.** `/admin`, `/card/:slug`, `/event/:slug`, `/checkin/:id`, `/design-studio`, `/login`, and `/signup` exist; workspace sub-pages are not first-class routes.

### Baseline capability labels

This blueprint uses three capability levels:

- **Available:** Present in the current app or supported by the existing frontend/store flow.
- **Needs product/API work:** The UI has a placeholder or partial flow, but backend authorization, persistence, integration, or operational behavior must be completed.
- **Future:** A deliberate extension to the current product, not a claim that it already exists.

---

## 3. Revised information architecture

### Public experience

- Marketing home
- Product/design preview
- Sign up / sign in / recovery
- Public professional card
- Public event registration and attendee pass
- Staff event check-in (protected)

### Signed-in workspace

**Core navigation**

1. **Home** — role-aware summary and next steps.
2. **Cards** — personal card, team cards, drafts, published cards, templates, and distribution.
3. **Contacts** — captured leads and follow-up status.
4. **Events** — event setup, registrations, attendee passes, and check-in.
5. **Insights** — views, saves, QR scans, shares, contact exchanges, and exports.

**Workspace administration** (company workspaces and authorized roles only)

- People & teams
- Departments
- Brand & defaults
- Access & governance

**Account menu**

- Workspace switcher
- Billing & plan
- Personal profile and security
- Help / support
- Sign out

### Personal workspace variation

Keep the same mental model, with irrelevant team controls removed:

- Home
- My Card(s)
- Contacts
- Insights
- Design & sharing (card editor, QR, signature, embed assets)

Account settings and subscription remain in the account menu. An explicit **Create a team workspace** action replaces the current mode-switch button. This avoids silently converting an individual workspace into a company workspace.

### Company and enterprise variation

- Home
- Cards
- Contacts
- Events (when enabled)
- Insights
- **People & teams** (People, Departments)
- **Workspace settings** (Brand, Defaults, Access & governance)

Billing and account-level security remain under the account menu. Enterprise-only features appear only when provisioned and usable; otherwise, show a clear setup state with an owner and next step rather than empty tabs.

---

## 4. Navigation model

### Desktop

- Left sidebar with workspace identity and a searchable workspace switcher at the top.
- Primary navigation grouped into **Workspace** and **Manage** sections.
- One visually clear active destination; badges show actionable counts only (for example, new leads or upcoming events), not total record counts on every item.
- Bottom account area contains avatar, name, role, settings, help, and sign out.
- Global **Create** action in the header opens a task-oriented menu: “Create a card,” “Create an event,” and “Create a shared asset.”

### Mobile

- Compact top bar with workspace name and an accessible menu button.
- Bottom navigation for the four highest-frequency destinations: Home, Cards, Contacts, and Events (hide Events if not enabled). “More” opens Insights and workspace administration.
- Creation action stays accessible without covering content or conflicting with browser safe areas.
- Public card and attendee pass actions remain thumb-reachable and require no account.

### Navigation behavior

- Every workspace destination maps to a URL and supports browser back/forward.
- Switching workspace preserves the destination when the user is authorized; otherwise return to that workspace’s Home with an explanation.
- Deep links preserve a requested destination through sign-in, then return the user to it if access is granted.
- The active workspace and role are always visible in the shell.
- On narrow screens, close the navigation drawer after a destination is selected.

---

## 5. Recommended screen names and routes

Use stable workspace identifiers in authenticated URLs. Keep existing public URLs working as aliases so printed QR codes and previously shared links do not break.

| Screen | Recommended route | Access |
|---|---|---|
| Marketing home | `/` | Public |
| Design preview | `/studio` | Public demo |
| Sign in | `/login` | Public |
| Create account | `/signup` | Public |
| Password recovery | `/account/recovery` | Public, supported method required |
| Workspace Home | `/app/:workspaceId/home` | Signed in |
| Card library | `/app/:workspaceId/cards` | Signed in, role filtered |
| Create card | `/app/:workspaceId/cards/new` | Card editor permission |
| Card details / publish | `/app/:workspaceId/cards/:cardId` | Card access |
| Edit card | `/app/:workspaceId/cards/:cardId/edit` | Card edit permission |
| Card sharing | `/app/:workspaceId/cards/:cardId/share` | Card access |
| Contacts / captured leads | `/app/:workspaceId/contacts` | Lead access |
| Lead detail | `/app/:workspaceId/contacts/:leadId` | Lead access |
| Events list | `/app/:workspaceId/events` | Event access |
| Create event | `/app/:workspaceId/events/new` | Event create permission |
| Event overview | `/app/:workspaceId/events/:eventId` | Event access |
| Event attendees | `/app/:workspaceId/events/:eventId/attendees` | Attendee access |
| Event check-in | `/checkin/:eventId` | Staff authorization |
| Insights | `/app/:workspaceId/insights` | Analytics permission |
| People | `/app/:workspaceId/people` | People administration |
| Departments | `/app/:workspaceId/departments` | People administration |
| Workspace brand | `/app/:workspaceId/settings/brand` | Workspace admin |
| Workspace access | `/app/:workspaceId/settings/access` | Owner/admin; capabilities gated |
| Billing | `/account/billing` | Billing owner |
| Profile and security | `/account/profile` | Signed in |
| Public card | `/card/:slug` (retain `/p/:slug`) | Public |
| Public event registration | `/event/:slug` | Public |

### Routing and migration notes

- Preserve `/admin` as a redirect to the active workspace Home.
- Preserve `/design-studio` as an alias to `/studio`.
- Keep `/card/:slug`, `/p/:slug`, and `/event/:slug` stable for public links.
- Do not expose internal database IDs in public routes. Workspace IDs can be opaque IDs or stable, non-sensitive slugs; authorization must never depend on obscurity.
- Deep route access must re-check workspace membership and resource ownership server-side through the existing RPC boundary.

---

## 6. Dashboard hierarchy

### Workspace Home: shared structure

1. **Context header:** workspace name, current role, period, and one primary action.
2. **Action queue:** drafts needing publication, incomplete profiles, new leads, upcoming events, failed syncs, or invitations awaiting action.
3. **Core summary:** active cards, card views, contact saves, new leads; event metrics appear only for event workspaces.
4. **Recent activity:** recent leads, card changes, event registrations, and check-ins, filtered to what the viewer can access.
5. **Quick actions:** create card, invite person (authorized roles), create event (when enabled), share a card.

Avoid greeting banners and decorative metrics that do not suggest an action. Empty states should tell users what to do next and offer a direct action.

### Solo Home

- Lead with the owner’s primary published card and public link.
- Show a publication checklist: add a photo, verify contact channels, preview, publish, share QR.
- Show recent contact exchanges and simple performance trends.
- Do not show empty department, governance, or enterprise panels.

### Team Home

- Lead with team publishing status and operational work: drafts, missing profiles, unassigned cards, and recent leads.
- Show team card adoption and engagement by department only when there is enough data.
- Provide invite and bulk assignment actions for authorized roles.

### Enterprise Home

- Add governance tasks only for active capabilities: access review, brand exceptions, provisioning health, and audit events.
- Keep workspace adoption and event operations available as distinct modules.
- Show data freshness and scope of metrics, especially when filtered by department or role.

---

## 7. Role and access model

The interface should express permissions, but the backend remains the authority. All read/write access must be validated by the custom RPC procedures and workspace membership checks.

| Role | Intended scope | Typical permissions |
|---|---|---|
| **Personal owner** | Own personal workspace | Manage own cards, sharing, captured leads, settings, and plan |
| **Workspace owner** | Entire workspace | Manage workspace, people, cards, brand, plan, and access |
| **Workspace admin** | Entire workspace, excluding ownership/billing transfer unless explicitly allowed | Manage people, cards, departments, events, and settings |
| **Department manager** | Assigned department(s) | View/manage assigned team cards and department-level insights |
| **Card member** | Own assigned card(s) | Edit allowed profile fields, preview, publish/share if policy permits |
| **Event organizer** | Assigned event(s) | Configure event, manage registrations and attendee communications |
| **Check-in staff** | Assigned event(s), check-in scope only | Scan/search passes and check in attendees; no lead, billing, or workspace administration |
| **Analyst** | Approved reporting scope | View/export permitted analytics; no profile or people mutations |

### Access UX requirements

- Show the user’s role in the workspace switcher or account menu.
- Hide unavailable actions; when a disabled action is useful context, explain who can grant access.
- Use permission-specific empty and denied states that preserve safe navigation.
- Separate event admission QR codes from public profile QR codes; make pass privacy explicit.
- Enterprise SSO, SCIM, audit logs, approval rules, and compliance reporting are **not available** until implemented and verified. Do not imply that selecting these labels activates them.

---

## 8. Page-by-page UX flows

### 8.1 Marketing home

**Goal:** Help a visitor understand the product and reach a relevant starting point.

1. Hero explains the outcome: a trusted digital identity for people, teams, and events.
2. Primary CTA: **Create your card**. Secondary CTA: **Explore examples**.
3. Role-based entry points: Individual, Team, Event organizer, Enterprise.
4. Interactive examples show curated demo cards regardless of sign-in state.
5. Explain contact exchange and privacy before pricing or signup.
6. Pricing and capability statements reflect only current, supportable product behavior.

### 8.2 Sign up and first-run setup

1. Ask the user to create an account with name, email, and password.
2. Ask a single intent question: **Just me**, **My team**, or **An event**. Defer company name and optional details until needed.
3. Create or select a workspace with a visible workspace type and owner.
4. For solo users, start a personal card draft; for a team, offer invite/import after the owner creates their own card; for event organizers, start an event setup checklist.
5. Collect only minimum fields to publish. Clearly mark what is public.
6. Show a preview before publishing and an explicit **Publish card** action.
7. Finish with a share sheet: copy public link, download/share QR, and optional signature assets.

Never silently switch workspace type, assign a card to a department, publish a draft, or share private contact channels.

### 8.3 Sign in and recovery

1. Sign-in explains the account/workspace destination.
2. Password recovery copy must match the actual credential recovery protocol. If email recovery is unsupported, remove the misleading “receive a reset link” promise and provide a working verified alternative.
3. Preserve the requested deep link through authentication.
4. After authentication, show an organization chooser only when the user has multiple workspaces.

### 8.4 Workspace Home

1. Confirm active workspace and role.
2. Put outstanding tasks before aggregate charts.
3. Surface quick actions according to role and workspace type.
4. Link each summary number to the filtered destination that explains it.
5. Provide meaningful loading, empty, error, and stale-data states.

### 8.5 Cards

**Library:** Search, filters for status/type/department/owner, table on desktop and cards on mobile, bulk actions for authorized roles. The default view is **My cards** for a solo user and **Team cards** for workspace administrators.

**Create/edit:** Start with the outcome (Professional card, Event profile, Product showcase, Creator profile). Use one progressive form with only relevant fields. Keep preview accessible, preserve draft changes, show validation next to fields, and use a fixed action footer on mobile and desktop.

**Review/publish:** Show public preview, public/private channel summary, card owner, destination URL, and current publication status. Publishing is an explicit action with a clear success result and direct share controls.

**Share:** Present copy link and QR first. Put downloads, email signature, and embeddable widget under “More ways to share.” Do not show unsupported NFC or Wallet success states.

### 8.6 Public professional card

1. Load quickly with a strong identity hierarchy: photo/initials, name, role, organization.
2. Primary action is **Save contact**; secondary action is **Connect** or **Exchange details**.
3. Show only channels allowed by the owner’s visibility settings.
4. Use accessible, safe external links and clear labels for email, phone, website, and social links.
5. Keep contact exchange short, explain what the recipient shares, and confirm after successful submission.
6. Provide share/QR controls without requiring login.
7. Show a helpful unavailable state for inactive or missing cards without leaking private record details.

### 8.7 Contacts and captured leads

1. Name the screen **Contacts** with a clear subheading **Captured from your cards**; keep “Lead” as the record type if sales follow-up is the intent.
2. Default to newest first; filters: card, date, status, department, and event source where supported.
3. Contact list cards show name, company, email, phone, source card, captured date, note, and follow-up status.
4. One-click copy actions confirm success accessibly. Email/phone should remain actionable without using unsanitized public URL inputs.
5. Lead detail supports notes, status, and export only when persistence and permissions exist.
6. CSV export shows exactly which filtered records will be exported and retains formula neutralization.

### 8.8 People and Departments

1. Separate **People** (membership, invitations, roles) from **Departments** (organization structure and card grouping).
2. Invite flow asks for email, role, and optional department; preview the permission scope before sending.
3. People list supports pending/active/suspended states, role, department, and last activity where available.
4. Department pages show members, assigned cards, and scoped insights.
5. Bulk actions require confirmation and clearly state their scope.
6. Until invitations and role membership are implemented end-to-end, do not present a fake invite or role-management control.

### 8.9 Events

**Organizer setup:** Create event → define title/date/time zone/venue and registration window → define ticket types/capacity → preview registration page → publish.

**Event overview:** Registration status, attendee count, checked-in count, recent registrations, and prominent actions: **View registration page**, **Manage attendees**, **Open check-in**.

**Attendees:** Search/filter, registration details, pass resend/download where supported, manual check-in with audit feedback, and CSV export where supported.

**Public registration:** Mobile-first event details → minimal form → explicit privacy/consent copy → confirmation page with admission QR and instructions. Clearly explain that the admission pass QR is private and distinct from the attendee’s public networking profile.

**Check-in staff:** Event-scoped staff access → camera permission explanation → scanner → success/duplicate/invalid states → manual lookup fallback. Do not expose workspace-wide data or admin navigation.

### 8.10 Insights

1. Start with time period and scope filters (workspace, department, card, event).
2. Define each metric in plain language: views, unique visits if available, QR scans, contact saves, shares, exchanged contacts.
3. Distinguish measured events from inferred estimates.
4. Link charts to the underlying cards or leads where permissions allow.
5. Provide accessible chart summaries and CSV export; retain privacy controls for small groups.

### 8.11 Brand and workspace settings

- **Brand & defaults:** Logo, colors, default templates, visibility defaults, and public URL domain when configured.
- **Workspace profile:** Name, workspace type, and contact/support details.
- **Access & governance:** Only verified access controls, logs, approvals, and integrations.
- Use page-level save status and unsaved-change protection. Explain which settings affect existing cards versus newly created cards.

### 8.12 Billing and account

- Billing is account-owner scope, separate from workspace profile settings.
- Show current plan, seats/usage with definitions, renewal/cancellation state, and receipts only when connected to a real billing provider.
- Profile/security holds personal details, credential changes, active sessions, recovery, and sign out.
- If payment integration is unavailable, present a transparent contact/sales path instead of simulated checkout controls.

---

## 9. Key UX improvements over the current experience

| Current pattern | Recommended pattern | User benefit |
|---|---|---|
| `/admin` with local tab state | Route-addressable workspace pages | Bookmarking, browser history, deep links, clearer handoff |
| One long mixed navigation list | Grouped, role-aware navigation | Less scanning and lower cognitive load |
| “My Cards & Team” combined | Personal cards and team administration separated | Each user sees the correct object and actions |
| Personal/company modes with duplicate IA | One IA that progressively reveals workspace tools | Easier transition from solo to team |
| Asset-type-first creation menu | Goal-first creation and contextual sharing tools | Users choose an outcome, not an implementation artifact |
| Overview metrics before tasks | Action queue before metrics | Clearer next steps and better onboarding |
| Placeholder enterprise tabs | Capability-gated governance setup | Honest product claims and fewer dead ends |
| Event actions mixed into general admin | Event lifecycle with organizer, attendee, and staff roles | Safer and clearer event operations |
| Password-recovery promise mismatch | Recovery flow aligned with supported auth | Less account-recovery confusion |
| Independent modal styles | Shared editor shell, fields, preview, and fixed actions | Consistency and fewer overflow regressions |
| Basic confirmation/toast patterns | Explicit save/publish/share outcomes with undo where safe | More confidence and recoverability |

---

## 10. Frontend implementation blueprint

### Application shell

- Replace `activeTab`-only navigation with a router and nested authenticated workspace layout.
- Add route guards that resolve session, selected workspace, and permissions before rendering resource data.
- Centralize nav definitions with `label`, route, icon, capability flag, and required permission; derive visible items from workspace type and role.
- Add breadcrumb/page title metadata for deep routes.
- Keep existing `dataStore`/`store-core` RPC operations as the only mutation interface.

### Suggested component structure

```text
src/app/
  router.tsx
  routes/
    MarketingRoute.tsx
    AuthRoute.tsx
    WorkspaceRoute.tsx
    PublicCardRoute.tsx
    PublicEventRoute.tsx
    CheckinRoute.tsx
  shell/
    WorkspaceShell.tsx
    WorkspaceSwitcher.tsx
    PrimaryNavigation.tsx
    MobileNavigation.tsx
    AccountMenu.tsx
  features/
    home/
    cards/
    contacts/
    people/
    departments/
    events/
    insights/
    settings/
```

This is a target organization, not a requirement to move all current files before routing behavior is delivered. Feature-by-feature migration is safer.

### Shared screen states

Every data-driven page should define:

- Loading skeleton with stable layout dimensions.
- Empty state with explanation and one direct next action.
- Error state with retry and a human-readable message.
- Permission-denied state that does not reveal resource existence unnecessarily.
- Stale/offline state where appropriate, without claiming unsaved data is persisted.
- Success confirmation for copy, save, publish, invite, export, and check-in actions.

### Shared interaction standards

- One primary action per screen; secondary actions use outline/ghost styling.
- Destructive actions state exactly what is deleted or revoked and use the in-app confirmation dialog.
- Forms preserve valid input after server errors.
- All controls have labels, keyboard access, visible focus, and status messages announced to assistive technology.
- Public links use `safeWebUrl`; optional DB strings use null-safe transformations.
- Responsive layouts are designed at 360px, 390px, tablet, and desktop breakpoints.
- A shared editor shell provides fixed header/footer and a scrollable content region; preview switching must not hide unsaved changes.

---

## 11. Data and capability dependencies

The UX can only expose truthful capabilities. Before building the corresponding controls, confirm:

1. **Workspace membership and roles:** server-backed membership model, invitation lifecycle, role checks, and cross-workspace RPC ownership validation.
2. **Lead follow-up:** whether lead status, owner, notes, and activity history are persisted or only captured/exported today.
3. **Event roles:** event-scoped organizer/check-in authorization and scanner permissions.
4. **Analytics:** definitions for unique visits, retention, source attribution, and privacy thresholds.
5. **Recovery:** end-to-end supported password reset method and expiry/replay protections.
6. **Billing:** provider, subscription state source, seat counts, and cancellation/receipt behavior.
7. **Enterprise controls:** audit event schema, SSO/SCIM provider, approval policies, and compliance evidence.
8. **Card ownership and publishing:** draft/published state, card assignment, approval, and visibility defaults.

The handover notes conflicting reports about live database verification and ownership repair. Treat deployed schema and production access behavior as unverified until the current RPC definitions and tenant-isolation checks have been inspected against the active project. Do not run historical setup scripts wholesale; reconcile the live schema first.

---

## 12. Delivery phases and acceptance criteria

### Phase 0 — Flow and capability truth

- Confirm route behavior, role model, card lifecycle, password recovery, and event permissions.
- Mark every UI control as available, partial, or unavailable.
- Reconcile live RPC ownership checks before any role-based experience is exposed.

**Done when:** Product and engineering agree on capability scope; no page promises an unavailable action.

### Phase 1 — Navigation and orientation

- Add route-addressable workspace pages and preserve current links through redirects.
- Introduce workspace switcher, role label, grouped nav, and page titles.
- Separate personal and workspace card views.

**Done when:** Every core nav destination can be refreshed/bookmarked; browser back/forward behaves predictably; switching workspaces does not leak or show stale data.

### Phase 2 — Onboarding and card lifecycle

- Add intent-based onboarding for solo/team/event organizer.
- Establish draft → preview → publish → share.
- Consolidate card creation around card purpose and contextual sharing.

**Done when:** A new solo user can publish and share a card without entering team settings; a team owner can set up a workspace and create a first team card without dead ends.

### Phase 3 — Contacts and events

- Clarify captured-lead workflow, source attribution, follow-up status, and export.
- Separate event organizer overview, attendee management, public registration, and staff check-in.

**Done when:** Lead and event records are permission-scoped; public event registration works at phone width; admission QR privacy is clear; scanner staff cannot reach unrelated workspace data.

### Phase 4 — Team and enterprise governance

- Implement memberships, roles, departments, and scoped access.
- Promote only functional governance modules.
- Add audit/SSO/SCIM/approvals only after backend services exist.

**Done when:** Authorization is tested server-side for each role and cross-workspace access; UI visibility matches backend enforcement.

### Phase 5 — Quality and adoption

- Run moderated usability sessions with solo professionals, team admins, department managers, event organizers, and check-in staff.
- Review mobile layouts, accessibility, error recovery, and performance.
- Track funnel metrics without collecting unnecessary personal data.

**Suggested product measures:** time to first published card, share completion, card profile completion, successful contact exchange, event registration completion, median check-in time, and admin task success rate.

---

## 13. Release acceptance checklist

- [ ] Solo, team, department manager, event organizer, check-in staff, and enterprise owner flows are documented and permission-tested.
- [ ] Authenticated screens have stable URLs, deep links, refresh behavior, and browser history.
- [ ] Workspace identity and user role remain visible across all signed-in screens.
- [ ] Draft, preview, publish, and share states are explicit.
- [ ] Public card and registration flows work with keyboard and on small mobile screens.
- [ ] Lead exchange explains what is collected and confirms only after server success.
- [ ] Admission QR codes are clearly private and distinct from public profile QR codes.
- [ ] No placeholder enterprise or billing action is presented as operational.
- [ ] Loading, empty, failure, permission, and success states are designed and implemented.
- [ ] All mutations continue through the custom RPC store; tenant authorization is verified server-side.
- [ ] Existing public routes remain valid or redirect without breaking printed/shared links.
- [ ] Product copy for authentication, Wallet, NFC, billing, SSO, SCIM, and compliance matches verified capability.

---

## 14. Recommended first implementation slice

Deliver a low-risk foundation before a full visual rewrite:

1. Add a router and make Home, Cards, Contacts, Events, Insights, People, and Settings addressable.
2. Replace the flat sidebar with grouped, role-aware navigation while preserving existing view components.
3. Rename “My Cards & Team” into separate personal/team card views.
4. Update onboarding and auth recovery copy to match the supported flows.
5. Hide or clearly label unimplemented governance capabilities.
6. Validate the new navigation on authenticated and unauthenticated states at desktop and mobile sizes.

This yields immediate gains in findability and trust while allowing individual screens to be redesigned incrementally.
