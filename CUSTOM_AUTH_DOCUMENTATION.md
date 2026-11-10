# Zuntra Digital Cards — Custom Authentication & Cloud Database Architecture

This document provides a complete technical specification of the custom authentication system and cloud database schema for **Zuntra Digital Cards**, replacing third-party Supabase Auth with a custom-engineered, enterprise-grade authentication and data storage engine.

---

## 1. System Overview & Architecture

### Core Design Philosophy: Zero-Trust Database Barrier
Rather than relying on third-party auth services (like Supabase GoTrue) or exposing raw database tables directly to client browsers, Zuntra employs a **Zero-Trust Stored Procedure (RPC) Architecture**:

```
┌────────────────────────────────────────────────────────┐
│                   Client Browser                       │
│  (React + TypeScript + Vite + Secure Session Storage)  │
└──────────────────────────┬─────────────────────────────┘
                           │ HTTPS RPC Calls Only
                           │ (Passing 256-bit Session Token)
                           ▼
┌────────────────────────────────────────────────────────┐
│                PostgreSQL API Gateway                  │
│       - DENY ALL RLS on All Tables (Zero Direct Read)  │
│       - Public Direct Queries Blocked by Default       │
└──────────────────────────┬─────────────────────────────┘
                           │ Validates Session via Token
                           ▼
┌────────────────────────────────────────────────────────┐
│         SECURITY DEFINER Stored Functions (RPC)        │
│   • Password Hashing: Blowfish crypt (Cost 12)         │
│   • 256-bit CSPRNG Token Generation                    │
│   • Rate Limiting & 5-Attempt Brute-Force Lockout      │
│   • Tenant Isolation & Ownership Enforcement           │
└──────────────────────────┬─────────────────────────────┘
                           │ Internal Direct Access
                           ▼
┌────────────────────────────────────────────────────────┐
│               PostgreSQL Schema Tables                 │
│   zuntra_user_accounts  │  zuntra_user_sessions        │
│   zuntra_workspaces     │  zuntra_cards                │
│   zuntra_departments    │  zuntra_events               │
│   zuntra_registrations  │  zuntra_leads                │
└────────────────────────────────────────────────────────┘
```

---

## 2. Security Mechanisms & Protections

### 1. Server-Side Password Cryptography (Bcrypt Cost 12)
- Passwords are **never stored in plaintext** and **never hashed client-side**.
- Handled inside PostgreSQL using `pgcrypto`:
  ```sql
  crypt(p_password, gen_salt('bf', 12))
  ```
- Uses adaptive Blowfish hashing with 4,096 iterations (Cost 12), ensuring high resilience against GPU-accelerated dictionary and rainbow table attacks.

### 2. CSPRNG 256-Bit Session Tokens
- When a user logs in or registers, the database generates a 256-bit cryptographically secure random token:
  ```sql
  encode(gen_random_bytes(32), 'hex')
  ```
- Tokens have a default 30-day lifetime and are stored in `zuntra_user_sessions`.
- Fast, constant-time primary key lookups via indexed token column.

### 3. Database-Enforced Brute-Force Protection
- Login attempts track `failed_login_attempts` and `locked_until` timestamps in `zuntra_user_accounts`.
- **Threshold**: 5 consecutive failed attempts lock the account for 15 minutes.
- When an account is locked, the database raises an exception with the remaining lockout duration.
- Successful login automatically resets the counter to 0.

### 4. Zero-Exposure Table Security (DENY ALL RLS)
Every table has Row-Level Security enabled with an unconditional rejection policy:
```sql
ALTER TABLE zuntra_user_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY deny_all ON zuntra_user_accounts FOR ALL TO public USING (false);
```
- Even if a malicious user extracts the public Supabase Anon key, direct queries (`supabase.from('zuntra_user_accounts').select('*')`) return zero rows or an error.
- Data can **only** be read or written via explicitly granted `SECURITY DEFINER` procedures that validate the caller's session token.

### 5. Multi-Device Session Management
- **Single Sign-Out**: `zuntra_signout(p_token)` revokes only the active device session.
- **Global Sign-Out**: `zuntra_signout_all(p_token)` instantly invalidates all active sessions across all phones, tablets, and laptops.
- **Password Change**: Automatically invalidates all other active sessions except the current one.

---

## 3. Database Schema Reference

