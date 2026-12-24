# Date² Flutter Reference Inventory (Stage 0)

Reference clone: `https://github.com/firdausmujawar026-cmyk/date2` (`C:\Users\USER\AppData\Local\Temp\date2-flutter-ref` / `D:\Projects\Intership Project\date-app-ref`, read-only).

---

## 1. Navigation Shell (`lib/core/widgets/main_navigation_screen.dart` & `lib/core/routing/app_router.dart`)

### Primary 5-Tab Navigation (`MainNavigationScreen`)
1. **Feed (`index 0`)** → `HomeFeedScreen`: Social community feed, stories/active users rail, sub-tabs (`For you`, `Following`, `Clips`), search, Moments sheet, Chat shortcut (`9+` badge). Note: `HomeDashboardScreen` also exists as an overview widget with `ActiveFriendsRail`, `FEATURED DISCOVERY`, `Matches`, `AI Date Planner`, `Messages`, `Companion Marketplace`, `Identity Assurance`, and `Subscription Preview`.
2. **Stream (`index 1`)** → `GamesLobbyScreen`: Icebreaker games lobby (`Solo` vs `With a Match` turn-based).
3. **Center Elevated Quick Action FAB** → Modal sheet with two shortcuts: `Break the Ice ("This or That")` and `AI Budget Date Planner`.
4. **Match (`index 2`)** → `DiscoverScreen`: 60 FPS swipeable card deck, `ActiveFriendsRail`, Quick Module chips (`Companions (Escrow)`, `AI Date Planner`, `Plans & Boosts`), `Incognito Privacy Shield` sheet, `Matching Preferences`, `Profile` shortcut.
5. **Profile (`index 4`)** → `ProfileScreen`: User overview, `Edit Personal Information & Preferences`, `Companion Marketplace`, `Date Planner`, `Subscriptions`, `Settings`.
- *(Note: `index 3` in `IndexedStack` is `MatchesScreen` ("Chat"), opened from top bar Chat icon on Feed or post-match celebration/game/planner actions.)*

### Top-level Safety HUD (`SafetyHudWidget`)
- Rendered globally above tabs inside `MainNavigationScreen`, inside `HomeDashboardScreen`, and on `CompanionMarketplaceScreen` when `activeBookingProvider` is non-null. Shows booking status (`confirmed`, `inProgress`, `completed`, `sosTriggered`), GPS telemetry pulse timestamp, venue/OTP summary, `SOS` button (`showSosConfirmationDialog`), `End Booking`, and `Dismiss`.

---

## 2. Screen-by-Screen Feature Inventory (52 Screens under `lib/features/`)

### A. Auth (`lib/features/auth/`) — 6 screens
- `SplashScreen` (`/`): Session restore, auto-routes via `AppRouter.resolveNextRequiredScreen`.
- `WelcomeScreen` (`/welcome`): Hero landing, `Get Started`, `Sign In`.
- `SignUpScreen` (`/signup`): Email/username, password, confirm password, terms checkbox → `/email-otp`.
- `LoginScreen` (`/login`): Email/username + password, `Forgot Password` → `/forgot-password`, `SignUp` → `/signup`, gate-checks to `/email-otp`, `/security-check`, `/gov-id`, `/personal-info`, or `/home`.
- `ForgotPasswordScreen` (`/forgot-password`): Email input → OTP reset flow.
- `OtpVerificationScreen` (`/email-otp`): 6-digit OTP, countdown/resend, routes to password reset or `SecurityCheckIntroScreen`.
- `PasswordResetScreen`: New password + confirm password → `/login`.

