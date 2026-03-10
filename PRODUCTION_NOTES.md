## Production Notes

This app is built as an Expo + React Native MVP with Firebase/Firestore, Nutritionix, and OpenAI integrations. This document highlights a few production‑specific considerations that are not enforced in code yet but are important when promoting the app beyond a small beta.

---

### 1. OpenAI / AI provider hardening

- **Current state**
  - The app uses `EXPO_PUBLIC_OPENAI_API_KEY` on the client and calls `https://api.openai.com/v1/chat/completions` directly from the device.
  - API access is guarded by `getOpenAIConfig()` and the UI degrades gracefully when the key is missing.

- **Risks**
  - Client‑side API keys can be extracted from the app bundle and abused.
  - There is no server‑side rate limiting or abuse detection.

- **Recommended production pattern**
  - Introduce a small backend proxy (Cloud Functions, Cloud Run, or similar) that:
    - Accepts chat requests from the client (with Firebase Auth token).
    - Verifies the caller’s UID and applies rate limits per user.
    - Calls OpenAI with a **server‑side** API key.
    - Returns only the necessary response fields to the client.
  - After adding the proxy, refactor `aiCoachApi` so:
    - The client calls your backend endpoint.
    - `EXPO_PUBLIC_OPENAI_API_KEY` is no longer required on the client for production builds.

For the initial MVP launch to a small audience, the current approach can be acceptable with strict monitoring, but plan to move to a backend proxy before wide release.

---

### 2. Firestore security rules

- See `firestore.rules` in this repo for a basic rule set that:
  - Requires authentication.
  - Restricts all collections to the authenticated user’s own data via either:
    - `users/{uid}` / `goals/{uid}` / `subscriptions/{uid}` path parameters, or
    - `uid` fields on documents (meals, meal_items, workouts, workout_entries, progress_entries, ai_messages).
- Before release:
  - Deploy the rules with `firebase deploy --only firestore:rules` (or your chosen workflow).
  - Re‑run the smoke tests to confirm all reads/writes still work under the rules.

---

### 3. CI / dev‑quality suggestions

These are not required to run the app, but are recommended for a smoother team workflow:

- **Type and lint checks in CI**
  - Add npm scripts (if not already present) such as:
    - `tsc --noEmit`
    - `eslint src --ext .ts,.tsx`
  - Wire them into your CI pipeline (GitHub Actions, etc.) so each PR runs:
    - `npm test` (if you add tests later),
    - `npm run lint`,
    - `npm run typecheck`.

- **Pre‑release checklist**
  - Ensure `.env` is filled with production values.
  - Confirm Firestore indexes (see `MVP_RELEASE_CHECKLIST.md`) are created.
  - Deploy `firestore.rules` and verify key flows again.

---

### 4. Operational monitoring (future)

Not implemented in this MVP, but worth planning:

- Basic logging/analytics (e.g., Expo + a lightweight analytics provider) to monitor:
  - Auth failures,
  - AI request volume and errors,
  - Crash/error boundaries in production.

These can be added after MVP once product‑market fit and usage patterns are clearer.

