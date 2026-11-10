# UI/UX audit (Playwright), 2026-11-05

**Scope.** The 19 admin screens in the local review page (`/__ui-audit`), each at desktop (1440x900) and phone (390x844), with data and with the "Empty states" toggle on: 76 captures. Not covered: public cards, marketing pages, login/signup, and every modal. Screens use fictional data, so billing, integrations and similar backend-dependent states show fixture behaviour.

**Method.** Playwright with installed Chrome. For each capture: full-page screenshot, console errors, horizontal overflow, headings, unnamed buttons/links, images without alt, form fields without a label, small touch targets and tiny text. Screenshots: scratchpad `audit/shots/` (not committed). I looked at 8 of the 76 images by eye (home, contacts empty, employees mobile, analytics mobile, contacts mobile, branding, billing); the rest are covered by the automated checks only.

## Clean results
- No page failed to load; no console errors; no horizontal scrolling on any screen at 390px.
- Every screen has useful empty-state text (checked: contacts has an icon, a plain explanation and a next-step button).
- Every screen except the lead-form modal has exactly one page heading.

## Findings

| # | Severity | Where | Finding | Fix |
|---|---|---|---|---|
| 1 | ~~Medium~~ | Branding | **Withdrawn, my mistake.** The helper text names the real defaults (#CC785C, #D97706); the review page simply had other colours saved. No change needed. | None. |
| 2 | Medium | Branding, Lead form, Event registration, Cards list | 15 form fields have no programmatic label: search box on Cards, company name/website/colour/bio on Branding, name/email/phone/company/note in the lead form, name/email/company/ticket in event registration. They have visible text near them, but screen readers get nothing and clicking the text does not focus the field. | Connect each label with `htmlFor`/`id`, or add `aria-label`. The shared `Input` component is the best single place to do it. |
| 3 | Medium | Analytics (phone) | The chart title, its subtitle and the Views/Interactions legend sit on top of each other. The five metric cards leave an orphan card ("Shares") half-width, then "Link clicks" alone on the next row. | Stack the legend under the title on narrow screens. Use a 2-column grid that ends on a full row, or a 6th card. |
| 4 | Medium | Mobile, all list screens | Controls are shorter than 36px: Cards filters (30px), Contacts export/search (34px), date range buttons (30px), Departments chips (26px), settings toggles (24px high). Phones want about 44px. | Raise min-height to 40-44px on touch screens only, keeping the compact desktop look. |
| 5 | Low | Analytics | "Contact Saves" shows "vCard (.vcf) downloaded" in green even when the count is 0. | Show the green caption only when the count is above zero. |
| 6 | Low | Several | 1 to 12 text elements per screen are under 11px (Analytics and lead form have 12). | Set a floor of 11-12px for any text people need to read. |
| 7 | Low | Contacts (phone) | The contact name looks greyed and lighter than the text under it, so the main link on each row reads as secondary. Needs a look in a real browser to confirm. | Give it the same ink colour and weight as other titles. |
| 8 | Low | Home | The "next introduction" hero box has a large blank middle (no photo or QR) when the card has no cover. | Show a QR or a card thumbnail in that space. |
| 9 | Info | Billing | Shows "Please sign in to access your workspace" and "Status: Loading" in the review fixture, because there is no session here. Payments are out of scope, so I did not look further. | Re-check with a real signed-in session. |

## What I would fix first
1. Field labels (finding 2). Real accessibility gap, one shared component.
2. Phone touch targets (4) and the Analytics layout (3). These are what a phone user hits first.
3. The branding copy (1). Trivial, and it currently tells people the wrong default.

## Not yet audited
Public card pages, marketing pages, login/signup/reset, the card editor and other modals, the check-in screen. A second pass would cover those, plus colour contrast (not measured here).

## Fix status (2026-11-09)

Re-ran the same checks after the fixes.

| # | Status | What changed |
|---|---|---|
| 1 | Withdrawn | Not a bug. |
| 2 | Fixed | Labels connected to their fields on Branding, the lead form, event registration, and a label on the Cards search. Unlabelled fields: 15 to 0. |
| 3 | Fixed | Chart legend stacks under the title on phones; six metric cards now fill three even rows. |
| 4 | Mostly fixed | Phone-width rule in `src/components/admin/touch-targets.css` (buttons 40px, fields 44px). Under-size controls on phones: 59 to 8. Then fixed the rest: checkboxes 24px, icon links and event links 40px. Only an email address inside the signature preview is left (not a control). |
| 5 | Fixed | Caption reads "No saves yet" at zero, green only when there are saves (and a darker green for readability). |
| 6 | Fixed | The 9px badges and form hint are now 10px. The 10px uppercase section labels are a deliberate style and the 8px "DIGITAL" label is part of the approved card design, so both stay. |
| 7 | Withdrawn | Not a bug. Names looked grey only because the review page has no open-contact handler, so the button is disabled at 50% opacity. In the app it is enabled. (Also tidied: the select checkbox now sits in the card's top corner on phones instead of taking its own row.) |
| 8 | Fixed | The home hero box no longer stretches to the checklist's height, so the gap is gone. |
| 9 | Not actionable here | Billing only shows the sign-in message because the review page has no session. It is payments, which is out of scope. |

Still true after the fixes: no console errors, no sideways scrolling at 390px on any of the 19 screens.