### B. Onboarding (`lib/features/onboarding/`) — 11 screens (9 step UIs + Welcome + Flow orchestrator)
- `OnboardingFlowScreen` (`/personal-info`): 7-step flow wrapped in `VerificationRouteGuard(AuthFlowStep.personalInfo)`:
  1. `WelcomeScreen` (when inside flow `step 0`)
  2. `BasicProfileScreen` (`step 1`): Profile photo (`AvatarPickerWidget`), `First Name`, `Date of Birth` (18+ validation, 3-box day/month/year selector), `About You (Short Bio)` (`maxBioLength`).
  3. `GenderIdentityScreen` (`step 2`): Spectrum options (`Woman`, `Man`, `Non-binary`, `Transgender`, `Genderfluid`, `Agender`, `Prefer to self-describe` with custom text, `Prefer not to say`), `Show gender on profile` (`isSexVisible`) toggle.
  4. `PronounsScreen` (`step 3`): `She/Her`, `He/Him`, `They/Them`, `Custom pronouns` expandable input (40 chars).
  5. `SexualOrientationScreen` (`step 4`): `Straight`, `Gay`, `Lesbian`, `Bisexual`, `Pansexual`, `Asexual`, `Queer`, `Questioning`, `Prefer to self-describe` with custom input, `Prefer not to say`.
  6. `ConnectionPreferencesScreen` (`step 5`): Multi-select intent pills (`Dating`, `Long-term relationship`, `Casual dating`, `Platonic friendship`, `Social companionship`).
  7. `ReviewProfileScreen` (`step 6`): Profile completion progress bar, summary cards with inline edit jump to steps, links to edit `InterestsSelectionScreen` and `MatchingPreferencesScreen`, `Complete & Continue` button.
  8. `ProfileCompletionSuccessScreen` (`step 7`): Animated success, summary snapshot, `Begin Discovering Connections` → `MainNavigationScreen`, `Edit Answers or Reset Onboarding`.
- Standalone / reachable onboarding steps:
  - `InterestsSelectionScreen` (`/interests-selection`): 8 categorized interest groups (`Food & Cafes`, `Music`, `Movies`, `Gaming`, `Travel`, `Outdoors`, `Sports`, `Art`), search field, category tabs (`All` + 8 categories), minimum 3 selections banner & guard.
  - `MatchingPreferencesScreen` (`/matching-preferences`): 4-option `Who do you want to be matched with?` (`Male`, `Female`, `Trans`, `Others`), `Maximum Distance` slider (5–100 km), `Age Preference` range slider (18–65), multi-select `Connection Intent`.

### C. Home & Social Feed (`lib/features/home/`) — 2 screens
- `HomeFeedScreen`:
  - Top bar: Date² logo, `Search` modal (people/hashtags/venues), `Moments & Stories` action with indicator dot, `Chat` shortcut with `9+` badge.
  - `Stories / Active Users Rail`: `Your Story` (`+` badge), user rings (`LIVE` badge supported), opens full-screen `StoryViewer` bottom sheet.
  - Sub-navigation tabs: `For you`, `Following`, `Clips`.
  - Feed Post Cards: author avatar ring, subtitle, `Follow`/`Following` toggle, `More options` sheet (`Save Post`, `Share to Chat`, `Report Post`), caption + hashtags + timestamp, double-tap/heart Like toggle + count, `Comments` bottom sheet, Share count, Reply pill.
- `HomeDashboardScreen`:
  - `TopHeader` (logo, notifications bell → `NotificationsScreen`, profile avatar → Profile tab), `SafetyHudWidget`, `WelcomeGreeting`, `ActiveFriendsRail`, `FeaturedDiscovery` card, `Matches` tray, `AI Date Planner` promo card, `Messages` preview, `Companion Marketplace` promo card, `Identity Assurance` verification status card, `Subscription Preview` card.

### D. Discovery & Match (`lib/features/discovery/`) — 1 screen + 4 interactive widgets
- `DiscoverScreen`:
  - Top bar: Logo + nearby distance (`Nearby (30km)`) or `Incognito` pill, `Incognito Privacy Shield` button, `Matching Preferences` (`/matching-preferences`), `Profile` (`/profile`).
  - `ActiveFriendsRail`: `FRIENDS & ACTIVE CONNECTIONS`, `Online Only` / `Show All` filter, horizontal avatar strip with activity status / lastActive, tap opens `FriendQuickSheet` (actions: Chat, Two Truths game, AI Date Plan, view profile). Note: strictly derive from real matches on web per product rules!
  - Quick Module chips: `Companions (Escrow)`, `AI Date Planner`, `Plans & Boosts`.
  - `SwipeableCard` stack: drag gestures (`left` = Pass, `right` = Like, `up` = Superlike), photo indicator dots + tap left/right to cycle photos, `VERIFIED FACE SCAN` badge, compatibility `% VIBE`, pronouns/gender/distance, highlighted shared interests (`What They Like`), bio snippet, Info button (`ProfileDetailSheet`).
  - Bottom controls: `Undo`, `Pass`, `Superlike`, `Like`. Persists swipe cache in `date2_discovery_swipe_cache_v1`.
  - `ProfileDetailSheet`: full multi-photo carousel (`PageView`), identity/gender/pronouns/orientation/distance pills, bio, interests, looking-for chips, `Pass` / `Like Profile` footer buttons.
  - `MatchCelebrationDialog`: triggered on mutual match — `You` & Partner overlapping avatars, compatibility %, `Break the ice` → `ThisOrThatGameScreen`, `I'll risk saying hi` → registers match in `chatService` + opens `ChatScreen`.
  - `IncognitoPrivacyShieldSheet`: toggles `incognitoShieldProvider` (`date2_incognito_shield_v1`), explains stack isolation from hetero-only queues, reloads deck.

