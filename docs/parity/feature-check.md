# Date² Feature Parity Check (Flutter Reference vs. Web App)

- **Reference Repo**: `https://github.com/firdausmujawar026-cmyk/date2` (`$env:TEMP\date2-flutter-ref`)
- **Target Repo**: `D:\Projects\Intership Project\date` (branch `feat/feature-check` from `a125556`)
- **Policy**: ADD ONLY — remove nothing, rename nothing, change nothing else. Protected paths (`/admin/*`, `/partner/*`, `(portal)`, `middleware`, `roles`, `auth`, `/security-check/*`) remain untouched.

| Group | Item | In Flutter code? (file) | On web? (route or file) | Status | Action |
|---|---|---|---|---|---|
| 1. Authentication | Sign up and login | `lib/features/auth/presentation/screens/signup_screen.dart`, `login_screen.dart` | `/register`, `/login` (`RegisterForm.tsx`, `LoginForm.tsx`) | PRESENT | Leave untouched |
| 1. Authentication | Username availability check | `signup_screen.dart`, `auth_provider.dart` | `RegisterForm.tsx` (`authService.checkUsername`) | PRESENT | Leave untouched |
| 1. Authentication | Password strength indicator | `signup_screen.dart`, `password_reset_screen.dart` | `PasswordStrengthMeter.tsx` | PRESENT | Leave untouched |
| 1. Authentication | Six-digit email OTP screen | `otp_verification_screen.dart` | `/verify-email` (`VerifyEmailForm.tsx`, `OtpInputGroup.tsx`) | PRESENT | Leave untouched |
| 1. Authentication | Forgot password and password reset | `forgot_password_screen.dart`, `password_reset_screen.dart` | `/forgot-password`, `/reset-password` | PRESENT | Leave untouched |
| 2. Security & Verification | Biometric face scan interface | `biometric_verification_screen.dart` | `/security-check/face-scan` (`FaceScanFlow.tsx`) | PRESENT | Leave untouched (protected) |
| 2. Security & Verification | Liveness detection flow | `face_liveness_detector.dart`, `liveness_state_machine.dart` | `FaceScanFlow.tsx` | PRESENT | Leave untouched (protected) |
| 2. Security & Verification | Government ID verification | `government_id_verification_screen.dart` | `/security-check/document-verification` (`DocumentVerificationFlow.tsx`) | PRESENT | Leave untouched (protected) |
| 2. Security & Verification | Country selection | `government_id_verification_screen.dart` | `CountrySelect.tsx`, `countries.ts` | PRESENT | Leave untouched (protected) |
| 2. Security & Verification | Verified profile badge | `profile_screen.dart`, `discover_screen.dart` | `VerificationStatusBadge.tsx`, `HomeDashboard.tsx`, `ProfileViewV2.tsx` | PRESENT | Leave untouched |
| 2. Security & Verification | Companion KYC | `companion_kyc_screen.dart` (4-step wizard) | `/security-check/companion-kyc` (static overview only) | PARTIAL | Keep `/security-check/*` untouched; add full interactive Companion KYC wizard at `/companions/kyc` |
| 3. Onboarding | Basic personal information and bio | `basic_profile_screen.dart` | `/onboarding/personal-info` (`PersonalInfoOnboarding.tsx`) | PRESENT | Leave existing fields intact |
| 3. Onboarding | Gender identity | `gender_identity_screen.dart` | Not in `PersonalInfoOnboarding.tsx` (only Sex options exist) | MISSING | Add Gender Identity picker (+ custom self-describe) additively to Step 1 |
| 3. Onboarding | Pronouns | `pronouns_screen.dart` | `PersonalInfoOnboarding.tsx` (4 fixed pills, no custom input) | PARTIAL | Add custom pronouns input option additively |
| 3. Onboarding | Sexual orientation | `sexual_orientation_screen.dart` | `PersonalInfoOnboarding.tsx` Step 2 (6 presets) | PARTIAL | Add remaining Flutter presets (`Asexual`, `Questioning`, `Self-describe`, `Prefer not to say`) |
| 3. Onboarding | Relationship preferences | `connection_preferences_screen.dart`, `matching_preferences_screen.dart` | `PersonalInfoOnboarding.tsx` Step 2 (3 options) | PARTIAL | Add `Casual dating`, `Platonic friendship`, `Social companionship` options |
| 3. Onboarding | Interests and hobbies | `interests_selection_screen.dart` | `PersonalInfoOnboarding.tsx` Step 3 | PRESENT | Leave intact |
| 3. Onboarding | Preferred matching age range | `matching_preferences_screen.dart` | `PersonalInfoOnboarding.tsx` Step 2 | PRESENT | Leave intact |
| 3. Onboarding | Profile review and completion | `review_profile_screen.dart`, `profile_completion_success_screen.dart` | `PersonalInfoOnboarding.tsx` Step 4 draft + `/onboarding/complete` | PARTIAL | Add inline section-jump edit links & completion progress meter to Step 4 review |
| 4. Social Feed | Stories (24h expiring + creator + viewer) | `home_feed_screen.dart` | Not on web | MISSING | Add Stories strip, creator & 24h expiry in `/feed` |
| 4. Social Feed | Active friends | `active_friends_rail.dart` | Not on web | MISSING | Add Active Friends rail in `/feed` |
| 4. Social Feed | Community posts | `home_feed_screen.dart` | Not on web | MISSING | Add `/feed` community posts (tabs, create, like, comment, bookmark, report, share to chat) |
| 4. Social Feed | Home feed navigation | `main_navigation_screen.dart` (Tab 0: Feed) | Not in `AppShellV2.tsx` | MISSING | Add `Feed` (`/feed`) entry in `AppShellV2.tsx` |
| 5. Dating & Matchmaking | Swipe-based profile discovery | `discover_screen.dart`, `swipeable_card.dart` | `/home` (`HomeDashboard.tsx` has buttons only; `MatchSection.tsx` has drag) | PARTIAL | Add pointer drag swipe + Left/Right keyboard navigation in `HomeDashboard.tsx` |
| 5. Dating & Matchmaking | Profile cards and photos | `swipeable_card.dart`, `profile_detail_sheet.dart` | `HomeDashboard.tsx`, `ExploreViewV2.tsx` | PRESENT | Leave intact |
| 5. Dating & Matchmaking | Compatibility percentage | `discovery_profile.dart` (`matchPercentage`) | `HomeDashboard.tsx` (`compatibilityScore`) | PRESENT | Leave intact |
| 5. Dating & Matchmaking | Distance and shared interests | `discover_screen.dart` | `HomeDashboard.tsx`, `ExploreViewV2.tsx` | PRESENT | Leave intact |
| 5. Dating & Matchmaking | Match celebration screen | `match_celebration_dialog.dart` | `HomeDashboard.tsx` (`You two clicked.`) | PRESENT | Leave intact |
| 5. Dating & Matchmaking | "Message or continue swiping" choice | `match_celebration_dialog.dart` | `HomeDashboard.tsx` (`Start chat` / `Keep discovering`) | PRESENT | Leave intact |
| 6. Chat | Matches and conversation list | `matches_screen.dart` | `/chats` (`ChatsViewV2.tsx`) | PRESENT | Leave intact |
| 6. Chat | Individual chat workspace | `chat_screen.dart` | `/chats` (`ChatsViewV2.tsx`) | PRESENT | Leave intact |
| 6. Chat | AI conversation coach (only from Tools menu) | `chat_screen.dart` (Mode A drawer) | `AiCoachPanel.tsx` exists, not wired into `ChatsViewV2.tsx` Tools | PARTIAL | Add `"AI Coach"` option inside `ChatsViewV2.tsx` Tools sheet rendering `AiCoachPanel` |
| 6. Chat | Vanish mode (scoped to chat container) | `chat_screen.dart` (Mode C) | `ChatsViewV2.tsx` (`data-vanish` on `<section>`) | PRESENT | Leave intact |
| 6. Chat | Verified user indicators | `chat_screen.dart`, `matches_screen.dart` | Not shown in `ChatsViewV2.tsx` | MISSING | Add `verified?: boolean` to `ChatParticipant` and badge in `ChatsViewV2.tsx` |
| 6. Chat | Shared interests | `chat_screen.dart` | `ChatsViewV2.tsx` (`partnerInterests`, `KEEP IT GOING`) | PRESENT | Leave intact |
| 7. Games | Games lobby | `games_lobby_screen.dart` | `/icebreakers` (`IcebreakersViewV2.tsx`), `/games` | PRESENT | Leave intact |
| 7. Games | Game mode selection | `games_lobby_screen.dart` (Solo / With a Match) | `IcebreakersViewV2.tsx` (`Solo` vs `Match`) | PRESENT | Leave intact |
| 7. Games | This or That mini-game | `this_or_that_game_screen.dart` | `IcebreakersViewV2.tsx` (`THIS_OR_THAT_QUESTIONS_V2`) | PRESENT | Leave intact |
| 7. Games | Interactive icebreakers | `two_truths_game_screen.dart`, `would_you_rather_screen.dart`, `compatibility_trivia_screen.dart` | `IcebreakersViewV2.tsx` (4 games + featured prompts) | PRESENT | Leave intact |
| 8. AI Date Planner | Budget-based planning interface | `date_planner_screen.dart` | `/date-planner` (`DatePlannerViewV2.tsx`) | PRESENT | Leave intact |
| 8. AI Date Planner | Multi-stop itinerary | `itinerary_detail_screen.dart` | `DatePlannerViewV2.tsx`, inline voting in `ChatsViewV2.tsx` | PRESENT | Leave intact |
| 8. AI Date Planner | Dedicated planning screen reachable from chat | `chat_screen.dart` -> `DatePlannerScreen` | `ChatsViewV2.tsx` Tools menu -> `/date-planner` | PRESENT | Leave intact |
| 9. Profile & Settings | Profile overview | `profile_screen.dart` | `/profile` (`ProfileViewV2.tsx`) | PRESENT | Leave intact |
| 9. Profile & Settings | Edit personal information | `personal_info_screen.dart` | `ProfileViewV2.tsx` | PRESENT | Leave existing fields intact |
| 9. Profile & Settings | Inclusive profile editor | `edit_profile_screen.dart` | `ProfileViewV2.tsx` (missing Gender Identity & custom pronouns input) | PARTIAL | Add Gender Identity + custom pronouns option additively to `ProfileViewV2.tsx` |
| 9. Profile & Settings | Privacy controls | `privacy_settings_screen.dart` | `/privacy` (`PrivacySettingsViewV2.tsx`) | PRESENT | Leave intact |
| 9. Profile & Settings | Account preferences (Notifications, Help, About, Terms, Privacy Policy) | `settings_screen.dart`, `notifications_screen.dart`, `help_support_screen.dart`, `about_app_screen.dart`, `legal_screens.dart` | `/profile/settings` (`SettingsV2Screen.tsx`, only privacy toggles; `/notifications`, `/help`, `/about`, `/terms`, `/privacy-policy` missing) | PARTIAL / MISSING | Add `/notifications`, `/help`, `/about`, `/terms`, `/privacy-policy` & link them in `SettingsV2Screen.tsx` + link Settings in `ProfileAccountMenu.tsx` |
| 9. Profile & Settings | Dedicated subscription module | `subscription_pricing_screen.dart` | `/plans` (`PlansViewV2.tsx`) | PRESENT | Keep existing module intact |
| 10. Additional | Companion marketplace (list, detail, booking, OTP/QR check-in) | `companion_marketplace_screen.dart`, `companion_detail_screen.dart`, `companion_booking_flow_screen.dart`, `safety_hud_widget.dart`, `sos_dialog.dart` | `CompanionMarketplaceSection.tsx` detached; no `/companions*` routes | PARTIAL / MISSING | Add `/companions`, `/companions/[id]`, `/companions/[id]/book`, `/companions/kyc` + `Companions` entry in `AppShellV2.tsx` |
| 10. Additional | Subscription pricing screen | `subscription_pricing_screen.dart` | `/plans` (`PlansViewV2.tsx`, no simulated checkout / confirmation receipt) | PARTIAL | Add Demo UPI Checkout modal & Payment Confirmation receipt in `PlansViewV2.tsx` |
| 10. Additional | Billing history & UPI mandate controls | `billing_ledger_screen.dart` | `PlansViewV2.tsx` (read-only history; no AutoPay cancel or 48h grace alert demo) | PARTIAL | Add AutoPay mandate toggle/cancel & 48h grace alert demo in `PlansViewV2.tsx` / `billing.ts` |
| 10. Additional | Reply to messages | `chat_screen.dart`, `chat_message.dart` | Not in `ChatsViewV2.tsx` | MISSING | Add reply quote selection, preview banner & bubble quote in `ChatsViewV2.tsx` |
| 10. Additional | Delete for me & delete for everyone | `chat_screen.dart`, `chat_service.dart` | Not in `ChatsViewV2.tsx` | MISSING | Add message multi-select & Delete for me / everyone (15m tombstone) in `ChatsViewV2.tsx` |
| 10. Additional | Typing indicators and read receipts | `chat_service.dart`, `chat_screen.dart` | `mockChatService.ts` emits events, `ChatsViewV2.tsx` ignores `typing`/`read` | PARTIAL | Render live typing indicator & read receipt state in `ChatsViewV2.tsx` |
| 10. Additional | Disappearing messages (configurable TTL) | `chat_screen.dart` (`_vanishTtlSeconds`) | `ChatsViewV2.tsx` (fixed Vanish on/off, no TTL timer) | PARTIAL | Add TTL selector (`10s` / `30s` / `60s`) & auto-expiry countdown in Vanish Mode |
| 10. Additional | Date itinerary and game scorecard sharing | `itinerary_detail_screen.dart`, `chat_screen.dart` | `DatePlannerViewV2.tsx`, `IcebreakersViewV2.tsx`, `ChatsViewV2.tsx` | PRESENT | Leave intact |
| 10. Additional | Date planner 10% partner voucher screen | `voucher_screen.dart` | Not on web | MISSING | Add `/vouchers` (`Demo, not redeemable`) linked from confirmed plan in `DatePlannerViewV2.tsx` |
| 10. Additional | Video call consent flow | `chat_screen.dart` (`requestVideoConsent`) | `mockChatService.sendVcRequest` exists; `ChatsViewV2.tsx` jumps directly | PARTIAL | Add Mutual Video Call Consent confirmation dialog in `ChatsViewV2.tsx` before entering `/video-call` |
| 10. Additional | Keyword-based chat moderation | `chat_service.dart` (`_flaggedKeywords`) | Not in `ChatsViewV2.tsx` / `mockChatService.ts` | MISSING | Add keyword moderation check redacting flagged content in chat |
| 10. Additional | Incident reporting | `chat_service.dart` (`reportIncident`) | `VideoCallViewV2.tsx` only; missing in `ChatsViewV2.tsx` | PARTIAL | Add `"Report Incident"` dialog in `ChatsViewV2.tsx` Tools sheet persisted via `addSafetyReportV2` |
| 10. Additional | Verification-based navigation guards | `app_router.dart` (`VerificationRouteGuard`) | `ClientRouteGuard.tsx` + `OnboardingGuard.tsx` (demo-permissive) | PRESENT | Keep existing auth/guard files untouched |
