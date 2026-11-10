# Rebranded Landing Page Sitemap: Zuntra Cards (`replica-brand`)

**Target Origin:** `https://zuntra.cards`  
**Base Target Analyzed:** Blinq Public Web Architecture (`blinq.me`)  
**Brand Applied:** Zuntra Cards (Recipient-First Digital Business Cards)  
**Governing Standard:** `replica-brand` Clean-Room Transformation & Tone Guidelines  

---

## 1. Executive Summary & Clean-Room Translation

Blinq structures its marketing website to push users toward its native mobile application, subscription traps, and proprietary AI surveillance. Under `replica-brand`, Zuntra Cards re-architects every node of that sitemap to emphasize **frictionless 1-tap contact saving**, **transparent pricing**, and **strict privacy**.

| Blinq Sitemap Element | Zuntra Cards Rebranded Equivalent | Strategic Differentiator |
| :--- | :--- | :--- |
| **Homepage Hero (`blinq.me/`)** | **`https://zuntra.cards/`** | Leads with instant 1-tap address book save instead of app download prompts. |
| **"AI Notetaker & Summaries"** | **Zero-Surveillance Privacy (`#features`)** | Explicitly promises zero recording/transcription of confidential meetings; local device notes only. |
| **"Blinq for Business / Teams"** | **Multi-Tenant Workspaces (`#features`, `#matrix`)** | Self-serve workspace switching with no forced seat minimums or salesperson calls. |
| **"Pricing ($9.99/mo hidden annual)"** | **Transparent Pricing (`#pricing`)** | Clear $0 Free Forever, $4.99/mo Solo Pro, $12.99/mo Team tier with 1-click cancellation. |
| **"Download App / App Store Gate"** | **Universal Browser & NFC (`#archetypes`)** | Operates 100% in mobile browser; no app installation required for sender or recipient. |

---

## 2. Information Architecture (IA) & Section Hierarchy

### Route: `/` (Main SaaS Marketing Page)

