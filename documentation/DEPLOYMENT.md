# Deployment

## Topology
```
 Internet ──HTTPS──> nginx (TLS, gzip)
                      ├─ track.example.com      → owner portal  (Next.js, :3060)
                      └─ api.track.example.com  → ChefoTrack Core (:5070, WebSocket upgrade for /socket.io)
                                                   └─ MongoDB Atlas (replica set)
```
Several API instances can run behind the proxy: Agenda locks each job run in MongoDB. Socket.IO
needs sticky sessions (nginx `ip_hash`) or a single instance until a Redis adapter is added.

## Backend
```bash
npm ci
npm run build:types && npm run build -w @chefotrack/backend
cd backend && NODE_ENV=production node dist/server.js   # reads backend/.env (or real env vars)
```
Production `.env` must set: `NODE_ENV=production`, `MONGODB_URI`, `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET`
(≥32 random chars, different), `OWNER_PORTAL_URL`, `ALLOWED_ORIGINS` (the portal origin), and the
optional integrations. With `NODE_ENV=production` the refresh cookie is `Secure; SameSite=None`, so the
portal and API must both be HTTPS. Swagger UI is disabled in production (`/api/v1/openapi.json` stays).
Run `npm run seed -w @chefotrack/backend` once to create plans and the Super Admin.

## Portal
```bash
NEXT_PUBLIC_API_URL=https://api.track.example.com npm run build -w @chefotrack/owner-portal
npm run start -w @chefotrack/owner-portal       # :3060
```

## Docker
`infrastructure/docker/` has Dockerfiles for both and a `docker-compose.yml` (API + portal + nginx).
```bash
docker compose -f infrastructure/docker/docker-compose.yml --env-file backend/.env up -d --build
```

## Android release
1. Set `chefotrack.apiBaseUrl=https://api.track.example.com/` (see the app README).
2. Add `app/google-services.json` for FCM.
3. Create an upload keystore (kept outside the repo) and sign `bundleRelease`; publish on Play with the
   background-location declaration and a video showing the in-app tracking notice (Google Play policy
   for `ACCESS_BACKGROUND_LOCATION` and `FOREGROUND_SERVICE_LOCATION`).

## Operations
- Health: `GET /health` (503 if MongoDB is down).
- Logs: Winston JSON to stdout in production; ship to your log stack.
- Backups: Atlas continuous backup; `locationrecords` is the largest collection — size it by
  employees × points/day × retention days.
