# Date² Web App Inventory (Stage 0)

Target workspace: `D:\Projects\Intership Project\date` (branch `feat/flutter-parity` branched from `feat/web-parity-stage-1` @ `78c619f`).

---

## 1. Navigation Shells & Account Menu

### Primary Client Shell (`src/components/v2/AppShellV2.tsx`)
- **Desktop/Tablet Left Rail** (`DISCOVER` + `YOUR SPACE`):
  - `DISCOVER`: `Home` (`/home`), `Explore` (`/explore`), `Likes` (`/likes`), `Chats` (`/chats` + unread count), `Profile` (`/profile`)
  - `YOUR SPACE`: `Icebreakers` (`/icebreakers`), `Video Call` (`/video-call`), `Privacy` (`/privacy`), `Subscription & Billing` (`/plans`)
  - Footer: `Discovery paused` banner (`/privacy` when paused) + `ProfileAccountMenu` (`rail-card`)
- **Top Bar**: Back button (optional), Search (controlled or routes to `/explore?search=1&q=...`), `Filters` (`/discovery-preferences`), Light/Dark toggle (`date2_v1_theme`), mobile `ProfileAccountMenu`.
- **Mobile Bottom Bar (<768px)**: `Home` (`/home`), `Explore` (`/explore`), `Likes` (`/likes`), `Chats` (`/chats`), `More` drawer (`/profile`, `/icebreakers`, `/video-call`, `/privacy`, `/plans`, `/discovery-preferences`, `/date-planner`, `/profile/prompts`, `/profile/settings`, dark mode toggle).

### Secondary / Legacy Shells
- `src/components/v2/shell/AppShellV2.tsx`: Used by `/games` (`BreakTheIceScreen`) and `ProfileV2Screen`; links `/home`, `/explore`, `/likes`, `/chats`, `/profile`, `/plans`.
- `src/components/v2/shell/FlowShellV2.tsx`: Centered card shell for `/games/*`, `/match/*`, `/chats/call/*`, `/chats/coach`, `/chats/expired`, `/chats/vanish`, `/explore/undo`, `/date-planner/*`, `/profile/pause|preferences|prompts/edit`, `/onboarding/photos`, `/v2/verification`.
- `src/components/navigation/AppNavShell.tsx`: Legacy shell (currently unmounted in `src/app/`).

### `ProfileAccountMenu` (`src/components/auth/ProfileAccountMenu.tsx`)
- Links: `Profile` (`/profile`), `Privacy Settings` (`/privacy`), `Verification Status` (`/security-check/status`), theme switch, `Help & Safety` dialog, `Reset Demo Data` (dev only), `Logout` modal → `/login`.

---

## 2. Web Route Table & Classification

Total routes in `src/app/`: **100** (**62** client routes + **38** PROTECTED portal/API routes).

### Protected Routes — NEVER REMOVE OR BREAK (38 routes)
- **Admin Portal (`src/app/(portal)/admin/**` + `/access-denied`)**: `/access-denied`, `/admin`, `/admin/login`, `/admin/login/finance`, `/admin/login/moderator`, `/admin/login/super-admin`, `/admin/login/taxonomy-manager`, `/admin/finance`, `/admin/help`, `/admin/kyc`, `/admin/moderation`, `/admin/privacy`, `/admin/settings`, `/admin/sos`, `/admin/super`, `/admin/super/audit`, `/admin/super/client-data`, `/admin/super/partners`, `/admin/super/rbac`, `/admin/taxonomy`. (**20 routes — PROTECTED**)
- **Partner Portal (`src/app/(portal)/partner/**`)**: `/partner`, `/partner/login`, `/partner/login/owner`, `/partner/login/staff`, `/partner/analytics`, `/partner/dashboard`, `/partner/help`, `/partner/more`, `/partner/privacy`, `/partner/settings`, `/partner/statements`, `/partner/validator`, `/partner/venue`. (**13 routes — PROTECTED**)
- **Portal API Handlers (`src/app/api/portal/**`)**: `/api/portal/login`, `/api/portal/logout`, `/api/portal/session`, `/api/portal/switch`, `/api/portal/vouchers/redeem`. (**5 routes — PROTECTED**)
- **Middleware (`src/middleware.ts`)** & Portal modules (`src/portals/*`, `src/components/admin/*`, `src/components/partner/*`): **PROTECTED**

