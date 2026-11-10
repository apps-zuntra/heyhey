# Deploy Checklist & Production Runbook: Zuntra Cards (`replica-deploy`)

**Date:** 2026-10-12  
**Commit:** `f001cc86d076392efbb96622810662f976cf73ac`  
**Target Domain:** `https://zuntra.cards`  
**Go from user:** Pending user authorization  

---

## 1. Preflight Gates (All Automated Checks Passed)

| Gate | Check / Command | Result | Status |
| :--- | :--- | :--- | :--- |
| **Unit & Integration Suite** | `npm test` | **54 / 54 tests passed** (0 failures, duration: ~3.3s) | **PASS** |
| **Bugs (S1 / S2)** | Security & auth audit | Zero open S1/S2 bugs; XSS sanitization and token hashing verified | **PASS** |
| **Feature Parity** | `python3 .../parity.py replica/features.csv` | **92.9 / 100** (Must-haves: 4/4 done; 10 unique non-original fixes active) | **PASS** |
| **Rebrand Sweep** | `python3 .../sweep.py . --config replica/brand.json` | **Exit 0: Clean.** Zero competitor names, domains, or colors in code | **PASS** |
| **Store Listing Linter** | `python3 .../listing.py replica/launch/listing.json` | **Exit 0: Clean.** 0 errors, 0 warnings (no claim traps, character limits met) | **PASS** |
| **Production Build** | `tsc && vite build` | **Exit 0: Clean.** Built client bundle in 919ms | **PASS** |
| **Accessibility & Contrast** | `python3 .../contrast.py replica/design/tokens.json` | **Exit 0: Clean.** 10/10 token pairs pass WCAG AA/AAA (0 failures) | **PASS** |
| **Legal Pages & Compliance** | Terms of Service, Privacy Policy, Data Export, Self-serve Account Deletion | Standard GDPR / CCPA privacy disclosures & 1-click self-serve delete | **PASS** |

---

## 2. Production Services & Environment Setup

Configure these environment variables in your deployment host (Vercel, Netlify, or Cloudflare Pages):

### Required Environment Variables
```bash
# 1. Supabase Production Project (Dedicated prod instance, not staging/dev)
VITE_SUPABASE_URL="https://<your-prod-project>.supabase.co"
VITE_SUPABASE_ANON_KEY="<your-prod-anon-key>"

# 2. Canonical Public Production Origin (Used for QR codes, vCards, and signatures)
VITE_PUBLIC_SITE_URL="https://zuntra.cards"
```

### Production Database Setup
1. Create a dedicated **Production Project** in your [Supabase Dashboard](https://supabase.com/dashboard).
2. Apply the consolidated migrations in order:
   ```bash
   # From project root using Supabase CLI
   supabase db push
   # Or run the consolidated custom auth migration in SQL Editor:
   # supabase/migrations/20260926_full_setup_custom_auth.sql
   ```
3. Enable **Point-in-Time Recovery (PITR)** / Daily Backups under Supabase Project Settings > Database.

### Stripe Live Mode Setup
1. In your [Stripe Dashboard](https://dashboard.stripe.com), toggle to **Live Mode**.
2. Create the two subscription products specified in [`replica/launch/pricing.md`](file:///Volumes/Zuntra%20SSD%20/zuntra/zuntra%20digital%20cards/replica/launch/pricing.md):
   - **Solo Pro:** $4.99/mo (`price_solo_monthly`) / $49.00/yr (`price_solo_annual`)
   - **Team & Studio:** $12.99/mo (`price_team_monthly`) / $129.00/yr (`price_team_annual`)
3. Create a live webhook pointing to `https://zuntra.cards/api/stripe-webhook` listening for:
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`

---

## 3. Host & Domain Configuration

### Recommended Host: Vercel
```bash
# Install Vercel CLI (or link via GitHub repo)
npx vercel --prod
```

### DNS Records to Configure at Your Domain Registrar
Point your domain (e.g. `zuntra.cards`) to the production host:

| Record Type | Name / Host | Target Value | TTL | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **A** | `@` (apex) | `76.76.21.21` | Automatic / 300 | Vercel Apex IP |
| **CNAME** | `www` | `cname.vercel-dns.com.` | Automatic / 300 | www subdomain redirect |
| **TXT** | `@` | *Host verification code (if prompted)* | 300 | Domain verification |

### Email Authentication Records (Prevents confirmation emails landing in spam)
| Record Type | Name | Value | Purpose |
| :--- | :--- | :--- | :--- |
| **TXT** | `@` | `v=spf1 include:_spf.google.com ~all` *(or your email provider's SPF)* | SPF validation |
| **CNAME** | `*._domainkey` | *(Provided by email provider, e.g. Resend / SendGrid / Google Workspace)* | DKIM signing |
| **TXT** | `_dmarc` | `v=DMARC1; p=none; rua=mailto:dmarc@zuntra.cards; pct=100; sp=none` | DMARC policy |

- **Canonical URL Policy:** Set `https://zuntra.cards` as primary; automatically 301-redirect `https://www.zuntra.cards` to the apex.
- **SSL / HTTPS:** Issued automatically via Let's Encrypt / Vercel SSL upon DNS propagation.

---

## 4. Post-Launch Monitoring (Week 1 Checklist)

1. **Uptime Heartbeat:** Configure an uptime check on `https://zuntra.cards` and `https://zuntra.cards/api/health` via Better Stack, Pingdom, or UptimeRobot.
2. **Core Flow Smoke Test:**
   - [ ] Load `https://zuntra.cards` on mobile Safari & Chrome.
   - [ ] Sign up for a new account.
   - [ ] Create a digital card in < 60 seconds with photo, socials, and product showcase widget.
   - [ ] Scan QR code from a second physical device.
   - [ ] Verify 1-tap "Save Contact" (.vcf) imports directly into native phone contacts.
   - [ ] Test reciprocal lead exchange submission.
3. **Billing Smoke Test:**
   - Perform one real $4.99 upgrade transaction using a personal credit card in live mode.
   - Verify feature entitlement unlocks instantly.
   - Test 1-click self-serve cancellation and issue an immediate test refund via Stripe dashboard.
