## GymApp MVP – Engineering Handoff

This document gives a new engineer enough context to safely work on the project without guessing. It assumes basic familiarity with React Native + TypeScript.

---

### 1. Project overview

- **What it is**: A mobile fitness app (Expo + React Native) that helps users:
  - set goals and calorie/macro targets
  - log meals and workouts
  - view simple progress analytics
  - chat with an AI fitness coach
- **Current MVP scope (implemented)**:
  - Auth (signup/login), onboarding, and goal setup
  - Home dashboard (goals + today’s meals + recent workouts + consistency)
  - Meals logging (manual + Nutritionix search)
  - Workout logging and recent workouts
  - Progress analytics (last 7 days)
  - AI Coach chat with contextual answers
  - Profile + Settings, with subscription placeholders
- **Stack**:
  - **UI**: Expo, React Native, React Navigation, premium dark theme
  - **Language**: TypeScript
  - **Backend**: Firebase Auth + Firestore
  - **External APIs**:
    - Nutritionix for food search
    - OpenAI Chat Completions for AI Coach
- **Monetization status**:
  - Subscriptions are **placeholder‑only**. A `subscriptions/{uid}` document and `useSubscription` exist, but there is **no real billing integration** yet.

---

### 2. Architecture & folder structure (high level)

Key directories under `src/`:

- `screens/`
  - Top‑level screens for navigation: `Onboarding`, `Login`, `Signup`, `GoalSetup`, `HomeDashboard`, `Meals`, `AddFood`, `Workouts`, `WorkoutLogger`, `Progress`, `AICoach`, `Profile`, `Settings`.
  - Screens are mostly “composition only”: they use hooks + repositories and avoid direct Firebase/API calls.

- `components/`
  - Reusable UI building blocks:
    - Layout: `Card`, `Header`, `KeyboardScreen`
    - Buttons: `PrimaryButton`, `SecondaryButton`, `FloatingActionButton`
    - Data views: `StatCard`, `MacroBar`, `MealRow`, `WorkoutRow`, `EmptyState`, `ErrorView`, `LoadingSpinner`
    - Form inputs: `InputField`

- `hooks/`
  - Custom hooks that encapsulate data fetching and orchestration:
    - `useDashboardData`
    - `useMealsData`
    - `useWorkoutsData`
    - `useProgressData`
    - `useFoodSearch`
    - `useAICoach`
    - `useProfileData`
    - `useSubscription`

- `services/api/`
  - Provider‑specific API clients and config:
    - `firebase/` (under `services/firebase`) for initializing Firestore/Auth (re‑exported via `services/firebase.ts`).
    - `nutritionConfig.ts` / `nutritionApi.ts` – Nutritionix env + REST client.
    - `openAIConfig.ts` / `aiCoach.ts` – OpenAI env + Chat Completions client + system prompt.

- `services/repositories/`
  - Firestore access layer. Screens **never** talk to Firestore directly.
  - Repositories:
    - `authRepository` (not detailed here but used by `AuthContext`)
    - `userRepository` (profile updates)
    - `goalsRepository`
    - `mealsRepository`
    - `workoutsRepository`
    - `progressRepository`
    - `aiCoachRepository`
    - `nutritionRepository`
    - `subscriptionRepository`

- `services/ai/`
  - `aiContextBuilder.ts`: Builds a concise user context string for AI prompts using goals/meals/workouts/progress repositories.

- `context/`
  - `AuthContext.tsx`: Single source of truth for auth state, user profile, errors, and methods (`signIn`, `signUp`, `signOut`, `refreshProfile`).

- `navigation/`
  - `AppNavigator.tsx`: Chooses between `AuthNavigator`, `GoalSetup`, and `MainNavigator` based on auth + onboarding state.
  - `AuthNavigator.tsx`: Auth stack (Onboarding, Login, Signup).
  - `MainNavigator.tsx`: Root stack with bottom tabs (`Home`, `Meals`, `Workouts`, `Progress`, `Profile`) and stack screens (`AICoach`, `AddFood`, `WorkoutLogger`, `Settings`, `GoalSetup`).
  - `types/navigation.ts`: Centralized `RootStackParamList`, `AuthStackParamList`, `MainTabParamList`.

