# Date² Flutter Feature Parity — Final Report (Stage 4)

## 1. Git Branches, Tags & Commit Hashes

- **Original Branch**: `feat/web-parity-stage-1`
- **Original Commit (ORIGINAL)**: `78c619f06ceda713fad8f2f5fbba221f09e8cb00` (`78c619f`)
- **Working Branch**: `feat/flutter-parity` (pushed to `origin/feat/flutter-parity`; `main` and `feat/web-parity-stage-1` untouched)
- **Rollback Tags**:
  - `backup-pre-flutter-parity-78c619f` (at `78c619f`)
  - `backup-pre-removal-3f979d2` (at `3f979d2`)
  - `removed-explore` (at `6636c59`)
  - `removed-likes` (at `5b7dcac`)
  - `removed-match-flow-duplicates` (at `5af16b0`)
  - `removed-v2-verification-duplicate` (at `1f9134e`)
  - `removed-onboarding-photos-duplicate` (at `bdbdb29`)

### Stage & Batch Commits (`78c619f..HEAD`)
- `8f0e840` — `docs(parity): add inventories` (initial baseline)
- `b825ee3` — `Revert "docs(parity): add inventories"`
- `3dfbcf6` — `docs(parity): add inventories` (Stage 0)
- `8eec012` — `docs(parity): add parity matrix` (Stage 1)
- `3d8c9a4` — `feat(parity-A): add feed, stories, active friends rail, and home widgets`
- `21f8453` — `feat(parity-B): add swipe gestures, match celebration, incognito shield, and daily limits`
- `34b2302` — `feat(parity-C): add chat multi-select delete, copy, vanish TTL, and tools AI coach`
- `f84cf20` — `feat(parity-D): add call consent check, mid-call camera toggle, and AI moderation termination`
- `33990ed` — `feat(parity-E): align games hub, community split reveals, This or That opener, and /games redirect`
- `c734a57` — `feat(parity-F): add companions marketplace, demo escrow booking, safety HUD, and companion KYC`
- `8581e03` — `feat(parity-G): align date planner dietary filters and add 10% demo vouchers flow`
- `da5794c` — `feat(parity-H): align plan limits, add billing ledger with mandate/grace, and payment confirmation`
- `60358de` — `feat(parity-I): align inclusive identity, custom pronouns, self-describe orientation, and review step`
- `dc3bf7e` — `feat(parity-J): add verification notification hook and companion KYC link on status view`
- `3f979d2` — `feat(parity-K): sync settings incognito shield, clarify privacy disclosures, and finalize Stage 2 matrix`
- `6636c59` — `refactor(parity-remove): explore and explore-undo routes`
- `5b7dcac` — `refactor(parity-remove): standalone likes route (moved to Home drawer)`
- `5af16b0` — `refactor(parity-remove): match and match-opener static routes`
- `1f9134e` — `refactor(parity-remove): v2 verification duplicate route`
- `bdbdb29` — `refactor(parity-remove): onboarding photos duplicate route and finalize Stage 3`

---

## 2. Parity Matrix Summary (`docs/parity/parity-matrix.md`)

