# Date² Feature Parity Matrix (Stage 1)

Compares every feature/screen in the Flutter reference (`date2`) against the Next.js web app (`src/`).
Status values: `MATCH`, `PARTIAL`, `MISSING`, `EXTRA`, `PROTECTED`.
Action values: `none`, `add`, `complete`, `remove`, `keep`.

---

## 1. Navigation Mapping (Flutter 5 Primary Tabs → Web `AppShellV2`)

Flutter has 5 primary destinations: **Feed**, **Stream (games)**, **Match**, **Chat**, **Profile** (+ center Quick Action FAB to *This or That* / *AI Date Planner*).
Web preserves `AppShellV2` layout/styling and aligns destinations as follows:

| Current Web Nav Entry | Surface | Decision | Target / Notes |
| :--- | :--- | :--- | :--- |
| **Feed** (`/feed`) | Desktop Rail (`DISCOVER`) + Mobile Bottom Tab 1 | **Add (Primary)** | Maps to Flutter Tab 0 (`HomeFeedScreen`) |
| **Icebreakers / Stream** (`/icebreakers`) | Desktop Rail (`DISCOVER`) + Mobile Bottom Tab 2 | **Move to Primary** | Maps to Flutter Tab 1 (`GamesLobbyScreen`) |
| **Home / Match** (`/home`) | Desktop Rail (`DISCOVER`, label `"Match"`) + Mobile Bottom Tab 3 | **Stays (Primary)** | Maps to Flutter Tab 2 (`DiscoverScreen`); hosts swipe deck & quick chips |
| **Chats** (`/chats`) | Desktop Rail (`DISCOVER`) + Mobile Bottom Tab 4 | **Stays (Primary)** | Maps to Flutter Chat (`MatchesScreen` + `ChatScreen`) |
| **Profile** (`/profile`) | Desktop Rail (`DISCOVER`) + Mobile `More` Drawer | **Stays (Primary Rail)** | Maps to Flutter Tab 4 (`ProfileScreen`) |
| **Explore** (`/explore`) | Desktop Rail + Mobile Bottom Tab | **Removed (Stage 3)** | No Flutter counterpart; filters live in `/discovery-preferences` and Match deck `/home` |
| **Likes** (`/likes`) | Desktop Rail + Mobile Bottom Tab | **Removed (Stage 3)** | No standalone Flutter page; Basic/Pro "See who liked you" moves to modal/drawer on `/home` |
| **Companions** (`/companions`) | Desktop Rail (`YOUR SPACE`) + Mobile `More` Drawer | **Add (Secondary)** | Reached from Match quick chip, `YOUR SPACE`, and `More` |
| **Video Call** (`/video-call`) | Desktop Rail (`YOUR SPACE`) + Mobile `More` Drawer | **Stays (Secondary)** | Reached from Chat header, `YOUR SPACE`, and `More` |
| **Privacy** (`/privacy`) | Desktop Rail (`YOUR SPACE`) + Mobile `More` Drawer | **Stays (Secondary)** | Maps to Privacy & Shields; links `/profile/settings` |
| **Subscription & Billing** (`/plans`) | Desktop Rail (`YOUR SPACE`) + Mobile `More` Drawer | **Stays (Secondary)** | Maps to Subscriptions & Billing Ledger |
| **Discovery Preferences** (`/discovery-preferences`) | Top Bar `Filters` + Mobile `More` Drawer | **Stays (Secondary)** | Maps to `MatchingPreferencesScreen` |
| **Settings** (`/profile/settings`) | Mobile `More` Drawer + `/privacy` + `/profile` | **Stays (Secondary)** | Links to `/notifications`, `/help`, `/about`, `/terms`, `/privacy-policy` |
| **Date Planner** (`/date-planner`) | Mobile `More` Drawer removed → Chat Tools only | **Secondary (Chat Tools)** | Prompt rule: keep Date Planner reachable from Chat Tools (and `/vouchers` from confirmed plan) |
| **Vouchers** (`/vouchers`) | Secondary (linked from Date Planner & More) | **Add (Batch G)** | Maps to Flutter `VoucherScreen` |

