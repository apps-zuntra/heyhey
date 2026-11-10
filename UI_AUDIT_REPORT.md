# Zuntra Digital Cards — UI/UX Audit & Action Report for Codex

> **Audit Date:** September 28, 2026  
> **Scope:** Full Desktop (1280px) & Mobile (390px) UI/UX, Navigation, Landing Page, Modals, Forms & Theme Polish  
> **Target:** Codex / Frontend Engineering  
> **Status:** Actionable Specification  

---

## 1. Executive Summary

While the application's underlying database, authentication, and TypeScript types are now rock-solid, a visual and interaction audit reveals **several critical UI defects, layout overflows, mobile table blowouts, and aesthetic inconsistencies**. 

Most notably:
1. **Modal Action Footers Clip & Overlay Form Fields** in card and widget editors.
2. **Tables Break on Mobile Viewports (<768px)** with clipped action icons, text cutoffs, and horizontal scrollbars.
3. **The Public Landing Page Has a Blank Gap** under "Test drive deployed live passes" for anonymous visitors.
4. **Visual Style Inconsistency:** Random pastel colors, mismatched emoji badges (`🗂️`, `🎟️`, `🏢`, `⚙️`), and unharmonious button styles distract from an otherwise premium aesthetic.

---

## 2. Critical UI Bugs (High Severity — Fix Immediately)

### 2.1 Modal Footer Floating & Vertical Clipping
* **Affected Files:**
  - [`src/components/admin/creation/BusinessCardEditorModal.tsx`](src/components/admin/creation/BusinessCardEditorModal.tsx)
  - [`src/components/admin/creation/WidgetEditorModal.tsx`](src/components/admin/creation/WidgetEditorModal.tsx)
  - [`src/components/admin/creation/SignatureBannerEditorModal.tsx`](src/components/admin/creation/SignatureBannerEditorModal.tsx)
* **The Visual Bug:**
  - In `BusinessCardEditorModal`, the sticky footer (`Cancel` and `Save Changes` buttons) renders **directly on top of the "Executive Bio / Summary" input box**, cutting the input field in half.
  - In `WidgetEditorModal`, the embed `<pre>` code block and the CTAs (`Copy code`, `Download HTML`) are **clipped off the bottom of the screen**. The user cannot see or click the copy buttons without zoom-out hacks.
* **Codex Fix:**
  1. Enforce a standard 3-tier modal layout:
     ```tsx
     <div className="flex flex-col h-[90vh] max-h-[800px] overflow-hidden rounded-3xl bg-white shadow-2xl">
       {/* 1. Fixed Header */}
       <header className="shrink-0 px-6 py-4 border-b border-hairline flex items-center justify-between">...</header>
       
       {/* 2. Scrollable Body */}
       <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">...</div>
       
       {/* 3. Fixed Footer */}
       <footer className="shrink-0 px-6 py-4 border-t border-hairline bg-surface flex items-center justify-end gap-3">
         <Button variant="ghost">Cancel</Button>
         <Button variant="primary">Save Changes</Button>
       </footer>
     </div>
     ```

---

### 2.2 Unusable Mobile Tables (`EmployeesView.tsx`)
* **Affected File:** [`src/components/admin/EmployeesView.tsx`](src/components/admin/EmployeesView.tsx)
* **The Visual Bug:**
  - On viewports < 768px, the 7-column HTML `<table>` overflows horizontally.
  - The status pill (`Active`) and the 6 action icon buttons (`view`, `edit`, `share`, `mail`, `download`, `delete`) collide. Half the icons are pushed completely off-screen.
  - The category filter pills at the top (`Event Passes (0)`) get cut off at the right screen edge.