### Client Routes (62 routes)
1. **Public / Auth / Legal (10 routes)**:
   - `/` & `/welcome` → `HeroMeadowLanding` (get started / login)
   - `/login` → `LoginForm`
   - `/register` → `RegisterForm`
   - `/verify-email` → `VerifyEmailForm`
   - `/forgot-password` → `ForgotPasswordForm`
   - `/reset-password` → `ResetPasswordForm`
   - `/auth/digilocker/callback` → DigiLocker PKCE exchange callback
   - `/terms` → Public `LegalDocumentView` (`kind="terms"`) — *added in web-parity Stage 2*
   - `/privacy-policy` → Public `LegalDocumentView` (`kind="privacy-policy"`) — *added in web-parity Stage 2*
2. **Home / Explore / Likes / Match (7 routes)**:
   - `/home` → `HomeDashboard` (Today's Pick card with Pass/Like & detail modal w/ Super Like; View Likes; Icebreaker banner; tier-gated Undo)
   - `/explore` → `ExploreViewV2` (Filter chips `For you`/`Nearby`/`Creative`/`Outdoors`, search, candidate grid, Pass/Like/Super Like, detail modal, tier-gated Undo)
   - `/explore/undo` → `UndoPassScreen` (`FlowShellV2` legacy V2 undo)
   - `/discovery-preferences` → `DiscoveryPreferencesViewV2` (Distance, Age range, Intention, Shared interests)
   - `/likes` → `LikesViewV2` (Incoming likes grid, tier gate after index 0, Pass / Like back → match celebration)
   - `/match` → `MatchClickedScreen` (`FlowShellV2`)
   - `/match/opener` → `NewMatchOpenerScreen` (`FlowShellV2`)
3. **Chats & Calls (11 routes)**:
   - `/chats` → `ChatsViewV2` (Match & message list, expired rematch, SOS button, Voice/Video Call buttons, Vanish Mode + copy/contextmenu deterrence + screenshot sim + expire, Voice note recording, Chat Themes, Photo attachment preview/resize/storage-error, Manual Meetup Pin, Offline toggle, Clear/Mute/Block/Report/Unmatch, Date Plan card + voting, Game result card, Keep-it-going prompt, Billing sheet link)
   - `/chats/coach` → `PrivateAiCoachScreen` (`FlowShellV2` V2 flow)
   - `/chats/expired` → `ExpiredConversationScreen` (`FlowShellV2`)
   - `/chats/vanish` → `VanishChatScreen` (`FlowShellV2`)
   - `/chats/call/request|incoming|active|ended|declined|report` (6 routes) → `FlowShellV2` V2 call screens
   - `/video-call` → `VideoCallViewV2` (Eligible match selector excluding blocked/expired/unmatched, camera/mic on tap only, stages `lobby|requested|incoming|active|ended|declined|report`, Call History in `date2_v2_call_history` with Call again)
4. **Date Planner (5 routes)**:
   - `/date-planner` → `DatePlannerViewV2` (Match selector, neighborhood, budget, vibe, dietary, time; tier limit 1 free / unlimited Basic+Pro / Demo credits; preview, refine, confirmed, rain-check; shares `date_plan` into `/chats`)
   - `/date-planner/new|confirmed|rain-check|refine` (4 routes) → `FlowShellV2` V2 planner screens
5. **Games & Icebreakers (9 routes)**:
   - `/icebreakers` → `IcebreakersViewV2` (4 games: `2 Truths & a Lie`, `Compatibility Trivia`, `Would You Rather?`, `This or That`; prompt catalog cards; Solo/Match setup & invite stages; posts scorecard to `/chats`)
   - `/games` + `/games/setup|play|complete|invite-sent|invited|locked|rematch` (8 routes) → `AppShellV2`/`FlowShellV2` V2 WYR screens
6. **Onboarding & Verification (9 routes)**:
   - `/onboarding/personal-info` → `PersonalInfoOnboarding` (4-step wizard: Sex, DOB, Pronouns, Interested In, Orientation, Intent, Distance, Age range, Interests, 6 photos, Name, Bio)
   - `/onboarding/photos` → `AboutYouStep2Screen` (`FlowShellV2` V2 flow)
   - `/onboarding/complete` → `OnboardingCompleteView`
   - `/security-check` → `SecurityWizard` (ID scan + Face scan + link to status)
   - `/security-check/document-verification` → `DocumentVerificationFlow` (5 stages, India DigiLocker + international upload/camera, `documentQuality`)
   - `/security-check/face-scan` → `FaceScanFlow` (camera luminance + 3 liveness prompts)
   - `/security-check/status` → `SecurityStatusView`
   - `/security-check/companion-kyc` → `CompanionKycPage` (links to `/security-check/document-verification`)
   - `/v2/verification` → `BatchAVerificationFlow` (`FlowShellV2`)
7. **Profile, Privacy, Plans & Settings (11 remaining client routes)**:
   - `/profile` → `ProfileViewV2` (Lime identity card, prompt card, Preview modal, 5×20% Profile Strength, Interests, full profile & photo editor)
   - `/profile/pause` → `PauseDiscoveryScreen` (`FlowShellV2`)
   - `/profile/preferences` → `DiscoveryFiltersScreen` (`FlowShellV2`)
   - `/profile/prompts` → `ProfilePromptsViewV2` (`AppShellV2`)
   - `/profile/prompts/edit` → `WritePromptScreen` (`FlowShellV2`)
   - `/profile/settings` → `SettingsV2Screen` (`AppShellV2`, links to `/notifications`, `/help`, `/privacy`, `/plans`, `/about`, `/terms`, `/privacy-policy`, `/profile/pause`, toggles, sign out)
   - `/privacy` → `PrivacySettingsViewV2` (Discovery pause, Incognito switch, Discovery visibility link, Blocked accounts, Support modal, Settings link, safety disclosures)
   - `/plans` → `PlansViewV2` (`Free`, `Basic ₹50/mo`, `Pro ₹100/mo`, billing history, disabled Demo notices, `₹29`/`₹49` Date Plan Demo passes, disabled `Profile Boost ₹29` & `Rewind Pass ₹49` Demo cards)
   - `/notifications` → `NotificationsView` (`date2_v2_notifications`, empty until real local events)
   - `/help` → `HelpSupportView` (`tel:112`, FAQs, local support notes in `date2_v2_help_tickets` labelled "not sent")
   - `/about` → `AboutView`

*(Note: `CompanionMarketplaceSection.tsx` exists in `src/components/home/` with `SAMPLE_COMPANIONS`, `date2_v1_marketplace` escrow state, and SOS trigger, but currently has no dedicated client route under `src/app/`!)*

---

## 3. Shared State & Config Summary
- **Storage keys**: `date2_v1_*` (`users`, `session`, `kyc`, `profile`, `matches`, `chats`, `theme`, `incognito`, `marketplace`, `billing`, `mobile_frame`, `chat_themes`, `spectrum_<id>`, `undo_<date>`), `date2_v2_*` (24 keys across `date2V2State.ts` & `v2AppState.ts`), `date2_discovery_paused`, `date2_local_v1_*`, `date2_profile_photos_*`, `date2_core_app_state_v2`.
- **Plans (`src/config/plans.ts`)**: `plus` (`Basic`, ₹50/mo: `canSeeAllLikes: true`, `dailyUndoPasses: 5`, `weeklyAiDatePlans: -1`), `premium` (`Pro`, ₹100/mo: unlimited undo, `incognitoAccess: true`, `customChatThemes: true`), fallback Free (`canSeeAllLikes: false`, `dailyUndoPasses: 1`, `weeklyAiDatePlans: 1`).
- **Services (`src/services/`)**: Dual mock/real switcher via `AUTH_CONFIG.mode` for `ai`, `auth`, `chat`, `games`, `home` (`matchService`), `profile`, `security`, plus `billing.ts`, `admin.ts`, `partner.ts`.