---

## 2. Subscription Comparison (`subscription_provider.dart` vs `src/config/plans.ts`)

Flutter wins on features and limits; web keeps existing tier IDs (`"plus"` → display `"Basic"`, `"premium"` → display `"Pro"`) and prices (both are `₹0` Free, `₹50/mo` Basic, `₹100/mo` Pro; packs `₹29`, `₹49`).

| Tier / Feature | Flutter Reference | Current Web (`plans.ts`) | Batch H Alignment |
| :--- | :--- | :--- | :--- |
| **Free** (`₹0`) | `15` daily swipes, biometric badge, standard chat, Companion Marketplace (`0`/demo fee note) | Unsubscribed fallback: `1` daily undo pass, `1` weekly AI date plan, no see-likes | Enforce `dailySwipes: 15` on Free, `companionMonthlyLimit: 1` (or gated preview) + show aligned features |
| **Basic** (`id: "plus"`, `₹50/mo`) | Unlimited swipes, up to `3` Companion bookings/mo, up to `5` AI Date Plans, instant partner discounts, see who liked you | `canSeeAllLikes: true`, `dailyUndoPasses: 5`, `weeklyAiDatePlans: -1` | Keep `id: "plus"` & `₹50`; align features (`Unlimited swipes`, `Up to 3 Companion bookings/mo`, `Up to 5 AI Date Plans`, `5 Undo Passes/day`, `See who liked you`, `Partner discounts`); align `weeklyAiDatePlans: 5`, `companionBookingsPerMonth: 3`, `dailySwipes: -1` |
| **Pro** (`id: "premium"`, `₹100/mo`) | Full Incognito shield, unlimited AI plans + `10%` vouchers, priority Companion Escrow (`-1` unlimited) + concierge, unlimited video calls, boost + `5` monthly rewinds, UPI AutoPay + `48h` grace | `incognitoAccess: true`, `customChatThemes: true`, `dailyUndoPasses: -1`, `weeklyAiDatePlans: -1` | Keep `id: "premium"` & `₹100`; align features + limits (`dailySwipes: -1`, `weeklyAiDatePlans: -1`, `companionBookingsPerMonth: -1`, `incognitoAccess: true`, `customChatThemes: true`, `monthlyRewinds: 5`) |
| **Ledger & Receipt** | `BillingLedgerScreen` (UPI mandate cancel, `48h` grace banner, ledger) & `PaymentConfirmationScreen` | History list inside `/plans` only | Add `/plans/ledger` (`BillingLedger`) & `/plans/confirmation` (or interactive confirmation state) with Demo AutoPay mandate cancel & 48h grace period |

---

## 3. Feature Parity Matrix

