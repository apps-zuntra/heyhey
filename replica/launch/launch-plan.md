# Go-To-Market & Launch Execution Plan: Zuntra Cards (`replica-launch`)

**Launch Date Target:** Q4 2026  
**Primary Positioning:** The Recipient-First Digital Card (Zero apps to install for recipients, 1-tap contact save, honest pricing).  

---

## 1. Pre-Launch Checklist & Infrastructure Gates

- [x] Codebase free of competitor trademarks, domains, and colors (`sweep.py` passed).
- [x] App Store & Google Play metadata linted with zero errors (`listing.py` passed).
- [x] High-contrast WCAG 2.2 tokens audited with zero AA failures (`contrast.py` passed).
- [ ] Configure live production domain DNS (`zuntra.cards` / `zuntra.app`).
- [ ] Production Supabase environment variables and Stripe live webhooks configured.
- [ ] Privacy-focused analytics (Plausible / PostHog) with anonymous event telemetry (Card Scanned, vCard Downloaded, Details Exchanged).
- [ ] Error logging and client-side draft auto-save verified (guaranteeing 0% card creation data loss).

---

## 2. Unhappy Competitor User Hangouts (Direct Outreach Targets)

Identified during user review research in [`replica/feedback.md`](file:///Volumes/Zuntra%20SSD%20/zuntra/zuntra%20digital%20cards/replica/feedback.md):

| Community | Thread Archetype | Pain Point to Address |
| :--- | :--- | :--- |
| **`r/sales`** | *"Digital business cards recommendations"* / *"Best NFC card for conferences"* | Frustration when prospects get prompted to download an app instead of saving the phone number. Pitch: *"We built a 1-tap card that never prompts the recipient for an app."* |
| **`r/smallbusiness`** | *"Blinq vs Popl for small teams"* / *"Digital business card pricing"* | Gripes about 5-seat minimums ($25+/mo minimum) and surprise annual billing traps. Pitch: *"Flat $12.99 team tier, no seat minimums, 1-click cancel."* |
| **`r/networking`** | *"Are digital cards cringe?"* | Social embarrassment when recipients don't know what to do with the QR code. Pitch: *"Clean vCard that lands straight in Apple/Google Contacts."* |
| **G2 & Trustpilot Reviewers** | Low-star reviewers mentioning cancel traps or image upload bugs | Reach out offering free lifetime Pro accounts in exchange for honest usability feedback on our fixed workflows. |

---

## 3. Launch Posts Leading with the Fix

### A. Show HN (Hacker News) Post
**Title:** Show HN: Zuntra Cards – Digital business cards that don't force your recipient to download an app

**Body:**
> Hey HN,  
> 
> Most digital business cards (Blinq, Popl, HiHello) have a fatal flaw: when someone scans your QR code at a meetup, their phone pushes them to download an app or register for an account before saving your number. It turns a 2-second social handshake into an awkward app installation pitch.
> 
> We built Zuntra Cards (https://zuntra.cards) to be recipient-first:
> 1. Anyone scanning your QR code gets a clean, fast-loading mobile profile.
> 2. A sticky "Save Contact" button downloads your complete vCard directly into their iOS or Android contacts with a single tap.
> 3. Zero recipient app installs, zero ads, and zero mandatory AI transcribing your contact notes.
> 4. We also fixed the billing traps: unlimited cards on Pro ($4.99/mo), flat team pricing (no 5-seat minimums), and 1-click self-serve cancellation directly in your dashboard.
> 
> You can create a card in 60 seconds without a credit card: https://zuntra.cards
> 
> Would love your feedback on the vCard parsing and card load speed across different mobile browsers.

---

### B. Product Hunt Launch
- **Tagline:** Digital business cards your contacts can actually save in one tap
- **Thumbnail:** Clean 240x240 animated GIF showing a QR scan immediately opening the native "Add to Contacts" screen.
- **First Maker Comment:**
  - Introduce the core problem: Why traditional digital cards get abandoned.
  - Detail the 3 fixes: Zero-install recipient UX, soft-delete contact trash recovery, and honest no-trap pricing.
  - Offer a special launch code (`HUNTER50`) for 50% off Solo Pro annual plans.

---

## 4. The First 10 Hand-Onboarded Users

Before broad public promotion, onboard 10 specific target users via 1-on-1 calls:

1. **3 Conference Exhibitors / Trade Show Attendees:** Have them use their QR code at an active expo; measure vCard save conversion rate vs physical card handout.
2. **3 Freelance Consultants & Solo Agency Founders:** Test multi-identity cards (consulting card vs corporate card) and verify Stripe/PayPal invoice payment links.
3. **2 Creative Professionals (Photographer & Stylist):** Validate the ProductShowcase and CreatorPortfolio widgets for visual work presentation.
4. **2 B2B Sales Reps:** Verify contact reciprocal exchange form and standard CSV export into CRM.