### E. Chat & Video Calls (`lib/features/chat/`) — 5 screens
- `MatchesScreen` (`/chats`): `Matches & Chats` header + Safety Center shield toast, search bar (`Search matched connections...`), `NEW MATCHES` horizontal tray, `MESSAGES` conversation list with online dot, typing indicator, unread badge.
- `ChatScreen`:
  - Header: back button, partner avatar, online/typing/reconnecting status, shared interest chips, `Video Call` consent button, `More options` sheet (`Test WebSocket Reconnect (Demo)`, `Safety & Verification Details`, `Unmatch User`, `Report Safety Concern` → `reportIncident`).
  - Workspace toolbar pills (4 modes):
    1. `AI Chat (COACH)` → `_showAiWingmanDrawer`: `Interest-Based Icebreakers`, `Witty Replies` (`Insert` into composer), and `Private AI Coach Thread` Q&A (`coachController`, quick prompts, replies).
    2. `Date Planner (ITINERARY)` → `_showInteractiveDatePlannerModal`: budget slider (₹500–₹5000), date/time pickers, neighborhood chips, vibe chips, generates itinerary and sends `itinerarySnippet` card to chat. In-thread `ItineraryCard` supports `Accept Date`, `Vote Stops` (thumbs up/down per stop), `Request Refinements`, and `Open 10% Voucher` → `VoucherScreen`.
    3. `Vanish Mode (EPHEMERAL)` → toggle via toolbar or overscroll swipe-up; dark ephemeral state, TTL selector (`10s`, `30s`, `60s`), `Capture Limits` / screenshot alert banner.
    4. `VC Mode (HD CALL)` → `_showMutualVideoConsentModal` (blocked if `moderationLockProvider` locked): `Call <Name>` (`OutgoingCallScreen`) and `Simulate Incoming Call` (`IncomingCallScreen`).
  - Message actions: long-press / multi-select mode bar (`Reply` quote, `Copy Text`, `Delete` sheet → `Delete for everyone` within 15m / `Delete for me` / `Cancel` with deleted tombstones), date separators, offline/sending/delivered/read status ticks, empty state starter chips.
  - Attachments sheet (`+` button): `Send Demo Photo Snapshot`, `Suggest Public Meetup Pin`, `Propose AI Date Itinerary`, `Start Icebreaker Game`.
- `IncomingCallScreen`: caller pulse animation, `Decline`, `Accept Call` → `VideoCallScreen`.
- `OutgoingCallScreen`: pulsing call UI, `Mute`, `Speaker`, `End Call`, auto-connects after 2.5s → `VideoCallScreen`.
- `VideoCallScreen`: Mutual Call Consent modal (`Decline` / `Accept & Connect`), Ringing screen, Connected call screen (remote camera-off fallback, duration timer, `TFLite 2s Frame Scan` badge, self PiP, controls: `Mute`, `Video On/Off`, `Speaker`, `Flip Camera`, `Report & Disconnect`, `End Call`, and `Simulate NSFW Lock`), `Terminated by AI Moderation` screen → `Return to Chat`.

### F. Games (`lib/features/games/`) — 5 screens
- `GamesLobbyScreen` (`/games`): `With a Match` vs `Solo Mode` selector + match chip selector, launches 4 games:
  1. `ThisOrThatGameScreen`: `"This or That"` ("Beach" vs "Mountains" escape cards, `Locked in`, reveal screen, `"See your opening"` posts icebreaker message to chat and opens `ChatScreen`).
  2. `TwoTruthsGameScreen`: 3 rounds × 3 statements, guess the lie, instant reveal explanation, scorecard modal with `Share Result to Chat`.
  3. `CompatibilityTriviaScreen`: 5 multi-choice questions with vibe categories, `% Vibe Match` modal with `Post Scorecard to Chat`.
  4. `WouldYouRatherScreen`: 5 dilemmas with community `%` split reveal, scorecard modal with `Post Answers to Match Chat`.