| Area | Feature or screen | In Flutter? | On web? (route) | Status | Action | Batch |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Portal (Admin) | Admin RBAC portals & `/access-denied` (`/admin/*`) | No | `/admin/*`, `/access-denied` | PROTECTED | keep | — |
| Portal (Partner) | Partner portals (`/partner/*`) & `/api/portal/*` | No | `/partner/*`, `/api/portal/*` | PROTECTED | keep | — |
| Middleware | Route isolation & role session (`src/middleware.ts`) | No | `src/middleware.ts` | PROTECTED | keep | — |
| Auth | Welcome, Register, Login, Forgot, Reset, Verify Email OTP | Yes | `/`, `/welcome`, `/register`, `/login`, `/forgot-password`, `/reset-password`, `/verify-email` | MATCH | none | — |
| Verification (IN) | India DigiLocker PKCE verification & callback | Web Spec | `/security-check/document-verification`, `/auth/digilocker/callback` | PROTECTED | keep | — |
| Verification | Security Check Intro (`SecurityCheckIntroScreen`) | Yes | `/security-check` | MATCH | none | — |
| Verification | Biometric Face Scan (`BiometricVerificationScreen`) | Yes | `/security-check/face-scan` | PARTIAL | complete | J |
| Verification | Government ID Capture & Quality (`GovernmentIdVerificationScreen`) | Yes | `/security-check/document-verification` | PARTIAL | complete | J |
| Verification | Verification Result & Status (`VerificationResultScreen`) | Yes | `/security-check/status` | PARTIAL | complete | J |
| Verification | Web-only V2 duplicate verification flow | No | `/v2/verification` | EXTRA | remove | Stage 3 |
| Onboarding | Basic Profile (name, DOB 18+, bio, photo) | Yes | `/onboarding/personal-info` | MATCH | none | — |
| Onboarding | Gender Identity spectrum + custom self-describe + visibility | Yes | Partial (Sex + Pronouns only in wizard) | PARTIAL | complete | I |
| Onboarding | Pronouns (`She/Her`, `He/Him`, `They/Them`, `Custom pronouns`) | Yes | Partial (missing Custom input in onboarding) | PARTIAL | complete | I |
| Onboarding | Sexual Orientation (`self-describe` option + list alignment) | Yes | `/onboarding/personal-info` | PARTIAL | complete | I |
| Onboarding | Connection Preferences multi-select (5 intents) | Yes | Single/limited in onboarding | PARTIAL | complete | I |
| Onboarding | Categorized Interests (`min 3`, 8 categories, search) | Yes | `/onboarding/personal-info` | MATCH | none | — |
| Onboarding | Matching Preferences (Sex 4-opt, Distance, Age, Intent) | Yes | `/onboarding/personal-info`, `/discovery-preferences` | MATCH | none | — |
| Onboarding | Review Profile step (`ReviewProfileScreen`) + inline edit | Yes | None before Complete | MISSING | add | I |
| Onboarding | Profile Completion Success (`ProfileCompletionSuccessScreen`) + Reset | Yes | `/onboarding/complete` | PARTIAL | complete | I |
| Onboarding | Static duplicate `/onboarding/photos` | No | `/onboarding/photos` | EXTRA | remove | Stage 3 |
| Feed & Home | Social Feed (`/feed`: posts, comments, save, report, share to chat) | Yes (`HomeFeedScreen`) | None | MISSING | add | A |
| Feed & Home | Stories / Moments rail + 24h expiry + Story viewer + create own | Yes (`HomeFeedScreen`) | None | MISSING | add | A |
| Feed & Home | Active Friends Rail (from real matches only, no fake online) | Yes (`ActiveFriendsRail`) | None | MISSING | add | A |
| Feed & Home | Home Dashboard quick summary widgets (Verification, Companions, Planner, Matches) | Yes (`HomeDashboardScreen`) | `/home` (Daily Pick only) | PARTIAL | complete | A |
| Discovery & Match | Swipeable Card (drag left/right, Pass/Like buttons, keyboard shortcuts) | Yes (`SwipeableCard`) | `/home` (buttons only, no drag/keyboard) | PARTIAL | complete | B |
| Discovery & Match | Profile Detail Sheet (gallery carousel, identity badges, bio, interests, Pass/Like) | Yes (`ProfileDetailSheet`) | `/home` modal | MATCH | none | — |
| Discovery & Match | Match Celebration Dialog ("It's a match" → Chat / Break the ice) | Yes (`MatchCelebrationDialog`) | `/home` inline card (add modal dialog + Break the ice CTA) | PARTIAL | complete | B |
| Discovery & Match | Incognito Privacy Shield Dialog (Pro-gated isolation explanation) | Yes (`IncognitoPrivacyShieldSheet`) | `/privacy` toggle only | PARTIAL | complete | B |
| Discovery & Match | Incoming Likes reveal (gated by Basic/Pro `canSeeAllLikes`) | Yes (plan perk) | `/likes` (standalone page) | PARTIAL | complete | B |
| Discovery & Match | Daily Swipe Limit (`15` Free, Unlimited Basic/Pro) + Undo limit | Yes | Undo limit only | PARTIAL | complete | B |
| Discovery & Match | Web-only `/explore` & `/explore/undo` | No | `/explore`, `/explore/undo` | EXTRA | remove | Stage 3 |
| Discovery & Match | Web-only standalone `/likes` route | No | `/likes` | EXTRA | remove | Stage 3 |
| Discovery & Match | Web-only static `/match` & `/match/opener` | No | `/match`, `/match/opener` | EXTRA | remove | Stage 3 |
| Chat | Matches & Chats list, search, new matches strip | Yes (`MatchesScreen`) | `/chats` | MATCH | none | — |
| Chat | Stage 1 additions: SOS (`tel:112`), Report, Unmatch, Photo attach, Meetup pin | Yes | `/chats` | MATCH | none | — |
| Chat | Message selection mode: Copy text, Reply quote, Delete for me / Delete for everyone (15m) + tombstones | Yes (`ChatScreen`) | Missing copy & delete for me / everyone | MISSING | add | C |
| Chat | Ephemeral / Vanish Mode w/ TTL selector (`10s/30s/60s`) & screenshot limits (scoped to chat container) | Yes (`ChatScreen`) | `/chats` Vanish without TTL | PARTIAL | complete | C |
| Chat | AI Chat & Private AI Coach (inside Chat Tools menu only) | Yes (`ChatScreen`) | Separate `/chats/coach` only; missing in `ChatsViewV2` Tools | PARTIAL | complete | C |
| Chat | Date Proposal send & accept in chat + queued offline messages + reconnect demo | Yes (`ChatScreen`) | `/chats` | MATCH | none | — |
| Calls | Video Call lobby, Request, Incoming, Outgoing, Active, Ended, Declined, Report | Yes (`VideoCallScreen`, `Incoming`, `Outgoing`) | `/video-call` + `/chats/call/*` | PARTIAL | complete | D |
| Calls | NSFW AI Moderation Lock simulation & Termination screen | Yes (`VideoCallScreen`) | Missing | MISSING | add | D |
| Games | Games Hub (`GamesLobbyScreen`: Solo vs Match, match selector) + 4 Flutter games (`This or That`, `2 Truths & a Lie`, `Compatibility Trivia`, `Would You Rather`) posting scorecard to chat | Yes | `/icebreakers` (has 4 games + scorecard; add `/games` redirect & align round modes/UI polish) | PARTIAL | complete | E |
| Companions | Marketplace (`/companions`: search, category/rate/language/rating filters, escrow banner) | Yes | Unmounted `CompanionMarketplaceSection.tsx` only | MISSING | add | F |
| Companions | Companion Detail (`/companions/[id]`: stats, languages, bio, specialties, reviews) | Yes | None | MISSING | add | F |
| Companions | Companion Booking Flow (`/companions/[id]/book`: category, date/time, duration, public venue + geofence note, escrow breakdown, OTP/QR check-in, cancel) | Yes | Minimal form in `CompanionMarketplaceSection.tsx` | PARTIAL | complete | F |
| Companions | Persistent Safety HUD & SOS during active booking + plan booking limits (`Free 1/demo, Basic 3/mo, Pro ∞`) | Yes (`SafetyHudWidget`, `sos_dialog`) | None | MISSING | add | F |
| Companions | Companion KYC (`/security-check/companion-kyc`: 4-step camera/upload, status only, never store ID image/number) | Yes (`CompanionKycScreen`) | Stub link to `/security-check/document-verification` | PARTIAL | complete | F |
| Date Planner | Date Planner builder + Itinerary Timeline Detail (`/date-planner`) | Yes | `/date-planner` (missing `Vegetarian/Vegan/Halal/Jain` alignment & 10% partner card link) | PARTIAL | complete | G |
| Date Planner | Digital Partner Voucher (`/vouchers`) + 10% voucher code redemption synced with partner mock (partner portal untouched) | Yes (`VoucherScreen`) | None | MISSING | add | G |
| Subscription | Plans page (`/plans`: Free / Basic ₹50 / Pro ₹100 + Demo micro-unlocks) | Yes | `/plans` (*aligned in prior stage*) | PARTIAL | complete | H |
| Subscription | Billing Ledger (`/plans/ledger`: AutoPay mandate cancel, 48h grace demo toggle, history) | Yes (`BillingLedgerScreen`) | Basic history list on `/plans` only | PARTIAL | complete | H |
| Subscription | Payment Confirmation (`/plans/confirmation` receipt view on Demo UPI selection) | Yes (`PaymentConfirmationScreen`) | Inline toast only | MISSING | add | H |
| Profile | Profile Overview (`/profile`) + Verified chip + Shortcuts | Yes | `/profile` | MATCH | none | — |
| Profile | Edit Inclusive Profile & Personal Info screen parity (Name, Age, Custom Pronouns, Gender, Orientation, Intent, Bio, 4-opt Sex, completion meter) | Yes (`EditProfileScreen`, `PersonalInfoScreen`) | `/profile` form | PARTIAL | complete | I |
| Settings | Notifications (`/notifications`), Help (`/help`), About (`/about`), Terms (`/terms`), Privacy Policy (`/privacy-policy`), `/profile/settings` links | Yes | Present (*done earlier*) | MATCH | none | — |
| Settings | Privacy & Shields (`/privacy`) — Incognito Shield + Biometric memory & Video safety disclosures + Pause discovery | Yes (`PrivacySettingsScreen`) | `/privacy` | MATCH | none | — |
| Settings | Missing subtle Settings/Privacy items (Notifications mark-all / empty links, Privacy incognito sync with `useV2State`, Help emergency notice) | Yes | Minor sync check | PARTIAL | complete | K |