- `types/`
  - `domain.ts`: Firestore document types, domain enums, and shared interfaces.
  - `api.ts`: Shared result types (`Result`, `ServiceResult`, etc.).
  - `navigation.ts`: Route param types.
  - `index.ts`: Barrel export for types.

- `utils/`
  - `dateUtils.ts`: `todayDateKey`, `toDateKey`, last‑7‑days helpers.
  - `goalValidation.ts`, `mealItemValidation.ts`, `workoutValidation.ts`: Validation logic per flow.
  - `goalCalculations.ts`: TDEE/target calorie + macro calculations.
  - `progressTransforms.ts`: Build chart‑ready series and summary stats for progress.

- `theme/`
  - `theme.ts`: Colors, typography, spacing, borderRadius, shadow – defines the premium dark design system.

Other top‑level files:

- `App.tsx`: Wraps the app in `SafeAreaProvider` and `AuthProvider`, then renders `AppNavigator`.
- `MVP_RELEASE_CHECKLIST.md`: Release checklist (env, indexes, flows, limitations).
- `PRODUCTION_NOTES.md`: Notes about AI proxy, rules deployment, and CI recommendations.
- `firestore.rules`: Firestore security rules draft.

---

### 3. Key runtime flows (end‑to‑end)

#### 3.1 Onboarding / signup / login / auth gate

1. `App.tsx` → `AppNavigator` (under `AuthProvider`).
2. `AuthContext` subscribes to Firebase Auth and loads `FirestoreProfile` from `authRepository`.
3. `AppNavigator`:
   - If `initializing`: shows `LoadingSpinner`.
   - If no `user`: renders `AuthNavigator` (Onboarding → Login/Signup).
   - If `user` and `profile.onboardingCompleted === false`: shows `GoalSetup`.
   - Else: shows `MainNavigator` (bottom tabs + stacks).

#### 3.2 Goal setup

- `GoalSetup` screen:
  - Collects goal type, gender, age, height, weight, target weight, activity level.
  - Validates inputs (`goalValidation`).
  - Calls `calculateGoal` to compute calorie + macro targets.
  - Saves via `goalsRepository.save(uid, data)` and `userRepository.updateProfile(uid, { onboardingCompleted: true })`.
  - Calls `refreshProfile` and then `AppNavigator` sees onboarding complete → renders `MainNavigator`.

#### 3.3 Dashboard aggregation

- `HomeDashboard`:
  - Uses `useAuth` for `user/profile`.
  - Uses `useDashboardData(uid, displayName)` to fetch, in parallel:
    - `goalsRepository.getByUserId`
    - `mealsRepository.getMealsByDate(uid, todayDateKey())`
    - `workoutsRepository.getRecentWorkouts`
    - `progressRepository.getProgressEntries` (last 7 days)
  - Aggregates:
    - Greeting name
    - Target and consumed calories, remaining calories
    - Macro targets + macro consumed today
    - Recent meals (flattened)
    - Recent workouts (mapped to rows)
    - Consistency days (active days in last 7)
  - Renders cards using `StatCard`, `MacroBar`, `MealRow`, `WorkoutRow`, `EmptyState`, `ErrorView`.

#### 3.4 Meals logging

- `Meals` screen:
  - Uses `useAuth` for `uid`.
  - Uses `useMealsData(uid, todayDateKey())` to get:
    - Sections for breakfast/lunch/dinner/snacks with meal doc + items.
    - Daily totals.
  - Allows:
    - Add food: navigates to `AddFood` with initial meal type and optional `mealId`.
    - Edit/delete per item via `MealRow` actions.
  - Deletion and updates are handled by `mealsRepository` (see below), which keeps meal totals in sync.

#### 3.5 Add Food (manual + Nutritionix search)

- `AddFood` screen:
  - Route params: `initialMealType`, `mealId`, `mealItemId`, `mode`.
  - Modes:
    - **Edit**: loads a single item via `mealsRepository.getMealItem` then shows manual form.
    - **Create**:
      - Search mode (if Nutritionix is configured):
        - Uses `useFoodSearch` (via `nutritionRepository` → `nutritionApi`) to call Nutritionix and normalize results into `SearchFoodResult`.
        - Selecting a result goes to preview, where user can adjust quantity and meal, then “Add to meal” uses `mealsRepository.addMealItemFromSearch`.
      - Manual mode:
        - Uses `mealItemValidation` for fields.
        - On save, uses:
          - `mealsRepository.ensureMeal` (if needed) and
          - `mealsRepository.addMealItem` / `updateMealItem`.
  - Totals and dashboard remain consistent because `mealsRepository` recalculates meal totals after any add/update/delete.

