# ChefoTrack

Employee attendance and work-time field tracking — a multi-tenant SaaS by **ChefoTech**.

| Part | Folder | Stack |
|---|---|---|
| **ChefoTrack Core** — API, realtime, jobs | `backend/` | Node 24, Express 4, TypeScript, MongoDB/Mongoose 8, Socket.IO 4, Zod, JWT, Agenda, Winston |
| **ChefoTrack Owner** — company portal + Super Admin | `apps/owner-portal/` | Next.js (App Router), TypeScript, Tailwind, React Query, Socket.IO client, Leaflet/OSM (Google Maps optional) |
| **ChefoTrack Field** — employee Android app | `apps/employee-android/` | Kotlin, Jetpack Compose, Hilt, Retrofit/OkHttp, Room, WorkManager, FusedLocationProvider, foreground service, FCM |
| Shared contract | `packages/shared-types/` | Roles, permissions, statuses, socket events |

Documentation: [`documentation/`](documentation/) — [API](documentation/API.md), [Architecture](documentation/ARCHITECTURE.md),
[Database](documentation/DATABASE.md), [Android tracking](documentation/ANDROID_TRACKING.md), [Security & privacy](documentation/SECURITY.md),
[Deployment](documentation/DEPLOYMENT.md).

## Run locally

Prerequisites: Node 22+ (24 tested), npm 10+, a MongoDB **replica set** (Atlas works; registration uses a transaction), Android Studio JBR 17+ and the Android SDK for the app.

```bash
npm install                      # all workspaces
npm run build:types              # shared contract
cp .env.example backend/.env     # then fill MONGODB_URI, JWT secrets, …
npm run seed                     # default plans + Super Admin from SEED_SUPERADMIN_*
npm run dev:backend              # http://localhost:5070  (docs: /api/docs)
npm run dev:portal               # http://localhost:3060
```

Optional demo data: `npm run seed -w @chefotrack/backend -- --demo` (company code `DEMO01`).

Android: see [`apps/employee-android/README.md`](apps/employee-android/README.md). The emulator reaches the API at `http://10.0.2.2:5070/`.

## Tests

```bash
npm test -w @chefotrack/backend   # vitest + supertest: the end-to-end workflow and rule tests
```

The backend tests use `<database>_test` (derived from `MONGODB_URI`, or `TEST_MONGODB_URI`), refuse to run against any database whose name does not end in `_test`, and drop it when they finish.

## Configuration that is intentionally inert until you add credentials

| Feature | Needs | Without it |
|---|---|---|
| E-mail (verification, invitations, resets, alerts) | `MAIL_ENABLED=true` + `BREVO_API_KEY` + a verified `MAIL_FROM` sender | Links are logged and, outside production, returned in API responses |
| Image uploads (logo, employee photo) | `CLOUDINARY_*` | Upload endpoints answer 503 `UPLOADS_NOT_CONFIGURED` |
| Push notifications | `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` (backend) + `google-services.json` (app) | No pushes; in-app notifications still work |
| Google Maps | `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | OpenStreetMap/Leaflet is used |

None of these were exercised against the real services during development except MongoDB Atlas.