- **Total Feature Rows Evaluated**: `57`
- **`MATCH`**: `48`
- **`PROTECTED`**: `4` (Admin portal `/admin/*`, Partner portal `/partner/*` + `/api/portal/*`, `src/middleware.ts`, India DigiLocker verification flow)
- **`REMOVED` (redirected cleanly)**: `5` (`/explore` + `/explore/undo`, `/likes`, `/match` + `/match/opener`, `/v2/verification`, `/onboarding/photos`)
- **`NOT POSSIBLE`**: `0` *(note: client-only Demo simulations used cleanly where backend APIs, live MediaPipe native ML, or real UPI gateways don't exist on web — see Section 6)*

### Navigation Mapping (`src/components/v2/AppShellV2.tsx`)
- **Primary (`DISCOVER`)**: `Feed` (`/feed`), `Games` (`/icebreakers`), `Match` (`/home`), `Chats` (`/chats`), `Profile` (`/profile`).
- **Mobile Bottom Bar**: `Feed`, `Games`, `Match`, `Chats`, `More`.
- **`YOUR SPACE` / `More` Drawer**: `Companions` (`/companions`), `Vouchers` (`/vouchers`), `Video Call` (`/video-call`), `Privacy` (`/privacy`), `Subscription & Billing` (`/plans`), plus `More`-only utilities (`Profile`, `Discovery Preferences`, `Profile Prompts`, `Settings`). `Date Planner` stays reachable exclusively inside the Chat Tools menu.
- Zero duplicate navigation entries across the sidebar, mobile tabs, and `More` drawer.

---

## 3. Routes Added, Redirected, and Removed

Compared against Stage 0 baseline (`docs/parity/routes-before.txt`, verified with `docs/parity/routes-after.txt`):
- **Added Routes (7)**:
  - `/feed` — Social Feed posts, comments, save, report, share to chat, 24-hour expiring stories (`Batch A`)
  - `/companions`, `/companions/[id]`, `/companions/[id]/book` — Companions marketplace, detail view, Demo escrow booking, 4-digit OTP check-in (`7492`), SOS, cancel/complete (`Batch F`)
  - `/vouchers` — 10% Demo Partner Date Vouchers created per confirmed date plan (`Batch G`)
  - `/plans/ledger` — Demo billing & UPI AutoPay mandate ledger + 48-hour renewal grace preview (`Batch H`)
  - `/plans/confirmation` — Demo payment entitlement confirmation receipt (`Batch H`)
- **Redirected / Unified Routes (8)**:
  - `/games` -> `307 /icebreakers` (`Batch E`, unified all 4 Flutter games)
  - `/explore`, `/explore/undo`, `/likes`, `/match`, `/match/opener` -> `307 /home` (`Stage 3`)
  - `/v2/verification` -> `307 /security-check/document-verification` (`Stage 3`)
  - `/onboarding/photos` -> `307 /onboarding/personal-info` (`Stage 3`)
- **Deleted Legacy Duplicate Component Modules (`Stage 3`)**:
  - `ExploreViewV2.tsx`, `ProtectedExplore.tsx`, `ExploreV2Screen.tsx`, `UndoPassScreen.tsx`
  - `LikesViewV2.tsx`, `LikesView.tsx`, `LikesV2Screen.tsx`
  - `MatchClickedScreen.tsx`, `NewMatchOpenerScreen.tsx`
  - `src/components/v2/screens/verification/*` (8 files)
  - `AboutYouStep1Screen.tsx`, `AboutYouStep2Screen.tsx`, `AboutYouStep3Screen.tsx`
- **Inspected Untouched Folder (`date2-web/`)**: Separate standalone Vite 6 + React 19 + React Router 7 + Tailwind 3 web prototype with compiled `dist/`. Kept completely untouched (`0` edits).

---

## 4. Subscription Differences & Alignment (`src/config/plans.ts`, `src/services/billing.ts`)

- Kept existing tier IDs (`"plus"` -> `"Basic"`, `"premium"` -> `"Pro"`) and pricing (`₹0` Free, `₹50/mo` Basic, `₹100/mo` Pro; packs `₹29`, `₹49`) so existing `date2_v1_billing` entries stay compatible.
- Aligned limits & feature lists to Flutter:
  - **Free (`₹0`)**: `dailySwipes: 15`, `dailyUndoPasses: 1`, `weeklyAiDatePlans: 1`, `companionBookingsPerMonth: 1`, `monthlyRewinds: 0`.
  - **Basic (`"plus"`, `₹50/mo`)**: Unlimited swipes (`-1`), `see who liked you`, `companionBookingsPerMonth: 3`, `weeklyAiDatePlans: 5`, `dailyUndoPasses: 5`, instant partner discounts.
  - **Pro (`"premium"`, `₹100/mo`)**: Unlimited swipes, unlimited undo, unlimited AI Date Plans (`-1`) & 10% vouchers, priority Companion Escrow (`-1`), Incognito Shield, Custom Chat Themes, `monthlyRewinds: 5`.
- Disabled Demo micro-unlock items (`Profile Boost` `₹29`, `Rewind Pass` `₹49`) kept visible and disabled (`Demo`).

---

## 5. Design Lock & Protected Paths Audits

- **Design Lock Audit**:
  - `git diff 78c619f --stat -- src/app/globals.css tailwind.config.* src/styles date2-web`: empty output (`0` files touched).
  - Hardcoded hex/rgb scan across all new files (`feed`, `discovery`, `companions`, `vouchers`, `CompanionKycWizard`, `BillingLedgerViewV2`, `PaymentConfirmationViewV2`): `0` matches.
- **Protected Paths Audit**:
  - `git diff 78c619f --stat -- "src/app/(portal)" "src/app/api/portal" "src/components/admin" "src/components/partner" "src/middleware.ts" "src/portals" "src/lib/roles.ts"`: empty output (`0` files touched).
- **Removed-Path Reference Grep**:
  - Grep across `src/` for `"/explore`, `"/likes`, `"/match`, `"/v2/verification`, `"/onboarding/photos`: `0` matches.

---

## 6. Verification Summary & Remaining Gaps

### Automated Checks Executed & Passing
- **`npx tsc --noEmit`**: `TSC_EXIT=0` (`0` errors).
- **`npm run lint`**: `LINT_EXIT=0` (`0` errors; pre-existing `@next/next/no-img-element` & unused dev-const warnings only).
- **`npm run build`**: `BUILD_EXIT=0` (`86` static/SSR routes compiled cleanly into `.next/standalone`).
- **Single Production SSR Probe (`PORT=3199`, `node .next/standalone/server.js`, zero mid-run restarts)**:
  - All `45` active client routes + `9` portal login/denied routes returned HTTP `200`.
  - `/games` -> `307 /icebreakers`.
  - All `7` Stage-3 removed/redirected paths (`/explore`, `/explore/undo`, `/likes`, `/match`, `/match/opener`, `/v2/verification`, `/onboarding/photos`) returned HTTP `307` to their surviving destinations.

### Remaining Gaps (Backend / Hardware / Interactive Browser)
- **Playwright / Visual Screenshot & Responsive Browser Execution**: `Playwright` is not installed (`DEPS_PLAYWRIGHT: false` in `package.json`), so automated before/after visual comparison screenshots, multi-width Chromium viewport overflow testing (`360/390/768/1024/1280/1536 px`), live hydration console checks, and full end-to-end interactive flow walkthroughs (including live `getUserMedia` camera, `localStorage` persistence, and interactive Admin/Partner role logins) are **not tested in browser**. All new views were authored with Tailwind responsive grid/flex utilities (`min-w-0`), `min-h-[44px]`/`min-h-[48px]` touch targets, and design tokens (`--d2-*`, `--ink`, `--lime`, etc.).
- **Local-Only Mock Backend Boundary**: Per project architecture, all new mutating actions (`// TODO(backend): ...`) run against per-user `localStorage`/`sessionStorage` (`date2_v2_*`) without server cookies, real payment gateways, real escrow holds, server AI moderation ML (`NSFW Lock` is simulated), or emergency dispatch (`SOS` confirms & links to `tel:112` without contacting anyone).

### Verbatim `tsc` & `build` Output Summary
```
TSC_EXIT=0
LINT_EXIT=0
BUILD_EXIT=0
 ✓ Compiled successfully in 5.4s
 ✓ Generating static pages (86/86)
```
Full build route table saved in `docs/parity/routes-after.txt`.

---

## 7. Revert Commands

- **Go back to the original branch**:
  `git switch feat/web-parity-stage-1`
- **Delete all parity branch work**:
  `git switch feat/web-parity-stage-1; git branch -D feat/flutter-parity`
- **Restore the exact pre-work code**:
  `git reset --hard backup-pre-flutter-parity-78c619f`
- **Undo any single batch or removal commit cleanly**:
  `git revert <commit-hash>` (for example, `git revert bdbdb29` to restore `/onboarding/photos` before Stage 3 cleanup, or `git revert 6636c59` to restore `/explore`)