### G. Companions Marketplace & Safety (`lib/features/companions/`) — 3 screens + 2 widgets
- `CompanionMarketplaceScreen` (`/companions`): AppBar with `Companion KYC Verification` (`/companion-kyc`) & `Filter Options` bottom sheet (max hourly rate, language, min rating, reset), `SafetyHudWidget`, search bar, category chips (`All`, `Gallery & Arts`, `Tech Conference`, `Queer Social`, `Theater`, `Formal Dinner`), Escrow explainer banner, companion cards (`name`, `age`, verified badge, `tagLine`, rating & reviewCount, specialties, languages, `₹rate/hr`).
- `CompanionDetailScreen`: Hero photo, rating/100% Escrow/ID Verified stat cards, spoken languages, bio, event specialties, verified client reviews, bottom `Book Platonic Escrow` CTA.
- `CompanionBookingFlowScreen`:
  1. Companion summary header
  2. Event Category dropdown (`Gallery & Arts`, `Tech Conference`, `Queer Social`, `Theater & Arts`, `Formal Dinner`, `City Tour`)
  3. Date & Start Time pickers
  4. Duration slider (`1–6 hours`)
  5. Public Venue selection + coordinates / GPS geofence verified space card (4 preset public venues)
  6. `Safety Escrow Breakdown` (rate × hours, waived fee, total held in escrow, demo notice)
  7. Confirmation view: Booking ID, QR Pass + 4-digit Check-in OTP (`7492`), `On-Site Arrival Check-in` (OTP input + `Scan Demo QR` shortcut + `Verify Arrival & Activate Safety HUD`).
- Models (`CompanionBooking`): `BookingState` (`pendingConfirmation`, `confirmed`, `inProgress`, `completed`, `cancelled`, `sosTriggered`), `EscrowStatus` (`heldInEscrow`, `releasedToCompanion`, `refunded`).
- `SafetyHudWidget` & `showSosConfirmationDialog`: Persistent booking banner with SOS confirmation modal & end/dismiss booking controls.

### H. Date Planner & Vouchers (`lib/features/date_planner/`) — 3 screens
- `DatePlannerScreen` (`/date-planner`): AI Planner hero card, `Max Budget Limit` slider (`₹500–₹5,000`), `Neighborhood` dropdown (6 presets), `Vibe` chips (`Romantic`, `Casual`, `Adventure`, `Foodie`, `Relaxed`), `Dietary Preference` (`Any`, `Vegetarian`, `Vegan`, `Halal`, `Jain`), `Generate Date Plan` → `ItineraryDetailScreen`.
- `ItineraryDetailScreen`: Plan summary header (Estimated Total vs Budget Ceiling), Chronological Itinerary Timeline cards (`STOP n`, time slot, duration, venue, activity, partner venue badge, cost), `10% Instant Partner Bill Discount` CTA → `VoucherScreen`, and `Share Itinerary to Match Chat` button (AppBar + bottom button).
- `VoucherScreen`: `Digital Partner Voucher` card, QR graphic, voucher code pill (`DATE2-PARTNER-7892X` or generated), valid partner venues, status (`READY TO SCAN` / `REDEEMED`), `Redeem 10% Partner Voucher` button saving `₹(10%)` Demo discount.

### I. Profile (`lib/features/profile/`) — 3 screens
- `ProfileScreen` (`/profile`): Settings gear (`/settings`), avatar with verified badge, name + age + pronouns chip + `Sex • Gender`, `Identity Assurance` verification status chip (tappable to `/security-check`), `Edit Personal Information & Preferences` → `PersonalInfoScreen`, `About Me` & `Interests & Passions` cards, shortcuts (`Companion Marketplace & Escrow`, `AI Date Planner`, `Subscription Plans`, etc.).
- `EditProfileScreen`: Display Name, Age, Custom Pronouns, Gender Identity dropdown, Sexual Orientation dropdown, Connection Intent dropdown, Short Bio, Save Changes.
- `PersonalInfoScreen` (`/profile/personal-info`): Real-time Profile Completion meter (`0–100%`), First Name, Bio (280 chars), `Sex` (4-option selector: `Male`, `Female`, `Trans`, `Others` + visibility toggle), `Match Sex Preferences` (multi-select 4 options), Age Range sliders, Max Distance slider, Searchable 8-category Interests (`min 3`).

