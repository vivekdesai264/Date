# Date² Feature Parity Check — Final Statuses

- **Reference Repo**: `https://github.com/firdausmujawar026-cmyk/date2` (`$env:TEMP\date2-flutter-ref`)
- **Target Repo**: `D:\Projects\Intership Project\date` (branch `feat/feature-check` from `a125556`)
- **Policy**: ADD ONLY — nothing removed, nothing renamed, protected paths untouched.

| Group | Item | In Flutter code? (file) | On web? (route or file) | Initial Status | Final Status | Notes |
|---|---|---|---|---|---|---|
| 1. Authentication | Sign up and login | `signup_screen.dart`, `login_screen.dart` | `/register`, `/login` | PRESENT | PRESENT | Left untouched |
| 1. Authentication | Username availability check | `signup_screen.dart` | `RegisterForm.tsx` | PRESENT | PRESENT | Left untouched |
| 1. Authentication | Password strength indicator | `signup_screen.dart` | `PasswordStrengthMeter.tsx` | PRESENT | PRESENT | Left untouched |
| 1. Authentication | Six-digit email OTP screen | `otp_verification_screen.dart` | `/verify-email` | PRESENT | PRESENT | Left untouched |
| 1. Authentication | Forgot password and password reset | `forgot_password_screen.dart`, `password_reset_screen.dart` | `/forgot-password`, `/reset-password` | PRESENT | PRESENT | Left untouched |
| 2. Security & Verification | Biometric face scan interface | `biometric_verification_screen.dart` | `/security-check/face-scan` | PRESENT | PRESENT | Left untouched (protected) |
| 2. Security & Verification | Liveness detection flow | `face_liveness_detector.dart` | `FaceScanFlow.tsx` | PRESENT | PRESENT | Left untouched (protected) |
| 2. Security & Verification | Government ID verification | `government_id_verification_screen.dart` | `/security-check/document-verification` | PRESENT | PRESENT | Left untouched (protected) |
| 2. Security & Verification | Country selection | `government_id_verification_screen.dart` | `CountrySelect.tsx` | PRESENT | PRESENT | Left untouched (protected) |
| 2. Security & Verification | Verified profile badge | `profile_screen.dart`, `discover_screen.dart` | `VerificationStatusBadge.tsx`, `HomeDashboard.tsx`, `ProfileViewV2.tsx` | PRESENT | PRESENT | Left untouched |
| 2. Security & Verification | Companion KYC | `companion_kyc_screen.dart` | `/security-check/companion-kyc` (untouched) + `/companions/kyc` | PARTIAL | PRESENT (Demo) | Kept `/security-check/*` untouched; added interactive 4-step Companion KYC wizard at `/companions/kyc` |
| 3. Onboarding | Basic personal information and bio | `basic_profile_screen.dart` | `PersonalInfoOnboarding.tsx` | PRESENT | PRESENT | Preserved |
| 3. Onboarding | Gender identity | `gender_identity_screen.dart` | `PersonalInfoOnboarding.tsx` Step 1 | MISSING | PRESENT | Added Gender Identity selector + custom input |
| 3. Onboarding | Pronouns | `pronouns_screen.dart` | `PersonalInfoOnboarding.tsx` Step 1 | PARTIAL | PRESENT | Added `Custom pronouns` option + custom input |
| 3. Onboarding | Sexual orientation | `sexual_orientation_screen.dart` | `PersonalInfoOnboarding.tsx` Step 2 | PARTIAL | PRESENT | Added `Asexual`, `Questioning`, self-describe + custom input |
| 3. Onboarding | Relationship preferences | `connection_preferences_screen.dart` | `PersonalInfoOnboarding.tsx` Step 2 | PARTIAL | PRESENT | Added multi-select relationship preferences |
| 3. Onboarding | Interests and hobbies | `interests_selection_screen.dart` | `PersonalInfoOnboarding.tsx` Step 3 | PRESENT | PRESENT | Preserved |
| 3. Onboarding | Preferred matching age range | `matching_preferences_screen.dart` | `PersonalInfoOnboarding.tsx` Step 2 | PRESENT | PRESENT | Preserved |
| 3. Onboarding | Profile review and completion | `review_profile_screen.dart`, `profile_completion_success_screen.dart` | `PersonalInfoOnboarding.tsx` Step 4 + `/onboarding/complete` | PARTIAL | PRESENT | Added completion meter + section quick-edit buttons |
| 4. Social Feed | Stories (24h expiring + viewer + creator) | `home_feed_screen.dart` | `/feed` (`FeedViewV2.tsx`, `feedService.ts`) | MISSING | PRESENT | Added 24h auto-expiring stories rail, creator & viewer |
| 4. Social Feed | Active friends | `active_friends_rail.dart` | `/feed` (`FeedViewV2.tsx`) | MISSING | PRESENT | Built from non-blocked matches with filter & chat links |
| 4. Social Feed | Community posts | `home_feed_screen.dart` | `/feed` (`FeedViewV2.tsx`) | MISSING | PRESENT | Tabs, create post w/ photo, like, comment, bookmark, report, share to chat |
| 4. Social Feed | Home feed navigation | `main_navigation_screen.dart` | `AppShellV2.tsx` (`/feed`) | MISSING | PRESENT | Added `Feed` to Discover rail & Mobile More drawer |
| 5. Dating & Matchmaking | Swipe-based profile discovery | `discover_screen.dart`, `swipeable_card.dart` | `/home` (`HomeDashboard.tsx`) | PARTIAL | PRESENT | Added pointer swipe drag + Left/Right keyboard navigation |
| 5. Dating & Matchmaking | Profile cards and photos | `swipeable_card.dart`, `profile_detail_sheet.dart` | `HomeDashboard.tsx`, `ExploreViewV2.tsx` | PRESENT | PRESENT | Preserved |
| 5. Dating & Matchmaking | Compatibility percentage | `discovery_profile.dart` | `HomeDashboard.tsx` | PRESENT | PRESENT | Preserved |
| 5. Dating & Matchmaking | Distance and shared interests | `discover_screen.dart` | `HomeDashboard.tsx`, `ExploreViewV2.tsx` | PRESENT | PRESENT | Preserved |
| 5. Dating & Matchmaking | Match celebration screen | `match_celebration_dialog.dart` | `HomeDashboard.tsx` | PRESENT | PRESENT | Preserved |
| 5. Dating & Matchmaking | "Message or continue swiping" choice | `match_celebration_dialog.dart` | `HomeDashboard.tsx` | PRESENT | PRESENT | Preserved |
| 6. Chat | Matches and conversation list | `matches_screen.dart` | `/chats` (`ChatsViewV2.tsx`) | PRESENT | PRESENT | Preserved |
| 6. Chat | Individual chat workspace | `chat_screen.dart` | `/chats` (`ChatsViewV2.tsx`) | PRESENT | PRESENT | Preserved |
| 6. Chat | AI conversation coach (only from Tools menu) | `chat_screen.dart` | `ChatsViewV2.tsx` Tools -> `AiCoachPanel` | PARTIAL | PRESENT | Added `AI Conversation Coach` option in Chat Options modal |
| 6. Chat | Vanish mode (scoped to chat container) | `chat_screen.dart` | `ChatsViewV2.tsx` (`data-vanish` on `<section>`) | PRESENT | PRESENT | Preserved |
| 6. Chat | Verified user indicators | `chat_screen.dart` | `ChatsViewV2.tsx`, `types.ts`, `mockChatService.ts` | MISSING | PRESENT | Added `verified` field & `ShieldCheck` badge in list & header |
| 6. Chat | Shared interests | `chat_screen.dart` | `ChatsViewV2.tsx` | PRESENT | PRESENT | Preserved |
| 7. Games | Games lobby | `games_lobby_screen.dart` | `/icebreakers`, `/games` | PRESENT | PRESENT | Preserved |
| 7. Games | Game mode selection | `games_lobby_screen.dart` | `IcebreakersViewV2.tsx` | PRESENT | PRESENT | Preserved |
| 7. Games | This or That mini-game | `this_or_that_game_screen.dart` | `IcebreakersViewV2.tsx` | PRESENT | PRESENT | Preserved |
| 7. Games | Interactive icebreakers | `two_truths_game_screen.dart`, `would_you_rather_screen.dart`, `compatibility_trivia_screen.dart` | `IcebreakersViewV2.tsx` | PRESENT | PRESENT | Preserved |
| 8. AI Date Planner | Budget-based planning interface | `date_planner_screen.dart` | `/date-planner` (`DatePlannerViewV2.tsx`) | PRESENT | PRESENT | Preserved |
| 8. AI Date Planner | Multi-stop itinerary | `itinerary_detail_screen.dart` | `DatePlannerViewV2.tsx` | PRESENT | PRESENT | Preserved |
| 8. AI Date Planner | Dedicated planning screen reachable from chat | `chat_screen.dart` -> `DatePlannerScreen` | `ChatsViewV2.tsx` Tools -> `/date-planner` | PRESENT | PRESENT | Preserved |
| 9. Profile & Settings | Profile overview | `profile_screen.dart` | `/profile` (`ProfileViewV2.tsx`) | PRESENT | PRESENT | Preserved |
| 9. Profile & Settings | Edit personal information | `personal_info_screen.dart` | `ProfileViewV2.tsx` | PRESENT | PRESENT | Preserved |
| 9. Profile & Settings | Inclusive profile editor | `edit_profile_screen.dart` | `ProfileViewV2.tsx` | PARTIAL | PRESENT | Added Gender Identity & Custom Pronouns inputs |
| 9. Profile & Settings | Privacy controls | `privacy_settings_screen.dart` | `/privacy` (`PrivacySettingsViewV2.tsx`) | PRESENT | PRESENT | Preserved |
| 9. Profile & Settings | Account preferences & Settings subpages | `settings_screen.dart`, `notifications_screen.dart`, `help_support_screen.dart`, `about_app_screen.dart`, `legal_screens.dart` | `/profile/settings`, `/notifications`, `/help`, `/about`, `/terms`, `/privacy-policy` | MISSING | PRESENT | Added all 5 routes & linked from `/profile/settings` + `ProfileAccountMenu` |
| 9. Profile & Settings | Dedicated subscription module | `subscription_pricing_screen.dart` | `/plans` (`PlansViewV2.tsx`) | PRESENT | PRESENT | Preserved |
| 10. Additional | Companion marketplace (list, detail, booking, OTP/QR check-in) | `companion_marketplace_screen.dart`, `companion_detail_screen.dart`, `companion_booking_flow_screen.dart` | `/companions`, `/companions/[id]`, `/companions/[id]/book`, `/companions/kyc` | PARTIAL | PRESENT (Demo) | Built full marketplace, detail, escrow booking, OTP/QR check-in, Safety HUD, SOS |
| 10. Additional | Subscription pricing screen & checkout receipt | `subscription_pricing_screen.dart` | `/plans` (`PlansViewV2.tsx`) | PARTIAL | PRESENT (Demo) | Added Demo UPI app selection & payment confirmation receipt modal |
| 10. Additional | Billing history & AutoPay mandate / grace controls | `billing_ledger_screen.dart` | `/plans` (`PlansViewV2.tsx`, `billing.ts`) | PARTIAL | PRESENT (Demo) | Added AutoPay mandate toggle/cancel & 48h grace alert demo |
| 10. Additional | Reply to messages | `chat_screen.dart`, `chat_message.dart` | `ChatsViewV2.tsx` | MISSING | PRESENT | Added message reply trigger, composer preview & quoted bubble |
| 10. Additional | Delete for me and delete for everyone | `chat_screen.dart`, `chat_service.dart` | `ChatsViewV2.tsx`, `mockChatService.ts` | MISSING | PRESENT | Added multi-select toolbar & Delete for everyone (15m tombstone) / me |
| 10. Additional | Typing indicators and read receipts | `chat_service.dart`, `chat_screen.dart` | `ChatsViewV2.tsx` | PARTIAL | PRESENT | Wired `typing` & `read` stream events (`is typing…`, `CheckCheck`) |
| 10. Additional | Disappearing messages (configurable TTL) | `chat_screen.dart` | `ChatsViewV2.tsx` | PARTIAL | PRESENT | Added `10s / 30s / 60s` TTL selector & auto-expiration in Vanish Mode |
| 10. Additional | Date itinerary and game scorecard sharing | `itinerary_detail_screen.dart`, `chat_screen.dart` | `DatePlannerViewV2.tsx`, `IcebreakersViewV2.tsx`, `ChatsViewV2.tsx` | PRESENT | PRESENT | Preserved |
| 10. Additional | Date itinerary 10% partner voucher screen | `voucher_screen.dart` | `/vouchers` (`VouchersViewV2.tsx`) | MISSING | PRESENT (Demo) | Linked from confirmed plan in `DatePlannerViewV2.tsx` |
| 10. Additional | Video call consent flow | `chat_screen.dart` | `ChatsViewV2.tsx` | PARTIAL | PRESENT | Added Mutual Video Call Consent modal invoking `sendVcRequest` |
| 10. Additional | Keyword-based chat moderation | `chat_service.dart` | `mockChatService.ts`, `ChatsViewV2.tsx` | MISSING | PRESENT | Added `moderateChatContent` redacting flagged keywords |
| 10. Additional | Incident reporting | `chat_service.dart` | `ChatsViewV2.tsx` Tools + `VideoCallViewV2.tsx` | PARTIAL | PRESENT (Demo) | Added `Report Incident` flow inside Chat Tools saved locally |
| 10. Additional | Verification-based navigation guards | `app_router.dart` (`VerificationRouteGuard`) | `ClientRouteGuard.tsx` + `OnboardingGuard.tsx` (demo-permissive) | PRESENT | PRESENT | Existing auth/guard files kept untouched per protected rules |
