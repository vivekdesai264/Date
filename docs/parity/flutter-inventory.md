# Date² Flutter Reference Inventory (Stage 0)

Reference repo: `https://github.com/firdausmujawar026-cmyk/date2` (read-only clone at `$env:TEMP\date2-flutter-ref` / `D:\Projects\Intership Project\date-app-ref`).

---

## 1. Navigation & Global Shell
- **Hub (`lib/core/widgets/main_navigation_screen.dart`)**:
  - 5 primary tabs:
    1. **Feed (`index 0`)** → `HomeFeedScreen` (social posts, stories rail, sub-tabs, Moments, Chat shortcut with `9+` badge).
    2. **Stream (`index 1`)** → `GamesLobbyScreen` (4 icebreaker games, Solo vs Match mode).
    3. **Center Action FAB** → Quick Actions sheet (`Break the Ice ("This or That")`, `AI Budget Date Planner`).
    4. **Match (`index 2`)** → `DiscoverScreen` (swipe card deck, Active Friends Rail, Quick Module chips for Companions / Date Planner / Plans, Incognito Privacy Shield).
    5. **Profile (`index 4`)** → `ProfileScreen` (profile overview, Edit Profile, Personal Info, shortcuts to Companions / Planner / Plans / Settings).
  - **Chat (`index 3` in `IndexedStack`)**: `MatchesScreen` opened from Feed top bar Chat icon or post-match/game/planner navigation.
- **Persistent HUD**: `SafetyHudWidget` displayed across `MainNavigationScreen`, `HomeDashboardScreen`, and `CompanionMarketplaceScreen` when a booking is active (`confirmed`, `inProgress`, `completed`, `sosTriggered`), with live GPS telemetry timestamp, OTP display, `SOS` dialog trigger, `End Booking`, and `Dismiss`.

---

## 2. Screen Inventory (52 Screens under `lib/features/`)

### Auth (`lib/features/auth/`) — 6 screens
1. `SplashScreen` (`/`) — session hydration + gate routing via `AppRouter.resolveNextRequiredScreen`.
2. `WelcomeScreen` (`/welcome`) — hero landing (`Get Started`, `Sign In`).
3. `SignUpScreen` (`/signup`) — email/username, password, confirm password, terms → `/email-otp`.
4. `LoginScreen` (`/login`) — email/username + password, `Forgot Password`, `Sign Up`, gate-based routing.
5. `ForgotPasswordScreen` (`/forgot-password`) — email → OTP reset.
6. `OtpVerificationScreen` (`/email-otp`) + `PasswordResetScreen` — 6-digit OTP verification, resend timer, password reset.

### Onboarding (`lib/features/onboarding/`) — 11 screens
7. `WelcomeScreen` (inside flow step 0)
8. `OnboardingFlowScreen` (`/personal-info`) — 7-step flow wrapped in `VerificationRouteGuard(AuthFlowStep.personalInfo)`.
9. `BasicProfileScreen` (step 1) — avatar upload/preset, First Name, DOB (18+ validation + 3-box day/month/year UI), Bio (`maxBioLength`).
10. `GenderIdentityScreen` (step 2) — `Woman`, `Man`, `Non-binary`, `Transgender`, `Genderfluid`, `Agender`, `Prefer to self-describe` (custom input), `Prefer not to say`, `Show gender on profile` switch.
11. `PronounsScreen` (step 3) — `She/Her`, `He/Him`, `They/Them`, `Custom pronouns` expandable input (40 chars).
12. `SexualOrientationScreen` (step 4) — `Straight`, `Gay`, `Lesbian`, `Bisexual`, `Pansexual`, `Asexual`, `Queer`, `Questioning`, `Prefer to self-describe` (custom input), `Prefer not to say`.
13. `ConnectionPreferencesScreen` (step 5) — multi-select (`Dating`, `Long-term relationship`, `Casual dating`, `Platonic friendship`, `Social companionship`).
14. `InterestsSelectionScreen` (`/interests-selection`) — 8 categories (`Food & Cafes`, `Music`, `Movies`, `Gaming`, `Travel`, `Outdoors`, `Sports`, `Art`), search bar, category chips, min 3 required.
15. `MatchingPreferencesScreen` (`/matching-preferences`) — 4-option `Sex` filter (`Male`, `Female`, `Trans`, `Others`), `Maximum Distance` (5–100 km), `Age Preference` (18–65), `Connection Intent`.
16. `ReviewProfileScreen` (step 6) — profile completion %, summary cards with inline step editing, links to interests/matching preferences.
17. `ProfileCompletionSuccessScreen` (step 7) — celebration, summary snapshot, `Begin Discovering Connections` → Home, `Edit Answers or Reset Onboarding`.