```text
├── Global Top Bar
│   ├── Badge: "RECIPIENT-FIRST"
│   ├── Value Hook: "Instant 1-tap contact saves. Zero app downloads for the people you meet."
│   └── Jump Anchor: #problem ("Why recipients love it")
│
├── Sticky Header Navigation
│   ├── Brand Lockup: Zuntra Cards OS
│   ├── Navigation Links:
│   │   ├── #problem ("Why Zuntra")
│   │   ├── #archetypes ("Products")
│   │   ├── #features ("Features")
│   │   ├── #pricing ("Pricing")
│   │   └── #faq ("FAQ")
│   └── Auth Triggers:
│       ├── /login ("Log In")
│       └── /signup ("Get Started")
│
├── Section 1: Hero (`.hero`)
│   ├── Badge: "Recipient-First Networking"
│   ├── H1: "Digital business cards your contacts can actually save."
│   ├── Subtitle: "1-tap phone book save. No apps to install, no accounts to create, no friction."
│   ├── Primary CTA: "Create Free Card — 60s Setup" (/signup)
│   ├── Secondary CTA: "Explore the cards" (#matrix)
│   ├── Trust Micro-copy: "Free forever for 2 cards • No credit card required • Instant QR code & NFC"
│   ├── Interactive Artifact: ConnectionBoard illustration
│   └── Social Proof: Powering forward-thinking organizations & conferences
│
├── Section 2: The Problem (`#problem`)
│   ├── Eyebrow: "The Recipient Frustration"
│   ├── H2: "Why traditional digital business cards fail when you meet someone."
│   ├── 3 Pain Points Fixed:
│   │   ├── 1. The Recipient App Trap → Fixed: Instant 1-tap native vCard save. Zero apps.
│   │   ├── 2. Deceptive Pricing Traps → Fixed: Free tier forever, $4.99/mo, 1-click self-serve cancel.
│   │   └── 3. Accidental Contact Deletions → Fixed: 30-day Trash Bin recovery for every contact.
│   └── 3-Step Flow Walkthrough:
│       ├── Step 1: Build in 60s
│       ├── Step 2: Share Instantly
│       └── Step 3: 1-Tap Address Book Save
│
├── Section 3: Product Identity Matrix (`#matrix`)
│   ├── Eyebrow: "Made for your world"
│   ├── H2: "Tailored identities for every use case."
│   └── 4 Core Archetypes:
│       ├── 1. Corporate Team Cards (/design-studio?template=minimal)
│       ├── 2. VIP Summit Passes (/design-studio?template=event_pass)
│       ├── 3. Luxury Real Estate & Showcases (/design-studio?template=showcase)
│       └── 4. Creator & Portfolios (/design-studio?template=creator)
│
├── Section 4: Features Architecture (`#features`)
│   ├── Eyebrow: "Platform Architecture"
│   ├── H2: "Built for friction-free networking."
│   └── 4 Core Pillars:
│       ├── Pillar 1: Instant 1-Tap vCard (native download above the fold)
│       ├── Pillar 2: Unlimited Cards (no per-seat paywalls or card quotas)
│       ├── Pillar 3: 30-Day Trash Bin (full lead accidental-deletion recovery)
│       └── Pillar 4: Zero Surveillance (strict privacy, zero AI listeners, CSV export)
│
├── Section 5: Live Interactive Previews (`#archetypes`)
│   ├── Interactive Filter Tabs: All Models | Corporate | Event Passes | Showcase | Creators
│   └── Live Dynamic Cards:
│       ├── Alex Morgan (Corporate Design Director)
│       ├── Dr. Elena Rostova (Summit Speaker Pass)
│       ├── The Glass Pavilion (Luxury Estate Listing)
│       └── Kaelen Vance (Creative Technologist Portfolio)
│
├── Section 6: Transparent Pricing (`#pricing`)
│   ├── Eyebrow: "Transparent Pricing"
│   ├── H2: "Simple, honest pricing. No traps."
│   ├── Subtitle: "1-click self-serve cancellation anytime. 72-hour renewal notice emails."
│   └── 3 Tier Cards:
│       ├── Free Forever ($0/mo): 2 cards, dynamic QR, 1-tap vCard, reciprocal exchange form
│       ├── Solo Pro ($4.99/mo or $49/yr): Unlimited cards, custom slug, showcase, 30d trash bin
│       └── Team & Studio ($12.99/mo or $129/yr): 10 member cards, centralized branding, team CRM
│
├── Section 7: Knowledge Base (`#faq`)
│   ├── Eyebrow: "Knowledge Base"
│   ├── H2: "Frequently Asked Questions"
│   └── 5 High-Intent Accordions:
│       ├── Q1: Does the recipient need an app? (No, operates natively via browser & vCard)
│       ├── Q2: Can I have multiple cards for different ventures? (Yes, unlimited on Pro)
│       ├── Q3: How does cancellation work? (1-click self-serve in settings, no traps)
│       ├── Q4: Can I export contacts to CRM/Google? (Yes, 1-click CSV and vCard export)
│       └── Q5: Does it work with NFC? (Yes, standard NFC smart cards + dynamic QR)
│
├── Section 8: Final Conversion Strip
│   ├── Eyebrow: "Instant Deployment"
│   ├── H2: "Make connections that actually stay in their phone."
│   ├── Subtitle: "Build your first card in 60 seconds and see the difference a recipient-first card makes."
│   └── CTA: "Get Started Free — No Credit Card Needed" (/signup)
│
└── Global Footer
    ├── Column 1 (Product Matrix): Corporate Cards | Summit Passes | Luxury Real Estate | Creator Portfolios
    ├── Column 2 (Solutions): Enterprise Sales Teams | Conferences & Summits | Luxury Residences | Creator Networks
    ├── Column 3 (Platform): Admin Console | Multi-Tenant Workspaces | Lead Capture CRM | Subscription Billing
    ├── Column 4 (Infrastructure): Operational Status | PostgreSQL • Supabase • Realtime • vCard 3.0
    └── Bottom Legal Bar: Copyright © 2026 Zuntra Digital Cards Inc. | Privacy Policy | Terms of Service | Admin Portal
```

---

## 3. Supplementary Application Routes

The public landing page acts as the front door for the application's clean-room routes:

| Route Path | Type | Function | Authenticated? |
| :--- | :--- | :--- | :--- |
| **`/`** | Public Landing | High-converting marketing overview, pricing, FAQs, and product demo. | No |
| **`/card/:slug`** | Public Profile | Recipient-facing digital business card with 1-tap `.vcf` download and reciprocal contact exchange. | No |
| **`/design-studio`** | Interactive Preview | Standalone design preview for templates (`minimal`, `event_pass`, `showcase`, `creator`). | No |
| **`/signup`** | Auth Flow | Instant account creation (free tier, no credit card required). | No |
| **`/login`** | Auth Flow | Secure password / custom recovery authentication portal. | No |
| **`/admin`** | Management Portal | Multi-tenant workspace switcher, card designer, lead CRM, team manager, and billing settings. | Yes |

---

## 4. Search Engine Optimization (SEO) & Metadata Mapping

To maximize organic discoverability against queries like *"Blinq alternative"*, *"digital business card no app"*, and *"privacy first NFC card"*:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://zuntra.cards/</loc>
    <lastmod>2026-10-13</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://zuntra.cards/signup</loc>
    <lastmod>2026-10-13</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://zuntra.cards/login</loc>
    <lastmod>2026-10-13</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.5</priority>
  </url>
</urlset>
```

### Key Page Meta Tags
- **Title:** `Zuntra Cards — Digital Business Cards Your Contacts Actually Save`
- **Description:** `Create recipient-first digital business cards with instant 1-tap contact saving. Zero apps to install for your contacts, no subscription traps, and complete privacy.`
- **Canonical:** `https://zuntra.cards/`
- **OG Type:** `website`
- **OG Image:** `https://zuntra.cards/og-image.png` (1200x630px frictionless QR handoff showcase)