---

## 4. Keep List (Never Remove)

- **Portals & Middleware (PROTECTED)**: `/access-denied`, `/admin/*` (19 pages), `/partner/*` (13 pages), `/api/portal/*` (5 endpoints), `src/middleware.ts`, `src/portals/*`, `src/components/admin/*`, `src/components/partner/*`, `src/lib/roles.ts`.
- **Auth, Session & Legal (PROTECTED / Parity)**: `/`, `/welcome`, `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`, `/terms`, `/privacy-policy`.
- **Verification & India DigiLocker Spec (PROTECTED / Parity)**: `/security-check`, `/security-check/face-scan`, `/security-check/document-verification`, `/security-check/status`, `/security-check/companion-kyc`, `/auth/digilocker/callback`.
- **Core & Supporting Parity Routes**: `/feed` (new Batch A), `/home` (Match), `/discovery-preferences`, `/chats`, `/chats/coach`, `/chats/expired`, `/chats/vanish`, `/chats/call/*` (Batch D), `/video-call`, `/icebreakers`, `/games`, `/companions` & sub-routes (Batch F), `/date-planner` & sub-routes, `/vouchers` (Batch G), `/plans` & ledger/confirmation (Batch H), `/profile`, `/profile/prompts`, `/profile/pause`, `/profile/preferences`, `/profile/settings`, `/privacy`, `/notifications`, `/help`, `/about`, `/onboarding/personal-info`, `/onboarding/complete`.

