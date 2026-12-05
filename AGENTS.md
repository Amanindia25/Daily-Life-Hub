Everything is TypeScript (strict). Typecheck with `npx tsc --noEmit` in `client/mobile/` and in `server/` (`npm run typecheck`). The server runs with tsx in dev (`npm run dev`) and is compiled to `server/dist/` for production (`npm run build`, then `npm start`). Module data types live in `<module>.types.ts`; the client and server copies must stay identical.

This repo has a frontend under `client/` and a backend under `server/`. `client/mobile/` is the Expo app (Android + iOS); `client/web/` is reserved for a future web client (README only for now).

- `client/mobile/` — the Expo/React Native mobile app. Run all Expo commands from this folder. Prioritize mobile-first patterns, performance, and cross-platform compatibility.
- `server/` — Node.js + Express REST API (`npm run dev`, port 4000, entry `src/server.ts`).

## Modules

The app has five feature modules, and both client and server are organised by them: `todo`, `alarm`, `money` (Money Management), `lenden` (Len Den / Khata), `calculator`. New feature code goes inside its module folder; only code used by several modules goes in the shared folders.

- Client: `client/mobile/src/modules/<module>/` holds the module's screen (`<Name>Screen.tsx`), `components/`, `hooks/`, `services/`, `utils/`, `data/` (seed JSON), `store.ts` (its local JSON store) and `<module>.types.ts` (JSDoc types). Shared code: `src/components`, `src/hooks`, `src/services` (storage, api, notifications, speech), `src/utils`, `src/theme.ts`.
- Server: `server/src/modules/<module>/` holds `<module>.types.ts`, `<module>.schema.ts` (validation rules for `lib/validate.ts`), `<module>.service.ts`, `<module>.controller.ts`, `<module>.routes.ts`. Generic CRUD building blocks are in `src/lib/crud.ts`; modules are registered (path + collection) in `src/routes/index.ts`. Shared: `src/config/env.ts`, `src/lib/` (db, fileStore, mongoStore, validate, crud), `src/middleware/`, `src/utils/`.
- Keep the `types` files of client and server in step when a data shape changes, and update the server schema too: the server rejects app syncs that fail validation.

## Storage, auth and sync

Sign-in is **optional**. Guest mode must keep working exactly as before: no account, no network, data in the app's local JSON files.

- Server storage: MongoDB when `MONGODB_URI` is set in `server/.env` (`src/lib/mongoStore.ts`), otherwise JSON files under `server/data/<scope>/<collection>.json` (`src/lib/fileStore.ts`). Both implement the interface documented in `fileStore.ts`; every call takes a `scope`: the user's id for module data, `GLOBAL_SCOPE` for `users`/`sessions`. In Mongo the scope is the `_owner` field (unique index `{_owner, id}`).
- Auth (`server/src/modules/auth`): `POST /api/auth/signup | signin | google | signout`, `GET /api/auth/me`. Google: the app sends a Google ID token, the server checks it with Google's tokeninfo endpoint against `GOOGLE_CLIENT_IDS` (Web OAuth client id) and creates or links the account by verified email (Google-only users have `passwordHash: null`). Passwords hashed with scrypt; sessions are random bearer tokens (30 days), stored only as SHA-256 hashes. `middleware/requireAuth.ts` sets `req.user`; all module routes require it (applied in `lib/crud.ts`) and only read/write that user's data.
- Module API: `GET/PUT/POST /api/<path>`, `GET/PATCH/DELETE /api/<path>/:id`; Len Den also has `POST /api/khata/:id/settlements`. Paths/collections: `todos`, `alarms`, `money`, `khata`, `calculator` (equal to the app's local file names).
- App: `src/services/session.ts` holds the session (expo-secure-store; localStorage on web), `src/modules/auth/AuthProvider.tsx` exposes `useAuth()`, the person icon in `ScreenHeader` opens `AuthScreen` (full-screen sign in / sign up / Google / "Continue as guest"; also shown once on first launch) for guests and `AccountModal` (profile, sign out) when signed in. Google uses `@react-native-google-signin/google-signin` (`src/modules/auth/services/googleSignIn.ts`, loaded lazily, so Expo Go still works) with `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`; its config plugin is added in `app.config.ts` only when `GOOGLE_IOS_URL_SCHEME` is set (it is iOS-only and fails without one). `App.tsx` remounts all screens (`key` = user id or 'guest') when the account changes.
- App storage (`src/services/storage.ts`): guest files at `<documents>/<name>.json`; signed-in files at `<documents>/users/<userId>/<name>.json`, synced with the server (local write first, then push; `<name>.unsynced` marker for failed pushes; otherwise load takes the server copy; a new account starts from the device's guest data). Sign-in needs `EXPO_PUBLIC_API_URL` (set in `client/mobile/.env`; server settings in `server/.env`).

The sections below apply to the mobile app in `client/mobile/`.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- This project intentionally does **not** use Expo Router. Navigation is a custom bottom tab bar in `App.tsx` (`src/components/TabBar.tsx`), and each screen lives in its module folder (`src/modules/<module>/<Name>Screen.tsx`).
- Reason: expo-router pulls in `react-native-gesture-handler` / `react-native-reanimated`, whose generated C++ paths exceed the Windows 260-character path limit and break local `gradlew assembleRelease` builds on this machine. Do not add these packages back without solving that.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
