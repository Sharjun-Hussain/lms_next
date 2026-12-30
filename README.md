# LMS — Web Client

Next.js frontend for the Learning Management System. Phase 0 scaffold: login, staff shell,
dashboard placeholder, users and settings. Feature modules (leads, students, exams,
certificates) arrive in later phases — see `../ARCHITECTURE.md` §13.

## Tech stack

- **Framework**: [Next.js](https://nextjs.org/) 16 (App Router, JS — no TypeScript)
- **UI**: React 19, Tailwind CSS v4 (`@theme` tokens), shadcn/ui (new-york)
- **Auth**: NextAuth (credentials) against `POST /api/v1/auth/login`
- **Data**: axios (`src/lib/axios.js`) + SWR, envelope `{status, message, data}`
- **State**: Zustand stores under `src/store`

## Getting started

```bash
pnpm install
cp .env.example .env.local   # point NEXT_PUBLIC_API_BASE_URL at the backend
pnpm dev                     # http://localhost:3000
```

Other scripts: `pnpm build`, `pnpm start`, `pnpm lint` (Biome), `pnpm test` (Vitest).

## Environment

See `.env.example`. The important ones:

| Var | Purpose |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Browser API base, e.g. `http://localhost:5000/api/v1` |
| `API_INTERNAL_URL` | Server-side API base used by NextAuth refresh/me calls |
| `NEXTAUTH_SECRET` / `NEXTAUTH_URL` | NextAuth session signing + callback URL |

## Layout

```
src/
  app/
    (auth)/login          public login
    (system)/             authenticated shell: dashboard, users, settings
    api/auth/[...nextauth] NextAuth route (credentials + hourly refresh)
  components/             shell (sidebar, topbar), auth, general, ui, navigation
  hooks/                  use-permission, use-mobile, ...
  lib/                    axios, permissions, utils, table-filters
  store/                  zustand stores (breadcrumb, navigation, zoom, ...)
```

## Permissions

UI gates use `module:action` strings from the session (`users:view`, `users:create`,
`settings:update`, ...) via `usePermission()` in `src/hooks/use-permission.js`.

## Deployment

`Dockerfile` + `docker-compose.codesk.yml` (Traefik labels, service `lms_web`):

```bash
docker compose --env-file .env -f docker-compose.codesk.yml up --build -d
```