---

## 5. Remove List (Stage 3 — Reversible, One Feature Per Commit)

| Feature | Routes to Remove (with Redirect) | Files / Nav / References to Clean Up | Survival Target |
| :--- | :--- | :--- | :--- |
| **Explore & Undo Pass** | `/explore`, `/explore/undo` | Remove from `AppShellV2` nav; remove `src/components/v2/ExploreViewV2.tsx`, `ProtectedExplore.tsx`, `src/components/explore/*`, `src/components/v2/screens/discovery/ExploreV2Screen.tsx`, `UndoPassScreen.tsx`; update Search & `DiscoveryPreferencesViewV2` targets to `/home`; leave `/explore` & `/explore/undo` redirecting to `/home`. | `/home` |
| **Standalone Likes Page** | `/likes` | Move Basic/Pro "Who liked you" reveal into `/home` modal/panel; remove `/likes` from `AppShellV2` nav; remove `src/components/v2/LikesViewV2.tsx`, `src/components/likes/LikesView.tsx`, `src/components/v2/screens/discovery/LikesV2Screen.tsx`; leave `/likes` redirecting to `/home`. | `/home` |
| **Static Match & Opener Routes** | `/match`, `/match/opener` | Replaced by `MatchCelebrationDialog` over `/home` linking directly to `/chats` or `/icebreakers`; remove `MatchClickedScreen.tsx`, `NewMatchOpenerScreen.tsx`; leave `/match` & `/match/opener` redirecting to `/home`. | `/home` |
| **Duplicate V2 Verification Route** | `/v2/verification` | Duplicates `/security-check/*`; remove `BatchAVerificationFlow.tsx` & sibling unused verification FlowShell screens (`IdCameraFrame`, `InReviewScreen`, `RetakeIdScreen`, `ReviewScansScreen`, `ScanBackScreen`, `ScanFrontScreen`, `VerifiedScreen`), remove `/v2/verification` bypass in `ClientRouteGuard.tsx` or redirect `/v2/verification` -> `/security-check/document-verification`. | `/security-check/document-verification` |
| **Unused Onboarding Photos Duplicate** | `/onboarding/photos` | Duplicates photo step in `/onboarding/personal-info`; if only static Step 2 duplicate (`AboutYouStep2Screen`), check references first and redirect to `/onboarding/personal-info`. | `/onboarding/personal-info` |

