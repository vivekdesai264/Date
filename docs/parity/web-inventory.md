# Date² Web App Inventory (Stage 0)

Target workspace: `D:\Projects\Intership Project\date` (work branch `feat/flutter-parity` branched from `feat/web-parity-stage-1` @ `78c619f06ceda713fad8f2f5fbba221f09e8cb00`).

---

## 1. Root Folder `date2-web/` (Separate Vite Project)
- **What it is**: A standalone **Vite 6 + React 19 + React Router DOM 7 + Tailwind CSS 3** frontend prototype inside `date2-web/` (with its own `package.json`, `index.html`, `tsconfig.json`, `vite.config.ts`, `tailwind.config.ts`, `dist/`, and `src/`).
- **Contents**: `pages/` (`ChatPage.tsx`, `MatchesPage.tsx`, `LoginPage.tsx`, `RegisterPage.tsx`, `ForgotPasswordPage.tsx`, `ResetPasswordPage.tsx`, `VerifyEmailPage.tsx`, `PersonalInfoPage.tsx`, `SecurityCheckPage.tsx`, `DesignSystemPage.tsx`, `NotFoundPage.tsx`), `components/` (`AppShell`, `AuthShell`, `Navigation`, `PageLayout`, etc.), `data/` (`designTokens.ts`, `mockAuth.ts`, `mockChats.ts`, `mockMatches.ts`, `mockOnboarding.ts`, `mockSecurity.ts`), and `styles/`.
- **Status**: Completely separate from the Next.js 15 App Router workspace in `src/`. Per instructions: **untouched and never deleted**.

---

## 2. Next.js Navigation Shells & Entry Points

### Active V2 Shell (`src/components/v2/AppShellV2.tsx`)
- **Desktop/Tablet Left Rail**:
  - `DISCOVER`: `Home` (`/home`), `Explore` (`/explore`), `Likes` (`/likes`), `Chats` (`/chats` + unread count badge), `Profile` (`/profile`)
  - `YOUR SPACE`: `Icebreakers` (`/icebreakers`), `Video Call` (`/video-call`), `Privacy` (`/privacy`), `Subscription & Billing` (`/plans`)
  - Footer: Conditional `Discovery paused` link (`/privacy`) + `ProfileAccountMenu` (`rail-card`)
- **Top Bar**: Optional Back, Search (inline on Home/Explore/Chats or submits to `/explore?search=1&q=...`), `Filters` (`/discovery-preferences`), Light/Dark toggle (`date2_v1_theme`), mobile `ProfileAccountMenu`.
- **Mobile Bottom Bar (<768px)**: `Home` (`/home`), `Explore` (`/explore`), `Likes` (`/likes`), `Chats` (`/chats`), `More` drawer (`/profile`, `/icebreakers`, `/video-call`, `/privacy`, `/plans`, `/discovery-preferences`, `/date-planner`, `/profile/prompts`, `/profile/settings`, theme toggle).

### Secondary / Legacy V2 Shells
- `src/components/v2/shell/AppShellV2.tsx` (uses `ClientRouteGuard`): desktop/mobile 5 items (`Home`, `Explore`, `Likes`, `Chats`, `Profile`) + `Plans` pill; used on `/games`.
- `src/components/v2/shell/FlowShellV2.tsx` (uses `ClientRouteGuard`): centered single card shell used by `/games/*`, `/match/*`, `/chats/call/*`, `/chats/coach`, `/chats/expired`, `/chats/vanish`, `/explore/undo`, `/date-planner/*`, `/profile/pause|preferences|prompts/edit`, `/onboarding/photos`, `/v2/verification`.
- `src/components/navigation/AppNavShell.tsx`: unmounted legacy shell.

### `ProfileAccountMenu` (`src/components/auth/ProfileAccountMenu.tsx`)
- Links: `Profile` (`/profile`), `Privacy Settings` (`/privacy`), `Verification Status` (`/security-check/status`), Light/Dark mode toggle, `Help & Safety` modal, `Reset Demo Data` (dev only), `Logout` modal → `/login`.

