# Google Wallet setup

The "Add to Google Wallet" button calls the `google-wallet-pass` Edge Function, which signs a save link for a
published card. Nothing works until these one-time steps are done.

1. **Issuer account**: open https://pay.google.com/business/console, create a Google Wallet issuer, and copy the
   Issuer ID.
2. **Service account**: in Google Cloud, create a project, enable the *Google Wallet API*, create a service account
   and download its JSON key. In the Wallet console go to *Users* and invite the service-account email.
3. **Secrets**:
   ```
   supabase secrets set GOOGLE_ISSUER_ID=<issuer id> GOOGLE_SERVICE_ACCOUNT_KEY="$(cat key.json)"
   supabase secrets set PUBLIC_SITE_URL=https://heyheyy.com ALLOWED_ORIGINS=https://heyheyy.com,https://cms.heyheyy.com
   ```
4. **Deploy** (public endpoint, so JWT verification is off; the function only reads published cards):
   ```
   supabase functions deploy google-wallet-pass --no-verify-jwt
   ```
5. **Demo mode**: until you request publishing access in the Wallet console, only test accounts you add under
   *Google Wallet API → Test accounts* can save passes. Add your own Gmail to try it.

Limits: the pass is a snapshot. Editing a card later does not change passes already saved.
