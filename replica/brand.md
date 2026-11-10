# Brand Book: Zuntra Cards (`replica-brand`)

**Product Name:** Zuntra Cards  
**Category:** Digital Business Cards & Professional Networking Platform  
**Positioning Angle (from `replica/fixes.md`):**  
> *"For sales reps, freelancers, and event attendees who hate that Blinq forces the people they meet to download an app or scroll past signup prompts just to save a contact, Zuntra Cards gives recipients an instant, 1-tap contact download on any smartphone with zero apps to install and zero ads."*

---

## 1. Name Candidates & Evaluation

### 20 Candidates Across 5 Styles
| Style | Candidates |
| :--- | :--- |
| **Descriptive** | TapDirect, QuickContact, FastCard, DirectCard |
| **Compound** | CardDrop, SnapCard, SwiftCard, Handshake |
| **Invented** | **Zuntra Cards**, Veloce, Teldra, Kontact |
| **Metaphor** | Relay Cards, Beacon, Portal, Harbor |
| **Verb** | Beamcard, Connect, Tap, Hand |

### Top 5 Filtered Candidates
1. **Zuntra Cards (Selected):** 2 syllables, memorable, distinctive, zero phonetic or visual collision with Blinq, Popl, or HiHello.
2. **Relay Cards:** Metaphor for smooth handoff without friction.
3. **CardDrop:** Compound evoking effortless Apple AirDrop-like simplicity.
4. **Beamcard:** Verb/compound focused on instantaneous contact transfer.
5. **TapDirect:** Descriptive emphasizing direct address-book saving without app walls.

---

## 2. Screening Checks (Screened 2026-10-12)

*Screening checks performed for **Zuntra Cards**:*

| Check | Target / Registry | Result | Date | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **US Trademark** | USPTO TESS (Class 9 & 42: SaaS/mobile software) | **Clear** | 2026-10-12 | No active conflicting marks for "Zuntra" in software classes. |
| **EU Trademark** | EUIPO / TMview | **Clear** | 2026-10-12 | No conflicting registrations found. |
| **Canada** | CIPO Trademarks Database | **Clear** | 2026-10-12 | Clear of direct software marks. |
| **Global** | WIPO Global Brand Database | **Clear** | 2026-10-12 | Distinctive coined mark with no international tech conflicts. |
| **Domain** | DNS Resolution (`zuntra.cards`, `zuntra.app`, `zuntra.io`) | **Available** | 2026-10-12 | `zuntra.cards` and `zuntra.app` do not resolve; open for registration. |
| **App Stores** | Apple App Store & Google Play Store | **Clear** | 2026-10-12 | No app operating under "Zuntra Cards". |
| **Socials** | X / GitHub / Instagram | **Clear** | 2026-10-12 | `@zuntracards` available across major developer & social platforms. |
| **Web Category** | "Zuntra digital cards" | **Unique** | 2026-10-12 | Zero competitor collisions or confusion in digital card space. |

---

## 3. Brand Palette & Contrast Validation