---

## 3. Route Table (`src/app/` — 100 Routes Total: 62 Client + 38 Protected Portal/API)

### PROTECTED Portal & API Routes (38 routes — NEVER MODIFY OR BREAK)
- **Admin Portal (`src/app/(portal)/admin/**` + `/access-denied`, 20 routes)**: `/access-denied`, `/admin`, `/admin/login`, `/admin/login/finance`, `/admin/login/moderator`, `/admin/login/super-admin`, `/admin/login/taxonomy-manager`, `/admin/finance`, `/admin/help`, `/admin/kyc`, `/admin/moderation`, `/admin/privacy`, `/admin/settings`, `/admin/sos`, `/admin/super`, `/admin/super/audit`, `/admin/super/client-data`, `/admin/super/partners`, `/admin/super/rbac`, `/admin/taxonomy`.
- **Partner Portal (`src/app/(portal)/partner/**`, 13 routes)**: `/partner`, `/partner/login`, `/partner/login/owner`, `/partner/login/staff`, `/partner/analytics`, `/partner/dashboard`, `/partner/help`, `/partner/more`, `/partner/privacy`, `/partner/settings`, `/partner/statements`, `/partner/validator`, `/partner/venue`.
- **Portal API Routes (`src/app/api/portal/**`, 5 routes)**: `/api/portal/login`, `/api/portal/logout`, `/api/portal/session`, `/api/portal/switch`, `/api/portal/vouchers/redeem`.
- **Middleware & Portal Libraries**: `src/middleware.ts`, `src/portals/*`, `src/components/admin/*`, `src/components/partner/*`, `src/lib/roles.ts`.

