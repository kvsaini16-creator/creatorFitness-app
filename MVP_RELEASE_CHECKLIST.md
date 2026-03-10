## MVP Release Checklist

This file captures what is required to run the app as a near‑launch MVP, the main flows to smoke‑test, and the known limitations we are intentionally accepting for v1.

---

### 1. Environment variables

Copy `.env.example` to `.env` and fill:

- **Firebase (required – app will not work without these)**
  - `EXPO_PUBLIC_FIREBASE_API_KEY`
  - `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`
  - `EXPO_PUBLIC_FIREBASE_PROJECT_ID`
  - `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET`
  - `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
  - `EXPO_PUBLIC_FIREBASE_APP_ID`

- **Nutrition API (optional – search disabled if missing)**
  - `EXPO_PUBLIC_NUTRITIONIX_APP_ID`
  - `EXPO_PUBLIC_NUTRITIONIX_APP_KEY`
  - If missing: Add Food still works via manual entry only; search mode is hidden/disabled and the app should not crash.

- **AI Coach / OpenAI (optional – AI disabled if missing)**
  - `EXPO_PUBLIC_OPENAI_API_KEY`
  - If missing: AI Coach screen shows a friendly setup message and the rest of the app still works.
  - For production, prefer a backend proxy so the API key is not bundled in the client.

---

### 2. Required Firestore indexes

Create these composite indexes in the Firebase Console (Firestore > Indexes) for best performance and to avoid runtime “index not defined” errors:

1. **Progress analytics**
   - Collection: `progress_entries`
   - Fields:
     - `uid` Ascending
     - `dateKey` Ascending
   - Used by: `progressRepository.getProgressEntries(uid, range)` and `useProgressData`.

2. **AI Coach messages**
   - Collection: `ai_messages`
   - Fields:
     - `uid` Ascending
     - `conversationId` Ascending
     - `createdAt` Ascending
   - Used by: `aiCoachRepository.getMessages` (load history per user and conversation).

3. **Workouts (recent list)**
   - Collection: `workouts`
   - Fields:
     - `uid` Ascending
     - `performedAt` Descending
   - Used by: `workoutsRepository.getRecentWorkouts`.

If you see an “index not found” error in the console or dev logs, use the link provided by Firestore to auto‑create any missing index, then re‑run the app.

---

### 3. Primary flows to smoke‑test

Run through these flows on a real device or emulator before release:

1. **Install → Onboarding → Signup → Goal setup → Dashboard**
   - Start from a fresh install (no user).
   - Verify:
     - Onboarding shows, then Signup.
     - Signup form validates inputs and shows friendly errors.
     - After signup, GoalSetup appears.
     - Saving goals succeeds and navigates to the main dashboard.

2. **Login → Dashboard**
   - Log out, then go to Login.
   - Enter invalid credentials to see validation + error messaging.
   - Enter valid credentials and reach HomeDashboard.

3. **Dashboard → Meals → Add food (manual + search) → Back**
   - From HomeDashboard, switch to Meals.
   - Add manual food items for each meal section and confirm:
     - Per‑meal and daily totals update.
   - If Nutritionix keys are configured:
     - Use search to add at least one item from API results.
   - Navigate back to dashboard and confirm meal summary updates.

4. **Dashboard → Workouts → Workout logger → Back**
   - From HomeDashboard, go to Workouts.
   - Open WorkoutLogger, add at least one valid exercise row, and save.
   - Confirm:
     - Workouts list shows the new workout.
     - Dashboard recent workout summary updates.

5. **Dashboard → AI Coach → send / retry / revisit**
   - Ensure `EXPO_PUBLIC_OPENAI_API_KEY` is set.
   - Open AI Coach, send several messages, and verify:
     - Loading state while waiting.
     - Messages are persisted and re‑loaded when revisiting the screen.
     - Errors (e.g. turning off network) show a friendly message with retry.

6. **Profile → Settings → Logout**
   - Open Profile and confirm:
     - User info, goal summary, targets, stats, and plan info show correctly.
   - Navigate to Settings:
     - Confirm account info, goal editing entry point, and subscription placeholders.
   - Tap “Sign out” and confirm:
     - You are returned to Auth flow (Onboarding/Login) cleanly.

7. **Profile / Settings → GoalSetup edit → Back**
   - From Profile or Settings, go to GoalSetup.
   - Adjust goals and save.
   - Confirm:
     - You remain authenticated and profile/metrics update.

8. **Progress screen with sparse or no data**
   - On a new account with minimal data, open the Progress tab.
   - Verify:
     - Empty / placeholder copy is shown for missing calories/weight/workouts.
     - No crashes due to undefined values or empty series.

9. **Missing config behavior**
   - Temporarily remove:
     - Nutritionix keys (keep Firebase + Auth).
     - OpenAI key.
   - Verify:
     - AddFood shows only manual entry and does not crash when search is unavailable.
     - AI Coach shows a “not configured” empty state and does not break other screens.

---

### 4. Known MVP limitations (accepted for v1)

- **Billing / subscriptions**
  - `subscriptions/{uid}` collection and `useSubscription` provide only a placeholder “plan” state.
  - No RevenueCat or App Store / Play billing integration.
  - No entitlement sync; Premium vs Free is informational only.

- **AI**
  - Responses are **not streamed**; the app waits for full responses.
  - AI Coach uses a single conversation per user (no multi‑thread UI).
  - Context is limited to recent goals, meals, workouts, and progress; it does not do deep personalization beyond that.

- **Analytics**
  - Progress covers only the last 7 days.
  - No advanced chart library; visuals are custom but simple.
  - Weight trend is empty until `weightKg` is written into `progress_entries`.

- **Workouts / meals**
  - No exercise search database or workout templates.
  - Meal logging supports manual entry + Nutritionix search only.
  - Partial save behavior:
    - `createWorkoutWithEntries` creates the workout first, then entries; if an entry fails, the workout may exist with partial data, and an error is surfaced to the user.

- **Notifications**
  - Settings includes only a placeholder section for notifications.
  - No push notification scheduling or permissions are implemented.

---

### 5. Technical notes and guardrails

- **TypeScript & linting**
  - The repo should be free of TypeScript and linter errors before release.
  - Run your usual `tsc` / lint script in CI before shipping builds.

- **Config guards**
  - All repositories use `notConfigured()` style helpers when Firebase is missing, returning a user‑friendly error string instead of throwing.
  - API services for Nutritionix and OpenAI check their respective env config and surface a friendly “not configured” message when keys are missing.

- **Data safety**
  - Repositories avoid destructive operations; no bulk deletes or hard resets are performed as part of normal flows.
  - Update operations (e.g. for workout totals, progress upserts) are additive and idempotent where possible.

If you change schemas, env variables, or add new major flows, update this checklist accordingly before the next release.

