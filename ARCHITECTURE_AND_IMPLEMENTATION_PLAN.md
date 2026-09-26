# Zuntra Digital Cards — Enterprise Architecture & Implementation Plan

> **Document Status:** Architectural Specification & Implementation Roadmap  
> **Target System:** Zuntra Digital Cards & Enterprise Identity Platform  
> **Authors:** Engineering Team & Architecture Review Board  
> **Last Updated:** September 2026

---

## Table of Contents
1. [Executive Summary: Why "Workspace" is Replaced](#1-executive-summary-why-workspace-is-replaced)
2. [The 5 Real-World Use Cases](#2-the-5-real-world-use-cases)
3. [The Unified Architecture & Data Model](#3-the-unified-architecture--data-model)
4. [Dual-Mode Experience: Individual vs. Company](#4-dual-mode-experience-individual-vs-company)
5. [Role-Based Access Control (RBAC)](#5-role-based-access-control-rbac)
6. [UI & UX Specification](#6-ui--ux-specification)
7. [Step-by-Step Implementation Roadmap](#7-step-by-step-implementation-roadmap)
8. [Testing & Verification Protocol](#8-testing--verification-protocol)

---

## 1. Executive Summary: Why "Workspace" is Replaced

Traditional SaaS products borrowed the term **"Workspace"** from team messaging tools like Slack or project wikis like Notion. In those tools, a user frequently switches between multiple disconnected work environments.

However, in **Digital Business Cards & Professional Identity** (exemplified by industry leaders like Popl Teams, Blinq for Business, and HiHello):
- A digital business card represents a person's identity at an **Organization / Company**.
- Nobody hands out a business card saying *"I am the VP of Sales at Neet's Workspace"*; they say *"I am the VP of Sales at Acme Global"*.
- Forcing a prominent `Workspace [ Neet's Workspace ▾ ]` dropdown at the top of the sidebar adds cognitive friction, confuses single-company owners, and makes the **Departments** feature feel disconnected.

### The Architectural Shift
We replace the concept of "Workspaces" with a **Company-First & Individual-Adaptive Model**:
1. **Remove the Workspace Dropdown** from the primary navigation.
2. In its place, display the **Company Identity** (Logo + Name) for teams, or the **Personal Identity** (Avatar + Name) for solo professionals.
3. For multi-company owners, account switching is cleanly handled inside the **User Profile Menu** (like Google or Stripe), keeping the operational sidebar pristine.
4. **Departments** become the first-class organizational pillar directly under the Company.

---

## 2. The 5 Real-World Use Cases

The architecture is engineered to satisfy all five market use cases without code forks or fragmented apps:

```
┌────────────────────────────────────────────────────────────────────────┐
│                      THE 5 TARGET USE CASES                            │
├────────────────────────────────────────────────────────────────────────┤
│  1. Solo Professional / Freelancer  ──► Clean 1-person personal card   │
│  2. Growing Team / SMB (5-50 staff) ──► Company, Departments, CRM      │
│  3. Mid-Market / Enterprise (50-500)──► Governance, Brand locks, RBAC  │
│  4. Serial Founder / Multi-Brand    ──► Clean Profile Switcher         │
│  5. Event & Summit Hosts            ──► Event Passes & QR Check-in     │
└────────────────────────────────────────────────────────────────────────┘
```

### Use Case 1: Solo Freelancer / Independent Professional
- **Persona:** Independent designer, consultant, doctor, real estate broker, photographer, or creator.
- **Requirements:** 
  - 1 or 2 personalized cards (e.g. "Direct Client Card", "Conference Card").
  - QR Code, Apple Wallet pass, and email signature.
  - Personal contact exchange & lead capture.
- **Pain Point to Avoid:** Must **never** see "Departments (0)", "Employee Directory", or "Enterprise Governance".

### Use Case 2: Growing Team / SMB (5–50 Staff)
- **Persona:** Fast-growing tech startup, boutique marketing agency, local corporate office.
- **Requirements:**
  - Company head sets the master brand (Logo, brand color, website, corporate address).
  - Admin defines **Departments** (*Leadership, Engineering, Sales, Marketing, Operations*).
  - Issues business cards for 20 team members with standardized layouts.
  - Centralized **Company Leads CRM**: all contacts captured by all sales reps flow into one dashboard.
- **Pain Point to Avoid:** Must **never** have to switch or configure "workspaces" before creating departments.

### Use Case 3: Mid-Market / Enterprise (50–500+ Staff)
- **Persona:** Large organization with multiple business units and departmental directors.
- **Requirements:**
  - Department-scoped managers who can issue cards for their team.
  - **Brand Lock / Governance:** Employees cannot alter corporate logos, legal disclaimers, or official colors, but can edit their direct phone number and headshot.
  - Bulk provisioning and department filtering.

### Use Case 4: Serial Entrepreneur / Multi-Brand Owner
- **Persona:** A founder running two different ventures (e.g. *Venture Studio A* and *Product Agency B*).
- **Requirements:**
  - Can switch between Company A and Company B under one master login.
  - **Clean UX:** The switcher lives in the **Top-Right Profile Menu** (like Google Account Switcher), NOT in an intrusive sidebar dropdown.

### Use Case 5: Event & Conference Organizers
- **Persona:** Organizing a tech summit, product launch, or private VIP networking dinner.
- **Requirements:**
  - Public registration landing page with ticket types (*General, VIP, Speaker*).
  - Automatic cryptographic ticket code generation with QR codes.
  - Staff check-in tool at the door with idempotent validation and QR scanning.

---

## 3. The Unified Architecture & Data Model

### Entity-Relationship Diagram

```mermaid
erDiagram
    ZUNTRA_USER_ACCOUNTS ||--o{ ZUNTRA_USER_SESSIONS : "authenticates via"
    ZUNTRA_USER_ACCOUNTS ||--o{ ZUNTRA_ORGANIZATIONS : "owns / administers"
    
    ZUNTRA_ORGANIZATIONS ||--o{ ZUNTRA_DEPARTMENTS : "categorizes into"
    ZUNTRA_ORGANIZATIONS ||--o{ ZUNTRA_CARDS : "issues"
    ZUNTRA_ORGANIZATIONS ||--o{ ZUNTRA_EVENTS : "hosts"
    
    ZUNTRA_DEPARTMENTS ||--o{ ZUNTRA_CARDS : "groups"
    
    ZUNTRA_CARDS ||--o{ ZUNTRA_LEADS : "captures"
    ZUNTRA_CARDS ||--o{ ZUNTRA_CARD_EVENTS : "tracks analytics"
    
    ZUNTRA_EVENTS ||--o{ ZUNTRA_REGISTRATIONS : "registers attendees"
```

### Table Specifications

#### 1. `zuntra_user_accounts` (Global User Identity)
```sql
CREATE TABLE zuntra_user_accounts (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email         TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name     TEXT NOT NULL,
    avatar_url    TEXT,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### 2. `zuntra_workspaces` (Operating as Company / Organization)
```sql
CREATE TABLE zuntra_workspaces (
    id               TEXT PRIMARY KEY,
    zuntra_owner_id  UUID NOT NULL REFERENCES zuntra_user_accounts(id) ON DELETE CASCADE,
    name             TEXT NOT NULL,               -- Company Name (e.g. "Acme Corp") or User Name for Solo
    slug             TEXT UNIQUE NOT NULL,        -- Company Slug
    brand_color      TEXT NOT NULL DEFAULT '#0052FF',
    logo_url         TEXT NOT NULL DEFAULT '',
    account_mode     TEXT NOT NULL DEFAULT 'company', -- 'company' | 'individual'
    settings         JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### 3. `zuntra_departments` (Department Entity)
```sql
CREATE TABLE zuntra_departments (
    id         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    org_id     TEXT NOT NULL REFERENCES zuntra_workspaces(id) ON DELETE CASCADE,
    name       TEXT NOT NULL,                     -- e.g. "Engineering", "Sales & BD"
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_departments_org ON zuntra_departments(org_id);
```

#### 4. `zuntra_cards` (Digital Cards & Employee Passes)
```sql
CREATE TABLE zuntra_cards (
    id            TEXT PRIMARY KEY,
    org_id        TEXT NOT NULL REFERENCES zuntra_workspaces(id) ON DELETE CASCADE,
    department_id TEXT REFERENCES zuntra_departments(id) ON DELETE SET NULL,
    slug          TEXT UNIQUE NOT NULL,           -- Public URL: /c/{slug}
    template_id   TEXT NOT NULL DEFAULT 'business',
    card_type     TEXT NOT NULL DEFAULT 'business_card', -- 'business_card' | 'event_pass'
    is_active     BOOLEAN NOT NULL DEFAULT true,
    name          TEXT NOT NULL,
    title         TEXT NOT NULL DEFAULT '',
    department    TEXT NOT NULL DEFAULT '',       -- Cached department display name
    bio           TEXT NOT NULL DEFAULT '',
    avatar_url    TEXT NOT NULL DEFAULT '',
    cover_url     TEXT NOT NULL DEFAULT '',
    theme         TEXT NOT NULL DEFAULT 'ivory',
    channels      JSONB NOT NULL DEFAULT '[]'::jsonb,
    meta          JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### 5. `zuntra_leads` (Aggregated Leads CRM)
```sql
CREATE TABLE zuntra_leads (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    card_id         TEXT NOT NULL REFERENCES zuntra_cards(id) ON DELETE CASCADE,
    contact_name    TEXT NOT NULL,
    contact_email   TEXT NOT NULL,
    contact_phone   TEXT NOT NULL DEFAULT '',
    contact_company TEXT NOT NULL DEFAULT '',
    contact_note    TEXT NOT NULL DEFAULT '',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

---

## 4. Dual-Mode Experience: Individual vs. Company

The application dynamically renders the optimal navigation based on `account_mode`:

```mermaid
flowchart TD
    UserLogin["User Logs In"] --> DetectMode{"account_mode?"}
    
    DetectMode -->|"individual"| RenderSolo["Solo Mode Dashboard"]
    DetectMode -->|"company"| RenderCompany["Company Mode Dashboard"]
    
    subgraph RenderSolo["👤 Individual Mode Navigation"]
        S1["📇 My Digital Card"]
        S2["👥 My Contacts & Leads"]
        S3["✍️ Signature & QR Assets"]
        S4["🎨 Theme & Styling"]
        S5["📈 Personal Analytics"]
        S6["⚙️ Account Settings"]
        S7["[ 🏢 Enable Company Mode ]"]
    end
    
    subgraph RenderCompany["🏢 Company Mode Navigation"]
        C1["📊 Company Overview"]
        C2["📇 Team Cards Directory"]
        C3["👥 Company Leads CRM"]
        C4["🏢 Departments (Core)"]
        C5["🎟️ Events Hub"]
        C6["✍️ Signature & Brand Assets"]
        C7["🎨 Brand Themes"]
        C8["📈 Enterprise Analytics"]
        C9["⚙️ Company Settings"]
    end
```

### Transition Between Modes
- Any Solo user can click **"Enable Company Mode"** at any time.
- They are prompted for their **Company Name** (e.g. *"Nexus Interactive"*).
- Their existing cards and leads are preserved seamlessly, and the **Departments** and **Team Directory** tools unlock immediately.

---

## 5. Role-Based Access Control (RBAC)

| Permission / Action | Super Admin (Company Head) | Department Manager | Employee / Junior | Solo Individual | External Client |
|---|:---:|:---:|:---:|:---:|:---:|
| **Set Company Name & Master Logo** | ✅ | ❌ | ❌ | ✅ (Own Brand) | ❌ |
| **Create / Delete Departments** | ✅ | ❌ | ❌ | ❌ (N/A) | ❌ |
| **Issue New Cards** | ✅ | ✅ (Own Dept) | ❌ | ✅ (Own Card) | ❌ |
| **View All Company Leads** | ✅ | ❌ (Own Dept) | ❌ (Own Leads) | ✅ (Own Leads) | ❌ |
| **Edit Personal Phone / Bio** | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Download QR / Email Signature** | ✅ | ✅ | ✅ | ✅ | ❌ |
| **Exchange Contact / Save VCF** | — | — | — | — | ✅ |

---

## 6. UI & UX Specification

### 6.1 Sidebar Transformation (Desktop & Mobile)

#### Old Cluttered Layout (Eliminated):
```text
┌──────────────────────────────────────────────┐
│ [Z] Zuntra                                   │
│ Workspace:                                   │
│ [ Neet's Workspace                     ▾ ]   │  <-- Confusing switcher
│                                              │
│ 📊 Overview                                  │
│ 📇 My Cards & Team                           │
│ 👥 Contacts & Leads                          │
│ 🏢 Departments                               │
│ ⚙️ Workspace Branding                        │  <-- Awkward naming
└──────────────────────────────────────────────┘
```

#### New Clean Layout (Company Mode):
```text
┌──────────────────────────────────────────────┐
│ [Z] Zuntra                                   │
│                                              │
│ 🏢 Acme Global, Inc.                         │  <-- Clean company badge
│    Enterprise Plan • 24 Active Cards         │
│                                              │
│ 📊 Overview                                  │
│ 📇 Team Cards (24)                           │
│ 👥 Contacts & Leads (142)                    │
│ 🏢 Departments (5)                           │  <-- Direct access
│ 🎟️ Events Hub (2)                            │
│ ✍️ Signature & Brand Assets                  │
│ 🎨 Card Themes                               │
│ 📈 Analytics & Insights                      │
│ ⚙️ Company Settings                          │  <-- Company branding & logo
└──────────────────────────────────────────────┘
```

### 6.2 The Departments View Experience
1. **Creation Form:** Clean input box: `[ e.g. Engineering, Sales & BD, Operations ]` + `[ + ADD DEPARTMENT ]` button.
2. **Real Counts:** The table shows the exact number of active cards currently belonging to each department.
3. **Filter in Team Cards:** A quick filter bar in **Team Cards** lets the admin view *"All"* or filter by *"Sales"*, *"Engineering"*, etc.
4. **Card Editor Integration:** In the **Business Card Editor Modal**, the `Department` input is a dropdown populated with the company's real departments.

---

## 7. Step-by-Step Implementation Roadmap

```mermaid
gantt
    title Implementation Execution Phases
    dateFormat  YYYY-MM-DD
    section Phase 1: Navigation & Clean Identity
    Remove Workspace Dropdown        :p1_1, 2026-09-26, 1d
    Add Clean Company Badge Header   :p1_2, after p1_1, 1d
    Rename Branding to Company Settings :p1_3, after p1_2, 1d
    section Phase 2: Departments & Card Binding
    Connect Department Dropdown in Editor :p2_1, after p1_3, 1d
    Department Card Count Aggregation     :p2_2, after p2_1, 1d
    Filter Team Cards by Department       :p2_3, after p2_2, 1d
    section Phase 3: Solo vs Company Mode
    Add Mode Selector in Settings         :p3_1, after p2_3, 1d
    Adaptive Sidebar Navigation           :p3_2, after p3_1, 1d
    section Phase 4: Verification & Audit
    End-to-End Automated Tests            :p4_1, after p3_2, 1d
    Git Push & Documentation Finalization :p4_2, after p4_1, 1d
```

### Detailed Execution Steps

#### Phase 1: Navigation & Clean Identity
* **Target File:** `src/components/admin/AdminLayout.tsx`
* **Action:**
  1. Remove the `<label className="block text-xs text-slate mb-4">Workspace <select>...</select></label>` element.
  2. Replace with a modern company badge showing Company Name and active card tally.
  3. Change the navigation item label from `'Workspace Branding'` to `'Company Settings'`.

#### Phase 2: Departments & Card Binding
* **Target Files:** 
  - `src/components/admin/DepartmentsView.tsx`
  - `src/components/admin/creation/BusinessCardEditorModal.tsx`
  - `src/components/admin/creation/EventPassEditorModal.tsx`
  - `src/components/admin/EmployeesView.tsx`
* **Action:**
  1. Ensure the department creation form persists seamlessly and auto-refreshes state.
  2. Ensure the department dropdown in the card creation modal selects from real departments and binds `department_id` to the card.
  3. Ensure the filter bar in the cards view allows filtering by department.

#### Phase 3: Solo vs Company Mode Toggle
* **Target Files:**
  - `src/components/admin/AdminLayout.tsx`
  - `src/components/admin/CompanySettingsView.tsx`
* **Action:**
  1. Provide a clean radio toggle in settings: `Personal / Solo` vs `Company / Team`.
  2. In Personal mode, streamline the sidebar to individual assets (*My Card, Leads, QR, Themes, Analytics*).
  3. In Company mode, show the full enterprise hierarchy.

---

## 8. Testing & Verification Protocol

Before shipping each phase:
1. **Automated Unit & Integration Tests:** Run `npm test` to ensure all 13 test suites pass.
2. **TypeScript Compilation:** Run `npx tsc --noEmit` with 0 warnings or errors.
3. **Database Integrity:** Test against live Supabase RPC functions (`zuntra_create_department`, `zuntra_list_departments`, `zuntra_create_card`).
4. **User Flow Validation:**
   - Create a department (`Sales`).
   - Create a business card assigned to `Sales`.
   - Verify that the department card count increments to `1`.
   - Delete a department and verify graceful unlinking.

---

*This document serves as the permanent architectural reference for Zuntra Digital Cards.*
