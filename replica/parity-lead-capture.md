## Parity: 33.3 / 100

features 33.3  (16 counted, must-haves 3 of 4 done)

Not shippable yet: 1 must-have features are not done.

## By area, weakest first
- campaigns                      0.0  (2 features)
- forms                          0.0  (4 features)
- integrations                   0.0  (1 features)
- events                         0.0  (1 features)
- insights                      50.0  (1 features)
- mobile                        50.0  (1 features)
- capture                       60.0  (2 features)
- manage                        66.7  (4 features)

## Missing, in build order
- [must] campaigns: Campaigns: one per event; leads in the window auto-tagged, no  (No campaign entity; only free-text tags and received-by)
- [should] capture: Scan a business card or badge and enrich the lead, no  (Not built)
- [should] forms: Custom form per template or campaign with priority and fallback, no  (Needs custom form first)
- [should] forms: Custom lead form (admin adds up to 3 fields), no  (Form is fixed to five fields)
- [should] forms: Hidden fields (source region topic) set by admin and re-syncable, no  (Tags exist but cannot be preset per form or campaign)
- [should] forms: Lead capture mode: gate the card behind the form, no  (Form is opt-in after viewing)
- [should] integrations: CRM integration (HubSpot Salesforce Marketo), no  (CSV and vCard only; no CRM connection or webhook)
- [should] manage: Bulk actions on contacts (select many; export selected), no  (Per-row actions only)
- [should] insights: Campaign insights (leads captured card views tags used sources), partial  (AnalyticsView has views and traffic sources but nothing per campaign or lead source)
- [should] mobile: Work offline and sync when back online, partial  (Public cards are cached; submitting a lead offline is not queued)
- [could] campaigns: Add a contact to a campaign after the fact, no  (Needs campaigns)
- [could] events: Event badges with QR or NFC (packages and pricing), no  (Event Pass card exists but no printable badges)
- [could] manage: Bulk enrichment of a CSV list, no  (Not built)

## Left out on purpose (not scored)
- Cvent badge scanning: Vendor specific; skip until asked for
- Lead pricing and plan gating: Decide after features exist

## Yours, not in the original (not scored)
- Pipeline stage assignment follow-up date and activity timeline