---

## 6. Stage 2 Batch Plan (A to K)

- **Batch A**: Feed (`/feed`), Stories/Moments (create, view, 24h expiry), Active Friends Rail (from real matches), Home Dashboard quick summary cards, Navigation alignment (`Feed`, `Games`, `Match`, `Chats`, `Profile`).
- **Batch B**: Swipeable Card drag + keyboard controls, `MatchCelebrationDialog` ("Break the ice" / "I'll risk saying hi"), `IncognitoPrivacyShieldDialog`, `SeeWhoLikedYou` gated drawer on `/home`, Free daily swipe limit (`15`) + Undo limit.
- **Batch C**: Chat extras in `ChatsViewV2` — message multi-select bar (Copy text, Reply quote, Delete for me / Delete for everyone <15m with tombstones), Vanish Mode TTL (`10s/30s/60s`), AI Chat & Private AI Coach drawer inside Chat Tools menu, offline/queued message retry.
- **Batch D**: Calls parity — Outgoing ringing/auto-connect flow, NSFW AI moderation lock/termination simulation, call report/disconnect parity across `/video-call` and `/chats/call/*`.
- **Batch E**: Games parity — ensure `/games` routes to unified Games Hub + `This or That` ("They answered" reveal), `2 Truths & a Lie` (3 rounds), `Compatibility Trivia` (5 questions), `Would You Rather` (% consensus) posting scorecards to chat.
- **Batch F**: Companions & Safety — `/companions`, `/companions/[id]`, `/companions/[id]/book`, active booking/check-in (4-digit OTP + Demo QR), geofence note, cancel booking, persistent `SafetyHudWidget` + SOS integration, plan-gated monthly bookings (`1` Free / `3` Basic / Unlimited Pro), full `/security-check/companion-kyc` 4-step wizard (never persisting ID images/numbers).
- **Batch G**: Date Planner & Vouchers — enhanced dietary/stops timeline + `/vouchers` (one demo voucher per confirmed date plan, QR + code, 10% Demo redemption compatible with `/partner/validator` mock).
- **Batch H**: Subscription alignment — align `plans.ts` & `PlansViewV2` limits/features (`Free 15 swipes / Basic 5 plans & 3 companions / Pro unlimited`), add Billing Ledger & Demo AutoPay Mandate cancellation + 48h grace period toggle + Payment Confirmation receipt view.
- **Batch I**: Profile & Onboarding — add missing Spectrum Gender Identity (custom self-describe + visibility), Custom Pronouns input, Self-describe Orientation, 5 multi-select Connection Intents, Review Profile step + completion bar, Reset/Edit on Complete, plus `EditProfile` parity fields on `/profile`.
- **Batch J**: Verification gaps — add missing Document Quality check summary / Verification Result retry/pending state parity inside `/security-check/*` without breaking DigiLocker or existing checks.
- **Batch K**: Settings sync — verify Notifications, Help, About, Privacy, Legal consistency across `/profile/settings` and `PrivacySettingsViewV2`.
