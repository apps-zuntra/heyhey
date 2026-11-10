# Connection card layouts

Reference: the rendered card presentation on https://blinq.me/ viewed November 1, 2026, plus https://support.blinq.me/en/articles/68009-changing-your-card-image-layout.

Observed: a wide cover, overlapping circular profile on the left, company logo on the right, white content, bold left-aligned name, understated title/company, and vertically spaced links with solid circular accent icons. Dimensions below are implementation estimates from that visual, not measurements of the private recipient application. Blinq artwork and branding are not included.

The new renderer is isolated from the original 20 business templates. `connect`, `photo`, and `company_card` are additive IDs. The discarded editorial concepts are not in the catalog.

- Connect: 16:9 cover; 96px portrait overlapping 48px; optional logo opposite. A profile-only upload becomes a full-width photo. Missing images have a neutral brand-colored fallback.
- Photo: full-width 6:5 profile photograph; optional company logo; stored cover is retained but not shown.
- Company: 16:9 cover and a prominent company logo. Stored personal portrait is retained but not shown.
- Identity: 28px/700 name, 14px role/company, 12px location. Long values wrap. No uppercase decorative labels.
- Contact row: 38px accent circle, 19px Lucide icon, 14px readable value, minimum 52px target. Hover uses soft surface; keyboard focus uses 3px text-colored outline. Visibility and organization call/WhatsApp policies apply before rendering.
- Save: full-width 48px button, 10px radius, dark/light foreground pair. Exchange is a quieter secondary action. Both reuse existing card actions.
- Share: 40px round QR button on the cover opens the existing QR dialog.
- Images: object-fit cover for photos; contain for logo. Photo failures render initials, and logo failures use company name.
- Themes: brand color applies to field icons; bright/dark brand colors use a luminance-based contrasting foreground. Explicit Obsidian/Dark changes the paper; other themes tint the icons. Reduced motion disables transitions.

Runtime tokens: `src/design-system/connection-card-tokens.css`. The card uses these scoped custom properties directly; global Tailwind/theme tokens are unchanged.

## Scan & Share

Added November 2, 2026 from the hero video on https://blinq.me/solutions/digital-business-card and the user's screenshot of its Grant Sullivan card. The initial card shows a full-width cover, overlapping portrait and logo, compact identity and contact rows, and a pill-shaped share action at the bottom. Pulling the card downward reveals a QR code above it; QR is not permanently shown. This is a new `scan_share` ID, preserving all 23 previous layouts.

Implementation estimates at 390px: a 4:3 initial cover, 80px portrait, 24px name, 13px contact values, 28px circular icons inside 44px minimum targets. The card's native scroll region begins below the QR section. Scrolling toward the top reveals a functional 156px QR; the profile progressively gains 16px side margins, 18px corners, and a 16:9 cover. Scrolling into the details hides QR again. A focus-visible Show QR code button provides keyboard access, and Home/End work in the named scroll region. The share action remains outside that region at the bottom. QR and share open the existing share dialog; save and exchange remain in the profile.

Preview height is 700px; the recipient view fits the viewport. Short landscape screens use a smaller QR. Long values wrap; missing photos use initials. QR generation preserves its white quiet zone and reserves dimensions while loading. Photos, company branding, and contact details come from the user's card; no reference assets are copied. Existing contrast tokens and brand foreground calculation apply.