### Home & Feed (`lib/features/home/`) — 2 screens
18. `HomeFeedScreen` — top bar (logo, Search modal, Moments gallery indicator, Chat `9+`), `Stories` horizontal rail (`Your Story +`, `LIVE` badge, full-screen `StoryViewer` sheet), sub-tabs (`For you`, `Following`, `Clips`), post cards (author ring, `Follow`/`Following`, `More` menu [`Save Post`, `Share to Chat`, `Report Post`], hashtags, double-tap/heart Like, `Comments` bottom sheet, share count, Reply pill).
19. `HomeDashboardScreen` — Top header (Notifications bell, Profile avatar), `SafetyHudWidget`, greeting, `ActiveFriendsRail`, `Featured Discovery` card, `Matches` tray, `AI Date Planner` promo card, `Messages` preview, `Companion Marketplace` promo card, `Identity Assurance` verification status card, `Subscription Preview` card.

### Discovery & Match (`lib/features/discovery/`) — 1 screen + 4 interactive widgets
20. `DiscoverScreen` — top bar (`Nearby (km)` / `Incognito` pill, `IncognitoPrivacyShieldSheet`, `Matching Preferences`, `Profile`), `ActiveFriendsRail` (`Online Only` toggle, friend quick sheet with Chat / Game / Date Plan), Quick Module chips (`Companions`, `AI Date Planner`, `Plans & Boosts`), `SwipeableCard` stack (drag left/right/up, multi-photo tap & dots, `VERIFIED FACE SCAN`, `% VIBE`, shared interest chips, Info → `ProfileDetailSheet`), bottom bar (`Undo`, `Pass`, `Superlike`, `Like`), `MatchCelebrationDialog` (`You` + partner avatars, `%`, `Break the ice` → `ThisOrThatGameScreen`, `I'll risk saying hi` → `ChatScreen`).

### Chat & Calls (`lib/features/chat/`) — 5 screens
21. `MatchesScreen` (`/chats`) — Search matched connections, Safety shield toast, `NEW MATCHES` horizontal row, `MESSAGES` list (online dot, typing indicator, unread badge).
22. `ChatScreen` — Header (shared interest pills, `Video Call`, `More options` [`Test WebSocket Reconnect`, `Safety Details`, `Unmatch User`, `Report Safety Concern`]); 4 Workspace toolbar pills (`AI Chat` w/ icebreakers, witty replies & Private AI Coach Q&A; `Date Planner` modal → in-thread `ItineraryCard` w/ Accept Date, Vote Stops, Request Refinements, Open 10% Voucher; `Vanish Mode` w/ TTL `10s/30s/60s` + Capture Limits alert + swipe-up activation; `VC Mode` w/ moderation lock); message multi-select mode (`Reply`, `Copy Text`, `Delete for everyone` [<15m] / `Delete for me` with tombstones); `+` Attachments sheet (`Demo Photo Snapshot`, `Public Meetup Pin`, `Propose AI Date Itinerary`, `Start Icebreaker Game`).
23. `IncomingCallScreen` — caller pulse animation, `Decline`, `Accept Call` → `VideoCallScreen`.
24. `OutgoingCallScreen` — calling pulse animation, `Mute`, `Speaker`, `End Call`, auto-connect → `VideoCallScreen`.
25. `VideoCallScreen` — `Mutual Call Consent` dialog, Ringing state, Connected call (`TFLite 2s Frame Scan` badge, camera-off fallback, self PiP, `Mute`, `Video On/Off`, `Speaker`, `Flip Camera`, `Report & Disconnect`, `End Call`, `Simulate NSFW Lock`), `Terminated by AI Moderation` lock screen.

### Games (`lib/features/games/`) — 5 screens
26. `GamesLobbyScreen` (`/games`) — `With a Match` vs `Solo Mode` toggle, match selector strip, launches 4 games:
27. `ThisOrThatGameScreen` — Beach vs Mountains dilemma cards, reveal screen ("They answered"), posts opener to chat.
28. `TwoTruthsGameScreen` — 3 rounds × 3 statements, lie reveal, `%` scorecard, `Share Result to Chat`.
29. `CompatibilityTriviaScreen` — 5 multi-choice questions with vibe categories, `% Vibe Match` modal, `Post Scorecard to Chat`.
30. `WouldYouRatherScreen` — 5 dilemmas with community `%` consensus split reveal, `Post Answers to Match Chat`.

### Companions & Safety (`lib/features/companions/`) — 3 screens + 2 widgets
31. `CompanionMarketplaceScreen` (`/companions`) — `SafetyHudWidget`, AppBar links (`Companion KYC Verification`, `Filter Options` sheet [max rate, language, min rating, reset]), search bar, category chips (`All`, `Gallery & Arts`, `Tech Conference`, `Queer Social`, `Theater`, `Formal Dinner`), escrow explainer banner, companion cards (`name`, `age`, `tagLine`, `rating`, `reviewCount`, `specialties`, `hourlyRate`).
32. `CompanionDetailScreen` — Hero photo, rating / `100% Escrow` / `ID Verified` stat cards, languages, bio, specialties, verified client reviews, sticky bottom `Book Platonic Escrow`.
33. `CompanionBookingFlowScreen` — Event category dropdown, Date & Time pickers, Duration slider (`1–6h`), Public Venue map/geofence preview & dropdown, `Safety Escrow Breakdown`, confirmation screen with Booking ID, QR Pass, 4-digit OTP (`7492`), arrival OTP/QR verification → activates `SafetyHudWidget` & SOS (`showSosConfirmationDialog`).

