# ChefoTrack Owner portal

The web app for company owners, admins and supervisors (and ChefoTech's super admins under `/admin`).
Next.js App Router + TypeScript + Tailwind v4, talking to ChefoTrack Core (`backend/`).

## Run

```bash
# from the monorepo root
npm install
npm run dev -w @chefotrack/backend        # API on :5070
npm run dev -w @chefotrack/owner-portal   # portal on http://localhost:3060
```

Other scripts: `build`, `start` (port 3060), `typecheck`.

## Environment (`.env.local`, see `.env.example`)

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | ChefoTrack Core origin, default `http://localhost:5070`. |
| `NEXT_PUBLIC_API_DIRECT` | Leave empty. The portal then calls `/api/v1/*` and `/socket.io/*` on its **own origin** and Next rewrites them to the API. Set `true` to call the API origin directly (it must then list this origin in `CORS_ORIGINS`). |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Optional. Empty = Leaflet + OpenStreetMap. Set = Google Maps. |
| `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | Optional Google map id (Advanced Markers need one; `DEMO_MAP_ID` is used otherwise). |

Why the proxy is the default: the API originally ran on 5060, which Chrome refuses (`ERR_UNSAFE_PORT`, the SIP port); it now runs on 5070.
The same-origin proxy is kept because Same-origin calls also keep the refresh cookie first-party.

## Auth

- The access token lives in memory only (`lib/api.ts`). The refresh token is the HttpOnly `ct_rt` cookie.
- On load, and on any 401, the client refreshes once (single-flight — the API revokes the whole session family if a
  refresh token is reused) and retries the request once. Every request uses `credentials: "include"`.
- Signed-out users go to `/login?next=…`. super_admin → `/admin`, owner/admin/supervisor → `/dashboard`;
  employees are told to use the ChefoTrack Field app.
- Nav items and buttons are hidden by permission (`useAuth().can(...)`); a 403 still shows a friendly message.

## Structure

```
app/
  page.tsx                 public landing page
  (auth)/                  login, register, forgot/reset password, verify-email, activate
  (app)/                   company area: dashboard, live, employees, history, attendance, zones,
                           breaks, leaves, reports, notifications, users, settings, audit
  admin/                   super admin: overview, companies, plans, audit, support
components/
  ui/                      own shadcn-style kit (Radix + Tailwind)
  shell/                   app shell, nav, guards, realtime bridge
  map/                     MapView: Leaflet adapter + Google adapter behind one interface
  settings/, zones/, employees/, attendance/
lib/
  api.ts                   fetch wrapper, token store, refresh, downloads
  auth.tsx                 session + permissions
  socket.tsx               single Socket.IO client (auth: {token}, refreshes on UNAUTHORIZED)
  format.ts                every date/time in the company time zone
  live.ts                  freshness rules (live / delayed / last known) mirrored from the server
```

Realtime: `components/shell/realtime-bridge.tsx` patches the live-map cache on `employee:location` and
invalidates dashboard/attendance queries on attendance events; `notification:new` shows a toast.
