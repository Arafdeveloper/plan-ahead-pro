# Portal Access দিলেই Client Login Auto-Create

Ekhon problem: apni email add korle client ke nije signup korte hoy. Notun flow-e access grant korar somoy-i tar login account bania deya hobe.

## Rule
- Login email = ja apni Portal Access-e den
- Default password = email er `@` er age-r ongsho (jemon `rakib@shop.com` → password `rakib`)
- Password 6 char er kom hole ba khali hole automatic `<localpart>123` banabe (Supabase minimum)
- Account already thakle notun banabe na — sudhu oi user ke portal row-er sathe link kore debe
- Email confirm auto (client ke mail e click korte hobe na), tai sathe sathe login korte parbe

## Ki toiri hobe

1. **Edge function `portal-invite`** (service role):
   - Caller je workspace er member ta verify kore (nahole 403)
   - `auth.admin` diye user create ba khuje ber kore
   - `client_portal_access` row-e `invited_user_id` set kore
   - Response e `{ email, password, created: true|false }` fere

2. **`usePortalAccess.grantAccess`** — insert er por ei function call korbe

3. **`PortalAccessManager` UI**:
   - Grant korar por ekta credentials card: email + password + Copy button ("Client ke ei login pathan")
   - Existing row gulo te "Resend / Reset login" button — password abar oi default e set kore dekhabe
   - Password change korar jonno client login korar por nijer Settings theke korte parbe (optional pore)

## Notes
- Portal user er kono `workspace_members` row hobe na, tai `usePortalSession` take portal client hishebe dhorbe ar `/portal` e pathabe — ei part already kaj korche
- Default password weak, tai UI te warning thakbe je client ke password change korte bola valo