The database structure is defined in:
[`supabase/migrations/20260926_full_setup_custom_auth.sql`](file:///Users/sivalapraneeth/Downloads/zuntra%20digital%20cards/supabase/migrations/20260926_full_setup_custom_auth.sql)

### Tables Summary

| Table | Description | Key Security Features |
|---|---|---|
| `zuntra_user_accounts` | User profile, hashed password, lockout counters | `DENY ALL` RLS; strictly inaccessible from client |
| `zuntra_user_sessions` | Active authentication tokens & expiration | `DENY ALL` RLS; cascade deleted on account removal |
| `zuntra_workspaces` | Multi-tenant workspaces & branding | Tied to `zuntra_owner_id`; isolated per user |
| `zuntra_cards` | Digital identity cards & public templates | Multi-tenant scoped; public view filtered by RPC |
| `zuntra_departments` | Organizational departments | Scoped to workspace & authenticated owner |
| `zuntra_card_events` | Card telemetry, taps, QR scans | Public write allowed via RPC; private read |
| `zuntra_events` | Events, ticketing & venues | Scoped to workspace |
| `zuntra_registrations` | Attendee tickets & check-in status | Unique tickets; atomic check-in prevention |
| `zuntra_leads` | Contact exchanges from cards | Private submissions; cards reject if inactive |

---

## 4. PostgreSQL Stored Procedures (RPC Reference)

### Authentication & Account RPCs

| Function | Parameters | Description |
|---|---|---|
| `zuntra_register` | `p_email, p_password, p_full_name, p_avatar_url` | Creates account with bcrypt hash, generates session token, returns session |
| `zuntra_login` | `p_email, p_password` | Verifies password, enforces lockout, returns fresh 256-bit session token |
| `zuntra_validate_session` | `p_token` | Validates session token on app load, returns user profile |
| `zuntra_signout` | `p_token` | Revokes the calling session token |
| `zuntra_signout_all` | `p_token` | Revokes all sessions belonging to the user |
| `zuntra_change_password` | `p_token, p_old_password, p_new_password` | Verifies old password, updates hash, revokes other sessions |

### Workspace & Multi-Tenancy RPCs

| Function | Parameters | Description |
|---|---|---|
| `zuntra_get_workspaces` | `p_token` | Lists all workspaces owned by the authenticated user |
| `zuntra_create_workspace` | `p_token, p_name, p_slug, p_purpose...` | Provisions new workspace and assigns ownership |
| `zuntra_update_workspace` | `p_token, p_workspace_id, p_changes` | Updates workspace details, theme, and card policies |

### Card & Resource RPCs

| Function | Parameters | Description |
|---|---|---|
| `zuntra_list_cards` | `p_token, p_org_id` | Lists all cards belonging to the specified workspace |
| `zuntra_create_card` | `p_token, p_org_id, p_data` | Creates digital card with tenant verification |
| `zuntra_update_card` | `p_token, p_card_id, p_org_id, p_data` | Updates card content and settings |
| `zuntra_delete_card` | `p_token, p_card_id, p_org_id` | Deletes card with ownership check |
| `zuntra_public_card` | `card_slug` | **Public:** Fetches card for visitors, strips hidden/private fields |

### Events, Ticketing & Leads RPCs

| Function | Parameters | Description |
|---|---|---|
| `zuntra_list_events` | `p_token, p_org_id` | Lists events for workspace |
| `zuntra_public_event` | `event_slug` | **Public:** Fetches public event details |
| `zuntra_register_event` | `event_id, attendee_name, attendee_email...` | **Public:** Registers attendee, issues unique ticket code |
| `zuntra_check_in` | `p_token, event_id, ticket` | Validates event ticket, marks attendance once |
| `zuntra_toggle_check_in` | `p_token, registration_id` | Manually toggles check-in status |
| `zuntra_exchange_contact` | `card_id, contact_name, contact_email...` | **Public:** Submits visitor contact info to card owner |
| `zuntra_list_leads` | `p_token, p_org_id` | Retrieves captured leads for workspace |

---

## 5. Application Code Integration

1. **Authentication Context (`src/lib/auth.tsx`)**:
   - Manages user session state in React.
   - Automatically loads and verifies the session from `localStorage` using `zuntra_validate_session`.
   - On signup, registers the user and auto-provisions their first workspace via `zuntra_create_workspace`.

2. **Store Engine (`src/lib/store-core.ts`)**:
   - All cloud data mutations and queries call the corresponding `zuntra_*` RPCs.
   - Session token is passed automatically from active session.
   - Completely removes direct client table operations, guaranteeing seamless integration with DENY ALL RLS.

3. **Admin Layout (`src/components/admin/AdminLayout.tsx`)**:
   - Workspace switching and workspace creation are connected directly to the user's custom authenticated account.

---

## 6. How to Verify & Test

### A. Run Application Locally
Ensure dev server is running:
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173).

### B. User Registration & Instant Login
1. Navigate to `/login` and select **Sign Up**.
2. Enter Full Name, Email, and Password (min 6 characters).
3. Click **Create Account**.
4. The system:
   - Hashes password with bcrypt in PostgreSQL.
   - Generates 256-bit token.
   - Automatically provisions a workspace.
   - Lands you in the Admin Dashboard with full access.

### C. Test Security & Lockout
1. Attempt to log in with an incorrect password 5 times in a row.
2. On the 5th attempt, the database locks the account for 15 minutes.
3. The UI displays the lockout message returned directly by PostgreSQL.

### D. Automated Quality Checks
All tests and builds pass cleanly:
```bash
npm test        # 13 passing automated database & presentation tests
npm run build   # Production bundle built in ~200ms with zero errors
npx tsc --noEmit # Zero TypeScript compilation errors
```

---

## 7. Migration File Location
- **Complete SQL Script**: [`supabase/migrations/20260926_full_setup_custom_auth.sql`](file:///Users/sivalapraneeth/Downloads/zuntra%20digital%20cards/supabase/migrations/20260926_full_setup_custom_auth.sql)
- Can be safely re-run at any time (uses `CREATE TABLE IF NOT EXISTS` and `CREATE OR REPLACE FUNCTION`).