* **Codex Fix:**
  1. **Dual Responsive Layout:** Render a `<table>` on desktop (`hidden md:table`) and a **Card List** on mobile (`md:hidden`):
     ```tsx
     {/* Mobile Card List (<768px) */}
     <div className="md:hidden space-y-3">
       {filteredEmployees.map(emp => (
         <div key={emp.id} className="bg-white border border-hairline rounded-2xl p-4 space-y-3 shadow-2xs">
           <div className="flex items-center justify-between">
             <div className="flex items-center gap-3">
               <Avatar emp={emp} className="w-10 h-10 rounded-xl" />
               <div>
                 <h4 className="font-semibold text-ink text-sm">{emp.full_name}</h4>
                 <p className="text-xs text-slate">{emp.job_title || 'No title'}</p>
               </div>
             </div>
             <StatusBadge active={emp.is_active} />
           </div>
           
           <div className="flex items-center justify-between pt-2 border-t border-hairline text-xs">
             <span className="font-mono text-slate text-[11px]">{emp.employee_id}</span>
             <div className="flex items-center gap-1">
               <IconButton icon={ExternalLink} onClick={() => window.open(publicCardUrl(emp.slug))} />
               <IconButton icon={Edit2} onClick={() => onEditEmployee(emp)} />
               <IconButton icon={Share2} onClick={() => onShare(emp)} />
               <IconButton icon={Trash2} danger onClick={() => onDeleteEmployee(emp)} />
             </div>
           </div>
         </div>
       ))}
     </div>
     ```
  2. Add `overflow-x-auto no-scrollbar` to the filter pill container with `flex-nowrap` so users can swipe horizontally without truncation.

---

