# Feature Check Progress

- **Work Branch**: `feat/feature-check`
- **Original Branch**: `date2-discover-theme` (`a125556`)
- **Backup Tag**: `backup-pre-feature-check-a125556`
- **Baseline Checks**:
  - `npx tsc --noEmit`: 0 errors (`TSC_EXIT=0`)
  - `npm run build`: succeeded (`BUILD_EXIT=0`, 76 routes)
- **Current Group**: `audit` (writing `docs/parity/feature-check.md`)
- **Last Commit**: `a125556` (branch start)

## Group Queue
1. `docs` — Feature-check audit matrix (`docs/parity/feature-check.md`)
2. `onboarding` — Gender identity, custom pronouns, expanded intents, review step (`PersonalInfoOnboarding.tsx`)
3. `feed` — Social Feed (`/feed`), 24h Stories, Active Friends rail, Community Posts
4. `discovery` — Swipe drag gesture & Left/Right keyboard shortcuts in `HomeDashboard.tsx`
5. `chat` — Reply to message, Delete for me/everyone, Typing & Read receipts, Disappearing TTL, AI Coach in Tools, Verified indicator, Keyword moderation, Incident reporting, Mutual Video Consent
6. `vouchers` — Date Planner 10% Partner Voucher (`/vouchers`) linked from confirmed plan
7. `profile-settings` — Inclusive Gender Identity & custom pronouns in `ProfileViewV2.tsx`; `/notifications`, `/help`, `/about`, `/terms`, `/privacy-policy` linked from `/profile/settings`
8. `companions` — `/companions`, `/companions/[id]`, `/companions/[id]/book`, `/companions/kyc` with Escrow breakdown, OTP/QR check-in, Safety HUD & SOS
9. `billing` — Simulated Demo UPI Checkout / Payment Confirmation receipt, AutoPay mandate toggle/cancel & 48h grace period alert in `PlansViewV2.tsx`
10. `verify` — Final `tsc`, `npm run build`, Playwright responsive & screenshot audit, smoke test, `docs/parity/final-report.md`
