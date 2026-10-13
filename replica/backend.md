# Backend integration status

## Native card platform

- [x] Custom server-validated sessions.
- [x] Deny-by-default table access with authorized RPCs.
- [x] Structured card identity, channels, specialist details, and analytics.
- [x] Dynamic QR and public-card URLs remain first-party Zuntra features.
- [x] External design-provider integration retired.
- [ ] Move uploaded images from database data URLs into object storage.
- [ ] Complete production dependency audit before release.

## Security checklist

- [x] Browser mutations validate the Zuntra session server-side.
- [x] Workspace resources are ownership-bound.
- [x] Hidden contact values are removed from public responses.
- [x] URL and export helpers reject unsafe destinations.
- [ ] Apply the provider-table removal migration in production.
- [ ] Complete live multi-account and public-card smoke tests.