### 2.3 Blank Section on Landing Page (`App.tsx`)
* **Affected File:** [`src/App.tsx`](src/App.tsx#L512-L620)
* **The Visual Bug:**
  - Under the section `"Test drive deployed live passes"` with filter buttons (`All Models`, `Corporate`, `Event Passes`, `Showcase`, `Creators`), **nothing is displayed for anonymous visitors**.
  - `cardsToDisplay = employees;` is an empty array `[]` when `user` is null.
  - Visitors see an empty white abyss between the headline and the pricing section.
* **Codex Fix:**
  - Fall back to curated showcase fixture cards when `employees.length === 0`:
    ```tsx
    const cardsToDisplay = employees.length > 0 ? employees : DEMO_SHOWCASE_CARDS;
    ```
  - Define 4 high-fidelity demo cards (one Corporate Minimal, one Event VIP Pass, one Showcase Portfolio, one Creator Card) so visitors can immediately test drive them!

---

## 3. Visual Hierarchy & Aesthetic Enhancements (Medium Severity)

### 3.1 Unharmonious Pastel Tiles & Orphan Grid Item (`OverviewView.tsx`)
* **Affected File:** [`src/components/admin/OverviewView.tsx`](src/components/admin/OverviewView.tsx)
* **The Visual Issue:**
  - The stat counters use 5 different Easter-egg pastel backgrounds (pale yellow `#FEF9C3`, pale cyan `#CFFAFE`, pale pink `#FCE7F3`, pale gray `#F3F4F6`, and peach `#FFEDD5`). They feel mismatched and clash with the dark ink and brand green/blue.
  - The 5th tile (`QR SCANS`) hangs alone on row 2, creating an awkward lopsided grid.
* **Codex Fix:**
  - Use a clean, cohesive card design with subtle neutral borders and unified accent badges:
    ```tsx
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 4 core metrics on top row: Total Cards, Active Cards, Card Views, QR Scans */}
    </div>
    ```
  - Standardize backgrounds: Clean white (`bg-white border border-hairline hover:border-slate/40 transition-all rounded-2xl p-5 shadow-2xs`).

---

### 3.2 Emoji Badges Instead of Modern Icons
* **Affected Files:**
  - [`src/components/admin/EmployeesView.tsx`](src/components/admin/EmployeesView.tsx): `🗂️ Business Cards`, `🎟️ Event Passes`
  - [`src/components/admin/LeadsView.tsx`](src/components/admin/LeadsView.tsx): `🏢 Independent studio`
  - [`src/components/admin/creation/SignatureBannerEditorModal.tsx`](src/components/admin/creation/SignatureBannerEditorModal.tsx): `⚙️Settings`
* **The Visual Issue:**
  - Raw operating system emojis look misaligned, render differently on Windows vs Mac vs iOS, and look amateurish in an enterprise SaaS app.
* **Codex Fix:**
  - Replace all emojis with Lucide SVG icons:
    - `🗂️` -> `<CreditCard size={14} className="text-slate" />`
    - `🎟️` -> `<Ticket size={14} className="text-emerald-600" />`
    - `🏢` -> `<Building2 size={13} className="text-steel" />`
    - `⚙️` -> `<Settings size={13} className="inline text-slate" />`

---

### 3.3 Leads Card Formatting (`LeadsView.tsx`)
* **Affected File:** [`src/components/admin/LeadsView.tsx`](src/components/admin/LeadsView.tsx)
* **The Visual Issue:**
  - Lead notes are rendered inside an oversized, full-width artificial textarea-like box with an awkward blue speech bubble icon.
  - "Copy Info" button floats arbitrarily in the top right.
* **Codex Fix:**
  - Style each captured contact as a sleek CRM contact card:
    - Header: Prospect Name, Company pill, and captured timestamp.
    - Contact row: Email and Phone with 1-click copy icons.
    - Note block: Clean blockquote style (`border-l-2 border-brand-blue/30 pl-3 py-1 text-xs text-slate italic bg-surface/50 rounded-r-lg`).

---

### 3.4 Event Card Grammar & Button Contrast (`EventsView.tsx`)
* **Affected File:** [`src/components/events/EventsView.tsx`](src/components/events/EventsView.tsx)
* **The Visual Issue:**
  - Shows `"1 TICKET TIERS"` (pluralization error when count is 1).
  - "Gate Scanner" button uses a bright saturated indigo/lavender (`bg-[#EEF2FF] text-[#4F46E5]`), while "Intake Page" uses neutral white.
  - "MANAGE ATTENDEES & PASSES (0)" is an aggressive full-width all-caps black button.
* **Codex Fix:**
  - Fix pluralization: `{event.ticket_types.length} ${event.ticket_types.length === 1 ? 'Ticket Tier' : 'Ticket Tiers'}`.
  - Unify button hierarchy: Secondary outline buttons for links, primary button for attendee management.

---

### 3.5 Design Studio Avatar & Alignment (`DesignStudio.tsx`)
* **Affected File:** [`src/components/studio/DesignStudio.tsx`](src/components/studio/DesignStudio.tsx)
* **The Visual Issue:**
  - The circular `AM` avatar in the card mockup has slight vertical optical misalignment.
  - The "SAVE CONTACT" button is vivid `#2563EB` blue while "CONNECT" is plain white, giving unbalanced visual weight.
  - Bottom action pills (`Edit card`, `Email signature`, `Brand backgrounds`) have mismatched borders and heights.
* **Codex Fix:**
  - Center avatar initials with `flex items-center justify-center font-medium leading-none`.
  - Harmonize CTA buttons with modern pill styling (`h-11 font-semibold text-xs tracking-wide`).

---

## 4. Priority Implementation Checklist for Codex

| Priority | Task | File(s) | Expected Outcome |
|:--------:|------|---------|------------------|
| 🔴 **P0** | Fix Modal Footer Clipping | `BusinessCardEditorModal.tsx`, `WidgetEditorModal.tsx` | All inputs & CTAs visible without overlap; scroll container independent of footer |
| 🔴 **P0** | Mobile Table to Card List | `EmployeesView.tsx` | Clean stackable cards on mobile with zero horizontal overflow |
| 🔴 **P0** | Fix Landing Page Blank Showcase | `App.tsx` | Demo cards render for anonymous visitors so the interactive preview is never empty |
| 🟡 **P1** | Clean Up Emojis with Lucide Icons | `EmployeesView.tsx`, `LeadsView.tsx`, `SignatureBannerEditorModal.tsx` | Consistent, crisp enterprise SVG icons across all badges |
| 🟡 **P1** | Rebalance Overview Stats Grid | `OverviewView.tsx` | Unified 4-metric grid with clean borders; no orphaned tiles |
| 🟡 **P1** | Redesign Leads Contact Cards | `LeadsView.tsx` | Structured CRM card with clean blockquote note and quick copy actions |
| 🟢 **P2** | Event Card Polish | `EventsView.tsx` | Pluralization fix, harmonized button colors |
| 🟢 **P2** | Design Studio Phone Mockup Alignment | `DesignStudio.tsx` | Optically centered initials and balanced CTA action buttons |

---

## 5. Verification Steps for Codex
1. **Desktop View:** Open `http://localhost:5180/__ui-audit` at 1280px. Confirm modal editors open with visible footers and zero overlapping text.
2. **Mobile View:** Resize to 390px (iPhone 14) in Playwright or DevTools. Confirm `EmployeesView` renders a clean vertical card list without horizontal scrollbars.
3. **Public Landing:** Open `http://localhost:5180/` in an incognito/unauthenticated browser. Verify that the "Test drive deployed live passes" section renders cards immediately.
4. **Compile & Test:** Verify `npx tsc --noEmit` and `npm test` continue to pass with 0 errors.

---

## 6. Taste Skill Guidelines & Anti-Slop Design Directives

We have installed and integrated **Taste Skill** (`gpt-tasteskill` and `redesign-skill` by Leonxlnx) into the project's design standards. Codex must adhere strictly to these principles when implementing the fixes:

1. **Strictly Ban Raw OS Emojis in Code:**
   - Never use raw Unicode system emojis (`🗂️`, `🎟️`, `🏢`, `⚙️`) in badges, tables, or buttons. Use Lucide SVG icons with subtle tinting (`text-slate`, `text-emerald-600`, `text-steel`).
2. **Gapless Grids & Bento Restraint:**
   - In `OverviewView.tsx`, eliminate the 5-tile orphaned layout. Either use 4 core metrics on desktop or a balanced grid with `grid-auto-flow: dense`. No card should sit alone in an incomplete row.
3. **Single Accent & Cohesive Palette:**
   - Stop mixing rainbow pastel tiles (yellow, cyan, pink, peach). Use warm, editorial off-whites (`#F7F6F2`, `#EFECE6`), deep ink (`#111111`, `#181715`), hairline borders (`rgba(0,0,0,0.08)`), and a single primary brand color (`#355C48` or `#1E3A8A`).
4. **Button & Modal Contrast:**
   - Buttons must have clear hierarchy: High-contrast solid primary for main actions, subtle bordered ghost for secondary actions. Never float action buttons directly over input content.
5. **Mobile-First Data Presentation:**
   - Never force an unscrollable 7-column desktop table onto a 390px mobile screen. Transform rows into clean, card-based identity units on screens below 768px.

### Exact Prompt to Give Codex:
```markdown
Please implement the P0 and P1 design and layout fixes specified in `UI_AUDIT_REPORT.md`, strictly following the **Taste Skill** anti-slop guidelines:
1. Fix modal footer clipping in `BusinessCardEditorModal.tsx` and `WidgetEditorModal.tsx` by using a 3-tier structure (fixed header, scrollable body, fixed footer).
2. Transform the desktop table in `EmployeesView.tsx` into a responsive card list for screens < 768px, ensuring zero horizontal overflow or cut-off actions on mobile.
3. Fix the empty showcase on the landing page in `App.tsx` by providing curated demo fallback cards when `employees` is empty.
4. Replace all raw system emojis with clean Lucide SVG icons.
5. Rebalance the overview stats grid to eliminate orphaned tiles and clashing pastel backgrounds.
6. Verify with `npx tsc --noEmit` and `npm test`.
```

---

## 7. Status Update — October 5, 2026

Verified by `npx tsc --noEmit`, `npm run build` and `npm test` (48/48). No authenticated browser QA has been performed.

| Item | Status |
|---|---|
| Modal footers (3-tier layout) | Done |
| Mobile card list for Employees | Done |
| Landing page showcase fallback | Done (original landing page restored at `/`) |
| Lucide icons instead of emojis | Done |
| Overview stats / Leads CRM cards | Done |
| Event creation awaits persistence and shows errors | Done |
| Signup provisions workspace before activating session | Done |
| Unsaved-changes confirmation on editor close | Done (close button, Escape, backdrop only; not browser back or workspace switch) |
| Share, copy-link, QR and signature actions disabled for unpublished cards | Done |
| Initial bundle size | 529 kB to 451 kB; heavy routes lazy-loaded |
| Sign-in redirect no longer mutates history during render | Done |
| Authenticated routing/workspace-switch QA | Not done; requires a test account |
| Routed editor pages instead of dialogs | Not done; editors are URL-driven dialogs |
| Invitations, roles, SSO, audit log, billing, credential recovery | Not done; requires backend work |