#### 3.6 Workout logging

- `Workouts` screen:
  - Uses `useWorkoutsData(uid)` to load recent workouts and their entries via `workoutsRepository`.
  - Shows list with `WorkoutRow` and summaries; empty and error states are handled.
  - FAB opens `WorkoutLogger`.

- `WorkoutLogger` screen:
  - Users add one or more “exercise rows” with name, set number, reps, weight, optional rest.
  - Validation via `workoutValidation`.
  - On save:
    - Uses `workoutsRepository.createWorkoutWithEntries`, which:
      - Creates main workout doc.
      - Adds entries sequentially.
      - Computes `totalVolume` and updates the workout.
    - Partial save behavior is documented (see below).

#### 3.7 Progress analytics

- `Progress` screen:
  - Uses `useProgressData(uid)`, which fetches:
    - `progressRepository.getProgressEntries` for last 7 days.
    - `workoutsRepository.getRecentWorkouts`.
    - Per‑day meals via `mealsRepository.getMealsByDate` for each of last 7 dateKeys.
  - Derives:
    - `summary` (avg calories, avg protein, workouts completed, latest weight).
    - `calorieSeries` and `weightSeries`.
    - `macroAverages`.
    - `workoutConsistency`.
  - Displays:
    - Summary `StatCard`s.
    - Simple calorie bar chart and weight list.
    - Workout consistency and macro averages.

#### 3.8 AI Coach + contextual AI

- `AICoach` screen:
  - Uses `useAuth` for `uid`.
  - Uses `useAICoach(uid)` to:
    - Load chat history from `aiCoachRepository`.
    - Send messages via `aiCoachRepository.sendUserMessage`.
    - Handle loading, sending, errors, and “not configured” states.

- `aiCoachRepository`:
  - `getMessages(uid, conversationId)` reads `ai_messages` sorted by `createdAt`.
  - `sendUserMessage`:
    - Loads previous messages (excluding the new one).
    - Saves the new user message to Firestore.
    - Calls `buildAIUserContext(uid)` (from `aiContextBuilder`) to generate a context block.
    - Calls `aiCoachApi.sendMessages(buildMessagesForApi(history, userContent, userContext))`.
    - Saves the assistant reply to Firestore.

- `aiContextBuilder`:
  - Reads:
    - `goalsRepository`, `mealsRepository` (today only), `workoutsRepository` (recent), `progressRepository` (last 7 days).
  - Produces a compact, human‑readable context (goal, targets, today’s intake, recent workouts, consistency, latest weight).
  - This context is passed as a **system** message to OpenAI along with the domain‑limiting system prompt and recent chat history.

#### 3.9 Profile / Settings

- `Profile`:
  - Uses `useAuth`, `useProfileData(uid)`, and `useSubscription(uid)`.
  - Shows:
    - User name + email.
    - Goal summary, targets, and recent stats (calories today, workouts last 7 days, latest weight).
    - Plan info (Free vs Premium placeholder).
  - Actions:
    - “Edit goals” → `GoalSetup`.
    - “Open settings” → `Settings`.
    - “Sign out” via `AuthContext.signOut`.

- `Settings`:
  - Account section (email + sign out).
  - Goals section (Edit goals → `GoalSetup`).
  - Notifications (placeholder only).
  - Subscription (current plan, status field if present, text about future upgrade path).
  - AI & analytics section explaining potential future premium features.

---

### 4. Important hooks, services, and repositories (1–3 lines each)

- **`AuthContext` (`context/AuthContext.tsx`)**  
  Manages Firebase Auth state + profile, exposes `user`, `profile`, `loading`, `error`, and auth methods. All auth‑dependent screens go through this.

- **`useDashboardData`**  
  Fetches goal, today’s meals, recent workouts, and last‑7‑days progress; returns a dashboard view model + `isLoading`, `error`, `refetch`.

- **`useMealsData`**  
  For a given `uid` + `dateKey`, loads or derives meal sections (meals + items) and daily totals, plus `isLoading`, `error`, `refetch`, `deleteItem`.