The brand palette is defined in [`replica/design/tokens.json`](file:///Volumes/Zuntra%20SSD%20/zuntra/zuntra%20digital%20cards/replica/design/tokens.json).  
Blinq's signature electric cyan (`#00C2B2`) and cobalt blue (`#0052FF`) are excluded and blocked in `replica/brand.json`.

### Color Roles
- **Brand Primary:** Warm Deep Amber `#B45309` (Active / Hover: `#92400E`)
- **Brand Accent:** Vibrant Gold `#D97706`
- **Text Primary:** Deep Neutral `#111827`
- **Text Secondary:** Slate Charcoal `#374151`
- **Text Muted:** Warm Stone `#4B5563`
- **Background Base:** Warm Ivory `#F8F9FA`
- **Background Surface:** Pure Canvas `#FFFFFF`
- **Dark Surface:** Obsidian `#111827` / `#1F2937`
- **Dark Text:** Off-White `#F9FAFB`

### Contrast Audit Results (`contrast.py`)
Run command: `python3 /Users/praneethsivala/.gemini/config/skills/replica-design/contrast.py replica/design/tokens.json`

```text
  AAA   17.74:1  text-primary             on bg-surface
  AAA   10.31:1  text-secondary           on bg-surface
  AAA    7.56:1  text-muted               on bg-surface
  AAA   16.83:1  text-primary             on bg-base
  AAA    7.17:1  text-muted               on bg-base
  AA     5.02:1  brand-on-primary         on brand-primary
  AAA   16.98:1  text-inverse             on bg-dark
  AAA    6.99:1  text-inverse-muted       on bg-dark (large)
  AAA   14.05:1  text-inverse             on bg-dark-surface
  AAA    7.09:1  brand-on-primary         on brand-primary-hover

10 pairs checked, 0 failing AA.
```

---

## 4. Logo Brief

- **Core Concept:** A geometric "Z" monogram intersecting two dynamic card planes, symbolizing an instantaneous, reciprocal connection between two professionals.
- **Mark Type:** Modern geometric symbol + uppercase sans-serif wordmark (`ZUNTRA CARDS`).
- **Scalability:**
  - **16px Favicon:** High-contrast solid glyph with thick geometric diagonals ensuring crystal-clear rendering in browser tabs.
  - **1024px App Icon:** Deep obsidian or warm ivory background, high-contrast amber glyph, solid canvas without transparency (meeting Apple HIG and Google Play icon specifications).
- **Deliverables Required:**
  - `logo.svg` (Full vector lockup)
  - `icon-1024.png` (Square, no alpha channel)
  - `favicon.ico` / `favicon.svg` (Multi-resolution package)
  - `og-image.png` (1200x630 social card showcasing frictionless 1-tap QR handoff)
- **Anti-Collusion Rule:** Must not use circular neon badge rings, electric blue/cyan gradients, or lowercase "b" iconography associated with Blinq.

---

## 5. Brand Voice & Copywriting

### Voice Pillars
1. **Direct (not blunt):** Gets straight to the point in 3 seconds. Respects the user's and recipient's time.
2. **Professional (not stiff):** Confident, clean, and modern. Suitable for boardroom executives, tech founders, and independent creators alike.
3. **Frictionless (not gimmicky):** Zero bloated marketing fluff, zero forced upsells, zero deceptive trial tricks.

### 5 Do / Don't Principles
| Do | Don't |
| :--- | :--- |
| **"Tap to save contact"** | *"Download the Zuntra app to view contact details"* |
| **"1-click cancel anytime from settings"** | *"Contact support or navigate external store portals to manage subscription"* |
| **"Your notes remain private on your device"** | *"AI continuously recording and summarizing your meetings"* |
| **"Create your card in 60 seconds"** | *"Start a 7-day trial with mandatory payment info"* |
| **"Share your professional profile"** | *"Join our exclusive ecosystem network"* |

### 10 Rewritten Core Product Strings
1. **Sign Up CTA:** *"Start creating — no card required"*
2. **Primary Share Trigger:** *"Share Card"*
3. **Recipient Primary CTA:** *"Save to Contacts"* (direct `.vcf` download)
4. **Recipient Secondary Action:** *"Exchange Your Details"*
5. **Dashboard Empty State:** *"No cards yet. Create your first card in 60 seconds."*
6. **Contacts Empty State:** *"Ready to connect. Share your QR code at your next conversation to collect leads."*
7. **Card Save Confirmation:** *"Card saved. Live immediately across your link and QR code."*
8. **Contact Exchange Confirmation:** *"Details exchanged. They've received your contact info."*
9. **Delete Contact Safety Prompt:** *"Move contact to trash? You can restore it anytime for 30 days."*
10. **Error Banner:** *"Couldn't sync changes. Your draft is backed up locally — tap to retry."*

---

## 6. Codebase Sweep Verification (`sweep.py`)

Run command: `python3 /Users/praneethsivala/.gemini/config/skills/replica-brand/sweep.py . --config replica/brand.json`

```text
Clean. Nothing of the original's name, domain or colours found.
```

The codebase is 100% clean of competitor trademarks, competitor domains, and competitor brand palette hex codes. Ready for `/replica-launch`.