### Client Routes (62 routes)
1. **Public Auth & Legal (10 routes)**: `/`, `/welcome`, `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password`, `/auth/digilocker/callback`, `/terms`, `/privacy-policy`.
2. **Discovery / Home / Explore / Likes / Match (7 routes)**:
   - `/home` → `HomeDashboard` (single Today's Pick card w/ Pass, Like, Detail modal w/ Super Like; tier-gated Undo; View Likes; Icebreaker banner).
   - `/explore` → `ExploreViewV2` (`For you`, `Nearby`, `Creative`, `Outdoors` grid, Pass/Like/Super, search, detail modal, Undo).
   - `/explore/undo` → `UndoPassScreen` (`FlowShellV2` static V2 undo flow).
   - `/discovery-preferences` → `DiscoveryPreferencesViewV2` (Distance, Age range, Intention, Shared interests).
   - `/likes` → `LikesViewV2` (Incoming likes grid, blurred after 1 if unsubscribed, Pass / Like back → match celebration).
   - `/match` → `MatchClickedScreen` (`FlowShellV2` static V2 match screen).
   - `/match/opener` → `NewMatchOpenerScreen` (`FlowShellV2` V2 opener screen).
3. **Chats & Calls (11 routes)**:
   - `/chats` → `ChatsViewV2` (Matches/Chats list, search, expired rematch, SOS button, Voice Call overlay, Video Call link, Vanish Mode + copy/contextmenu deterrence + screenshot sim + expire, Voice notes, Chat Themes, Photo attachment + resize/storage check, Manual Meetup Pin, Offline toggle, Mute/Block/Clear/Report/Unmatch, Date Plan card + stop voting, Game result card, Keep-it-going prompt, Billing sheet link).
   - `/chats/coach`, `/chats/expired`, `/chats/vanish` (3 `FlowShellV2` V2 screens).
   - `/chats/call/request`, `/chats/call/incoming`, `/chats/call/active`, `/chats/call/ended`, `/chats/call/declined`, `/chats/call/report` (6 `FlowShellV2` V2 call screens).
   - `/video-call` → `VideoCallViewV2` (Match selector from real eligible conversations, on-tap camera/mic pre-check, all stages, `date2_v2_call_history`).
4. **Date Planner (5 routes)**:
   - `/date-planner` → `DatePlannerViewV2` (Builder, tier quota, Preview, Refine, Confirmed, Rain-check; shares to chat).
   - `/date-planner/new`, `/date-planner/confirmed`, `/date-planner/rain-check`, `/date-planner/refine` (4 `FlowShellV2` V2 screens).
5. **Icebreakers & Games (9 routes)**:
   - `/icebreakers` → `IcebreakersViewV2` (4 games: `2 Truths & a Lie`, `Compatibility Trivia`, `Would You Rather?`, `This or That`; prompt cards; Solo/Match setup & invite; posts scorecard to chat).
   - `/games`, `/games/setup`, `/games/play`, `/games/complete`, `/games/invite-sent`, `/games/invited`, `/games/locked`, `/games/rematch` (8 `AppShellV2`/`FlowShellV2` V2 WYR screens).
6. **Onboarding & Verification (9 routes)**:
   - `/onboarding/personal-info` → `PersonalInfoOnboarding` (4 steps: Sex/DOB/Pronouns/Visible, InterestedIn/Orientation/Intent/Distance/Age, Interests, Photos/Name/Bio).
   - `/onboarding/photos` → `AboutYouStep2Screen` (`FlowShellV2` step 2).
   - `/onboarding/complete` → `OnboardingCompleteView`.
   - `/security-check`, `/security-check/document-verification`, `/security-check/face-scan`, `/security-check/status`, `/security-check/companion-kyc` (Protected/spec verification wizard & companion KYC bridge).
   - `/v2/verification` → `BatchAVerificationFlow` (`FlowShellV2`).
7. **Profile, Privacy, Plans & Settings (11 routes)**:
   - `/profile`, `/profile/pause`, `/profile/preferences`, `/profile/prompts`, `/profile/prompts/edit`, `/profile/settings`, `/privacy`, `/plans`, `/notifications`, `/help`, `/about`.

*(Note: `src/components/home/CompanionMarketplaceSection.tsx` holds `SAMPLE_COMPANIONS`, `date2_v1_marketplace`, and SOS demo logic, currently unmounted in any dedicated `/companions` route.)*

---

## 4. Shared State & Config Keys
- **`date2_v1_*`**: `users`, `session`, `kyc`, `profile`, `matches`, `chats`, `theme`, `incognito`, `marketplace`, `billing`, `mobile_frame`, `chat_themes`, `spectrum_<id>`, `undo_<YYYY-MM-DD>`.
- **`date2_v2_*`**: 24 keys in `src/lib/v2/date2V2State.ts` (`discovery_prefs`, `discovery_paused`, `last_passed`, `profile_prompt`, `date_plans`, `game_summaries`, `incoming_likes`, `expired_conversations`, `safety_reports`, `pending_draft`, `incoming_game_invite`, `outgoing_game_invite`, `incognito_shield`, `muted_chats`, `blocked_users`, `followed_handles`, `feed_likes`, `feed_bookmarks`, `feed_replies`, `cleared_chats`, `user_posts`, `call_history`, `unmatched_ids`, `notifications`, `help_tickets`), plus `date2_v2_client_state` (`v2AppState.ts`) and `date2_v2_dev_fixtures_backup` (`testFixtures.ts`).
- **Plans (`src/config/plans.ts`)**: IDs `"plus"` (display `"Basic"`, ₹50/mo) and `"premium"` (display `"Pro"`, ₹100/mo), `PAY_PER_PLAN_OPTIONS` (`date_plan_29` ₹29, `date_plan_49` ₹49), `DISABLED_DEMO_MICRO_UNLOCKS` (`boost_29` ₹29, `rewind_49` ₹49), `DEFAULT_UNSUBSCRIBED_LIMITS`.