- **`useWorkoutsData`**  
  Loads recent workouts and associated entries, returning a list of `{ workout, entries }` plus `isLoading`, `error`, `refetch`.

- **`useProgressData`**  
  Aggregates `progress_entries`, meals, and workouts for the last 7 days into chart‑ready series and summary stats.

- **`useAICoach`**  
  Wraps `aiCoachRepository` for the UI: loads messages, sends a new message (with context), exposes `messages`, `isLoading`, `isSending`, `error`, `loadMessages`, `sendMessage`, `clearError`, `isConfigured`.

- **`useProfileData`**  
  Combines `goalsRepository`, `mealsRepository`, `workoutsRepository`, and `progressRepository` into a profile summary + recent stats view model.

- **`useSubscription`**  
  Reads `subscriptions/{uid}`; returns `subscription`, `isPremium`, `isLoading`, `error`, `refetch`. Used for placeholder monetization UI.

- **`aiContextBuilder` (`services/ai/aiContextBuilder.ts`)**  
  Fetches recent goal/meals/workouts/progress, builds a compact context string for AI prompts.

- **`goalsRepository`**  
  Gets and saves a user’s goal doc (`goals/{uid}`); used in GoalSetup and dashboard/profile analytics.

- **`mealsRepository`**  
  CRUD around `meals` and `meal_items` collections, plus `ensureMeal`, `updateMealTotals`, and helper `addMealItemFromSearch`. Keeps per‑meal totals in sync automatically.

- **`workoutsRepository`**  
  CRUD for `workouts` and `workout_entries`, including `createWorkoutWithEntries` that logs a workout and its entries and computes `totalVolume`.

- **`progressRepository`**  
  Handles `progress_entries`: range reads and `upsertDailyProgress` for daily rollups.

- **`aiCoachRepository`**  
  Orchestrates AI chat: reads/writes `ai_messages`, calls `aiCoachApi`, and wires in context from `aiContextBuilder`.

- **`subscriptionRepository`**  
  `getSubscription(uid)` and `upsertSubscriptionPlaceholder(uid, data)` for placeholder subscription state (`subscriptions/{uid}`).

---

### 5. Data model summary (Firestore)

Collections and ID patterns:

- **`users/{uid}`**  
  Profile data (`FirestoreProfile`), including `onboardingCompleted` and `premium` flag (not wired to billing).

- **`goals/{uid}`**  
  Single goal document per user with goal type, demographics, activity level, calorie/macro targets.

- **`subscriptions/{uid}`**  
  Placeholder subscription state: `isPremium`, `entitlement`, `status`, `provider`, `currentPeriodEnd`, timestamps.

- **`meals/{mealId}`**  
  Auto‑ID; fields: `uid`, `dateKey`, `mealType`, total calories/macros, timestamps.

- **`meal_items/{itemId}`**  
  Auto‑ID; fields: `uid`, `mealId`, `dateKey`, `mealType`, name, quantity, calories/macros per unit, optional brand/servingLabel, `source` (`manual` | `api`), timestamps.

- **`workouts/{workoutId}`**  
  Auto‑ID; fields: `uid`, `name`, `performedAt`, optional `durationMinutes`, `notes`, `totalVolume`, timestamps.

- **`workout_entries/{entryId}`**  
  Auto‑ID; fields: `uid`, `workoutId`, `exerciseName`, `setNumber`, `reps`, `weight`, optional `restSeconds`, timestamps.

- **`progress_entries/{uid_dateKey}`**  
  One doc per user per dateKey; id = `${uid}_${dateKey}`; fields: `uid`, `dateKey`, optional `weightKg`, calories/macros consumed, `workoutCompleted`, timestamps.

- **`ai_messages/{messageId}`**  
  Auto‑ID; fields: `uid`, `role` (`user` | `assistant` | `system`), `content`, `createdAt`, optional `conversationId`, `metadata`.

---

### 6. Config and setup (env helpers)

- Env variables are defined in `.env.example`:
  - **Required for normal operation**:
    - `EXPO_PUBLIC_FIREBASE_API_KEY`
    - `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
    - `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
    - `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
    - `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
    - `EXPO_PUBLIC_FIREBASE_APP_ID`
  - **Optional – Nutritionix**:
    - `EXPO_PUBLIC_NUTRITIONIX_APP_ID`
    - `EXPO_PUBLIC_NUTRITIONIX_APP_KEY`
  - **Optional – OpenAI**:
    - `EXPO_PUBLIC_OPENAI_API_KEY`

