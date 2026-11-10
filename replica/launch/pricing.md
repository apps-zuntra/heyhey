# Pricing Strategy & Model: Zuntra Cards (`replica-launch`)

**Date of Market Audit:** 2026-10-12  
**Target Category:** Digital Business Cards & Professional Identity SaaS  

---

## 1. Competitive Pricing Benchmark

Prices collected from official public pricing pages on 2026-10-12:

| Platform | Free Tier | Solo / Pro Plan | Team / Enterprise Plan | Minimums & Traps | Source URL |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Blinq** | 2 cards max, basic QR | **$9.99/mo** or **$87.99/yr** (capped at 5 cards) | **$4.95/card/mo** | **5-card minimum** ($24.75/mo minimum spend) for teams; surprise annual auto-renewals | [blinq.me/pricing](https://blinq.me/pricing) |
| **Popl** | 1 card only, basic links | **$7.99/mo** (Pro) / **$14.99/mo** (Pro+) | **$7.99/user/mo** | **5-seat minimum** for Popl Teams; physical accessories sold separately at high markups | [popl.co/pages/pricing](https://popl.co/pages/pricing) |
| **HiHello** | 4 cards, standard templates | **$6.00/mo** (Professional) | **$5.00/user/mo** | **5-user minimum** for HiHello Business; CRM integrations locked behind enterprise tiers | [hihello.com/pricing](https://hihello.com/pricing) |

---

## 2. Customer Sentiment & Billing Pain Points

From [`replica/feedback.md`](file:///Volumes/Zuntra%20SSD%20/zuntra/zuntra%20digital%20cards/replica/feedback.md) (28 reviews under Price & Billing themes):
- **Surprise Annual Re-billing (Highest Severity):** Users signing up for a monthly trial found themselves billed $87.99 annually without explicit confirmation.
- **Dark Pattern Cancellations:** Mobile users directed to website, web users directed to app store, support tickets unanswered for days while charges processed.
- **Forced 5-Seat Minimums:** Small agencies and 2-person partnerships cannot use team dashboards without paying for 5 seats they don't need.
- **Artificial Card Caps:** Paying $9.99/mo still caps solo users at 5 cards, penalizing multi-hyphenate freelancers.

---

## 3. The Zuntra Cards Pricing Model

### Three Transparent Tiers
*Simple, transparent, with zero forced seat minimums and zero surprise annual renewal jumps:*

```text
+-----------------------------+-----------------------------+-----------------------------+
|        FREE FOREVER         |          SOLO PRO           |        TEAM & STUDIO        |
|            $0/mo            |      $4.99/mo ($49/yr)      |     $12.99/mo ($129/yr)     |
+-----------------------------+-----------------------------+-----------------------------+
| Best for: Individuals       | Best for: Freelancers &     | Best for: Small teams,      |
| getting started.            | Consultants with multiple   | agencies & partnerships     |
|                             | business identities.        | (up to 10 active cards).    |
+-----------------------------+-----------------------------+-----------------------------+
| • 2 active digital cards    | • UNLIMITED digital cards   | • Includes everything in    |
| • 1-tap vCard recipient     | • Custom vanity URL slug    |   Solo Pro                  |
|   download                  | • Product & portfolio       | • Up to 10 member cards     |
| • Standard QR code          |   showcases                 | • Centralized company       |
| • Contact exchange form     | • Direct payment buttons    |   admin dashboard           |
| • 100% private (no ads)     |   (Stripe, PayPal, UPI)     | • Team template locking     |
| • No credit card required   | • 30-day contact trash      | • Consolidated company      |
|                             |   recovery                  |   billing                   |
|                             | • 2 months free on annual   | • No 5-seat minimum traps   |
+-----------------------------+-----------------------------+-----------------------------+
```

---

## 4. Anti-Gripe Billing Commitments

1. **One-Click Self-Serve Cancellation:** Cancel button located directly on `/billing` and in User Settings. Cancellation takes effect at period end with zero hoops, zero email requests, and zero support tickets required.
2. **72-Hour Renewal Notification:** Automated email sent 3 days before any annual renewal clearly stating the renewal amount and providing a direct 1-click link to cancel or switch to monthly.
3. **No Forced Seat Minimums:** Team tier is a flat $12.99/month for up to 10 cards. No arbitrary 5-seat minimum charging $25-$40/mo.
4. **Immediate Downgrade to Free:** If canceled, cards never disappear; the user retains their top 2 active cards on the Free tier and all collected contacts remain fully accessible and exportable.

---

## 5. Stripe Products & Price Configuration

Create the following products and prices in your Stripe Dashboard (`pk_live_...` / `sk_live_...`):

### Product 1: Zuntra Solo Pro
- **Name:** Zuntra Solo Pro
- **Description:** Unlimited digital cards, custom slugs, product showcases, and payment buttons.
- **Prices to Create:**
  - `price_solo_monthly`: **$4.99 USD** / month (Recurring)
  - `price_solo_annual`: **$49.00 USD** / year (Recurring, ~$4.08/mo, 2 months free)

### Product 2: Zuntra Team & Studio
- **Name:** Zuntra Team & Studio
- **Description:** Centralized team branding, shared templates, and up to 10 member cards.
- **Prices to Create:**
  - `price_team_monthly`: **$12.99 USD** / month (Recurring)
  - `price_team_annual`: **$129.00 USD** / year (Recurring, ~$10.75/mo, 2 months free)