### Date Planner & Vouchers (`lib/features/date_planner/`) — 3 screens
34. `DatePlannerScreen` (`/date-planner`) — Budget slider (`₹500–₹5,000`), Neighborhood dropdown (6 presets), Vibe chips, Dietary chips (`Any`, `Vegetarian`, `Vegan`, `Halal`, `Jain`), `Generate Date Plan`.
35. `ItineraryDetailScreen` — Estimated Total vs Budget Ceiling summary, chronological stops (`STOP n`, time, duration, venue, partner discount badge, cost), `10% Instant Partner Bill Discount` CTA → `VoucherScreen`, `Share Itinerary to Match Chat`.
36. `VoucherScreen` — `Digital Partner Voucher` card, QR graphic, voucher code pill, valid partner venues, status (`READY TO SCAN` / `REDEEMED`), `Redeem 10% Partner Voucher`.

### Profile (`lib/features/profile/`) — 3 screens
37. `ProfileScreen` (`/profile`) — Settings button, avatar + verified badge, Name/Age/Pronouns/Sex/Gender, `Identity Assurance` verification chip, `Edit Personal Information & Preferences`, `About Me`, `Interests & Passions`, module shortcuts.
38. `EditProfileScreen` — Display Name, Age, Custom Pronouns, Gender Identity dropdown, Sexual Orientation dropdown, Connection Intent dropdown, Short Bio, Save.
39. `PersonalInfoScreen` (`/profile/personal-info`) — Profile Completion %, First Name, Bio (280 chars), Sex (`Male`, `Female`, `Trans`, `Others` + visibility switch), Match Sex Preferences (4 options), Age Range & Distance sliders, searchable 8-category Interests (min 3).

### Settings (`lib/features/settings/`) — 6 screens
40. `SettingsScreen` (`/settings`) — links to Security Check, Privacy, Subscription Plans, Billing Ledger, Notifications, Help, About, Terms, Privacy Policy, Log Out.
41. `PrivacySettingsScreen` (`/privacy-settings`) — `Incognito Privacy Shield` switch, Volatile Biometric Memory Guarantee, Real-Time Video Stream Safety disclosure.
42. `NotificationsScreen` — Notification cards.
43. `HelpSupportScreen` — 24/7 Emergency Trust & Safety call card, 4 FAQs, Contact Support form.
44. `AboutAppScreen` — Logo, tagline, Version 1.0.0, 4 value pillars, copyright.
45. `LegalScreens` (`TermsScreen` + `PrivacyPolicyScreen`) — Terms of Service (5 sections) & Biometric/Data Privacy Policy (4 sections).

### Subscription & Billing (`lib/features/subscription/`) — 3 screens
46. `SubscriptionPricingScreen` (`/subscriptions`) — Current status badge (`FREE TIER`, `BASIC MEMBER`, `PRO MEMBER`), 3 tiers (`Free` ₹0, `Basic` ₹50/mo, `Pro` ₹100/mo — Recommended), Simulated UPI Checkout modal (`Google Pay`, `PhonePe`, `Paytm`, `Enable UPI AutoPay Mandate`), 3 `One-Time Micro-Unlocks` (`Single AI Date Plan Unlock` ₹29, `1-Hour Profile Super Boost` ₹29, `Incognito Rewind Pass` ₹49). Link to Billing Ledger.
47. `BillingLedgerScreen` (`/billing`) — `48-Hour Renewal Grace Period` banner + resolve/simulate toggle, Active plan status & `Cancel Mandate` button on active `UPI AutoPay` mandate, `Payment History Ledger`.
48. `PaymentConfirmationScreen` — Demo receipt (`Item/Plan`, `Amount`, `Method`, `Transaction ID`, `Status`), `View Billing Ledger & Mandates`, `Return to Home`.

### Verification (`lib/features/verification/`) — 5 screens
49. `SecurityCheckIntroScreen` (`/security-check`) — Intro & verification overview → `BiometricVerificationScreen`.
50. `BiometricVerificationScreen` (`/face-scan`) — Camera permission handling, live web/native face frame analyzer, 3 liveness challenges, volatile memory capture + teardown.
51. `GovernmentIdVerificationScreen` (`/gov-id`) — 5 stages (`countrySelection`, `documentSelection`, `documentCapture` front/back + PDF, `qualityGuidance`, `reviewAndSubmit` + consent + `secureWipe()`, `statusResult`).
52. `VerificationResultScreen` — Verified / Pending / Processing / Retry Required / Rejected / Failed states.
53. `CompanionKycScreen` (`/companion-kyc`) — 4-step wizard + Result (`Intro`, `Government ID`, `Live Biometric Selfie`, `Review & Submit` + background check checkbox, `Result` with `approved`/`pendingVerification`/`rejected`).