### J. Settings (`lib/features/settings/`) — 6 screens
- `SettingsScreen` (`/settings`): Links to `Biometric Identity Assurance` (`/security-check`), `Privacy & Incognito Shield` (`/privacy-settings`), `Subscription Plans` (`/subscriptions`), `Billing Ledger & UPI Mandates` (`/billing`), `Push Notifications`, `Help & 24/7 Safety Hotline`, `About Date²`, `Terms of Service`, `Privacy Policy`, `Log Out of Date²`.
- `PrivacySettingsScreen` (`/privacy-settings`): `Incognito Privacy Shield` switch, `Volatile Biometric Memory Guarantee`, `Real-time Video Stream Safety` disclosure.
- `NotificationsScreen`: Notification list cards (mark unread vs read styling).
- `HelpSupportScreen`: `24/7 Emergency Trust & Safety` call button, 4 FAQs (`Companion Escrow`, `Biometrics`, `Mutual Video Consent`, `Cancel AutoPay`), Support Contact Form.
- `AboutAppScreen`: Logo, tagline, Version 1.0.0, 4 inclusive value pillars, copyright.
- `LegalScreens` (`TermsScreen`, `PrivacyPolicyScreen`): 5 Terms sections, 4 Privacy Policy sections.

### K. Subscription & Billing (`lib/features/subscription/`) — 3 screens
- `SubscriptionPricingScreen` (`/subscriptions`): `Current Status` badge (`FREE TIER`, `BASIC MEMBER`, `PRO MEMBER`), 3 plans (`Free Plan` ₹0, `Basic Plan` ₹50/mo, `Pro Plan` ₹100/mo — Recommended) with Checkout Bottom Sheet (`Google Pay`, `PhonePe`, `Paytm / Any UPI`, `Enable UPI AutoPay Mandate` toggle), and 3 `One-Time Micro-Unlocks` (`Single AI Date Plan Unlock` ₹29, `1-Hour Profile Super Boost` ₹29, `Incognito Rewind Pass` ₹49) → opens `PaymentConfirmationScreen`. Billing Ledger icon in AppBar → `/billing`.
- `BillingLedgerScreen` (`/billing`): `48-Hour Renewal Grace Period Active (Demo)` banner with `Resolve` / `Simulate` demo toggle, Active Subscription card with renewal date & `Cancel Mandate` button on active `UPI AutoPay` mandate, `Payment History Ledger` list (`description`, `date`, `method`, `transactionId`, `amount`, `status`).
- `PaymentConfirmationScreen`: Receipt card (`Item/Plan`, `Amount Paid`, `Method`, `Transaction ID`, `Status`), `View Billing Ledger & Mandates` → `/billing`, `Return to Home`.

### L. Verification (`lib/features/verification/`) — 5 screens
- `SecurityCheckIntroScreen` (`/security-check`): Intro & step preview → `BiometricVerificationScreen`.
- `BiometricVerificationScreen` (`/face-scan`): Live camera / web MediaPipe face scanner bridge, liveness state machine challenges, retry/interruption handling, captures volatile in-memory bytes, calls verification service → `VerificationResultScreen`.
- `GovernmentIdVerificationScreen` (`/gov-id`): 5 stages (`countrySelection`, `documentSelection` with `India`/`Aadhaar`/`Passport`/etc., `documentCapture` front/back camera or file + PDF support, `qualityGuidance` via `DocumentQualityAnalyzer`, `reviewAndSubmit` with consent checkbox + `secureWipe()`, `statusResult` with pending refresh / retry / verified → onboarding).
- `VerificationResultScreen`: Verified / Pending / Processing / Retry Required / Rejected / Failed states with retake & next navigation.
- `CompanionKycScreen` (`/companion-kyc`): 4-step wizard + result (`Intro`, `Government ID` country/type/legal name/doc number/front+back capture, `Live Biometric Selfie` via `BiometricVerificationScreen(isCompanionFlow: true)`, `Review & Submit` with police clearance checkbox, `Result` with `approved`/`pendingVerification`/`rejected` including `APPROVE`/`REJECT` prefix test hooks).

---

## 3. Flutter Summary Count
- **Total feature screens/flows under `lib/features/`**: **52+ UI screens** (including 11 onboarding screen files, 6 settings screens, 5 verification screens, 5 chat/call screens, 5 game screens, 3 companion screens + 2 widgets, 3 date planner screens, 3 profile screens, 3 subscription screens, 2 home screens, 1 discover screen + 4 interactive sheets/dialogs, 6 auth screens).