- Config helpers:
  - `services/api/nutritionConfig.ts`:
    - `getNutritionApiConfig()` returns appId/appKey or `null`.
    - `isNutritionApiConfigured()` returns boolean.
  - `services/api/openAIConfig.ts`:
    - `getOpenAIConfig()` returns `{ apiKey }` or `null`.
    - `isOpenAIConfigured()` returns boolean.

- Behavior when keys are missing:
  - If Firebase envs are missing: repositories return `"Firebase is not configured."` and screens show friendly errors.
  - If Nutritionix envs are missing:
    - `useFoodSearch` reports not‑configured, `AddFood` falls back to manual entry only.
  - If OpenAI env is missing:
    - `useAICoach` sets `isConfigured = false`, and `AICoach` shows a “not configured” empty state, leaving the rest of the app unaffected.

---

### 7. Security and production notes

- **Firestore rules**
  - See `firestore.rules`:
    - All operations require `request.auth != null`.
    - `users/{uid}`, `goals/{uid}`, `subscriptions/{uid}`: path `uid` must equal `request.auth.uid`.
    - Other collections (meals, meal_items, workouts, workout_entries, progress_entries, ai_messages) require `resource.data.uid == request.auth.uid`.

- **Indexes and release checklist**
  - See `MVP_RELEASE_CHECKLIST.md`:
    - Documents required composite indexes for:
      - `progress_entries` (`uid`, `dateKey`),
      - `ai_messages` (`uid`, `conversationId`, `createdAt`),
      - `workouts` (`uid`, `performedAt`).
    - Includes smoke‑test flows for all critical paths.

- **AI provider hardening**
  - See `PRODUCTION_NOTES.md`:
    - Current approach uses client‑side `EXPO_PUBLIC_OPENAI_API_KEY`.
    - Recommends moving OpenAI calls behind a backend proxy (Cloud Functions/Run) for production (rate limiting, secret protection).

- **Subscriptions**
  - `subscriptions` repository and UI are placeholders.
  - No real billing or entitlements yet; safe to ignore for now unless you’re implementing monetization.

---

### 8. Known accepted MVP limitations

Be aware of these before making changes:

- **No real billing**:
  - No RevenueCat/App Store/Play integration.
  - `isPremium` is informational only.

- **AI limitations**:
  - No streaming responses.
  - Single conversation per user; no thread management UI.
  - Context is limited to recent goals/meals/workouts/progress.

- **Analytics limitations**:
  - Last 7 days only.
  - Simple custom visuals; no dedicated chart library.
  - Weight trend empty until data is written into `progress_entries.weightKg`.

- **Workouts partial‑save behavior**:
  - `createWorkoutWithEntries` may create a workout and some entries even if a later entry fails; user sees an error but partial data might exist.

- **Notifications**:
  - No push notifications or in‑app notifications; Settings copy is placeholder.

- **Sparse data UX**:
  - New users see empty/placeholder states for dashboard and progress until they log meals/workouts/goals.

---

### 9. First recommended next steps (for you)

If you are continuing work on this project, the safest, highest‑leverage areas after MVP are:

1. **AI backend proxy (high priority for production)**  
   Implement a small backend endpoint for AI Coach so the OpenAI key is not shipped in the client, and add basic per‑user rate limiting.

2. **Billing / subscriptions (business priority)**  
   Wire real subscription logic (e.g., RevenueCat or native IAP) into `subscriptionRepository` and UI, using the existing placeholders.

3. **Progress & data quality improvements**  
   Improve how `progress_entries` are written (e.g., more systematic updates when meals/workouts change) and consider richer analytics only if required.

4. **Tests and CI**  
   Add unit tests for repositories and hooks, then enforce `tsc`/lint/test in CI.

What to **avoid** changing casually:

- Core data models and collection names (they are wired deeply into hooks and repos).
- Navigation param types (`types/navigation.ts`) without updating all callers.
- Firestore rules without re‑running the smoke‑test flows and verifying no reads/writes break.

If you keep these guardrails in mind, you should be able to move quickly without breaking existing MVP flows.

