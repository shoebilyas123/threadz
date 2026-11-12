# Brainstormer

An AI that thinks with you. Brainstormer reviews your notes while you write them and adds fact
checks, misleading statements, wrong assumptions and suggestions as comments beside the text.

Version: **V0.0.1**

## Stack

| Part        | Choice                                                  |
| ----------- | ------------------------------------------------------- |
| Web         | React 19 + Vite + Tailwind v4 + shadcn (dark, sky blue) |
| API         | NestJS 12 (ESM) + Prisma + Postgres 17                  |
| Model       | `claude-haiku-5-5`                                      |
| Storage     | Azure Blob (Azurite locally)                            |
| Tooling     | pnpm workspaces, TypeScript 7, oxlint + oxfmt, Vitest   |
| Environment | Docker Compose for everything                           |

## Requirements

- Node 24 (`nvm use`) — only for git hooks and editor tooling
- pnpm 10
- Docker

## Getting started

```sh
cp .env.example .env
printf 'JWT_ACCESS_SECRET=%s\nJWT_REFRESH_SECRET=%s\nOTP_PEPPER=%s\n' \
  "$(openssl rand -base64 32)" "$(openssl rand -base64 32)" "$(openssl rand -base64 32)" >> .env
pnpm install          # host tooling + git hooks
docker compose up     # postgres, azurite, api, web
```

`.env` is gitignored and optional — compose has a working default for every value, so the
stack runs before you fill anything in. It holds the values you _can_ change: secrets, the
Google client id, the Resend key and a few overrides. Infrastructure values such as
`DATABASE_URL` and the Azurite connection string live in `docker-compose.yml`, because they
must match the compose network; setting them in `.env` would have no effect.

Without your own secrets the API runs on shared placeholders. That is fine locally, and the
API refuses to start on a placeholder when `NODE_ENV=production`.

- Web: http://localhost:5173
- API: http://localhost:5173/api/health (proxied) or http://localhost:3001/api/health

## Checks

```sh
pnpm check:all        # format, lint, typecheck, architecture
pnpm test             # every workspace
```

## Signing in

Email codes work out of the box: with no `RESEND_API_KEY` set, the API logs the code instead of
sending it, so grab it from `docker compose logs api`.

**Google sign-in is off until you add a client id.** Create one in the
[Google Cloud console](https://console.cloud.google.com/apis/credentials) under
_Credentials → Create credentials → OAuth client ID_:

- Application type: **Web application**
- Authorised JavaScript origins: `http://localhost:5173` (add your production origin later)
- No redirect URI is needed — the button uses Google Identity Services, not a redirect flow

Put the id in `.env` at the repo root **once**:

```sh
GOOGLE_CLIENT_ID=123456789-abcdef.apps.googleusercontent.com
```

Compose passes it to the API as `GOOGLE_CLIENT_ID` (used to verify the token) and to the web app
as `VITE_GOOGLE_CLIENT_ID` (used to draw the button), so one entry covers both. Run
`docker compose up -d` to pick it up. Leave it empty and the Google button simply does not render.

## Database

Prisma 7 keeps the connection URL in `apps/api/prisma.config.ts`, not in the schema, and the
client talks to Postgres through the `pg` driver adapter. The generated client is written to
`apps/api/src/generated/` and is not committed — `pnpm --filter @brainstormer/api generate`
recreates it, and `build`, `dev`, `typecheck` and `test` run it for you.

```sh
pnpm --filter @brainstormer/api migrate        # create and apply a migration
pnpm --filter @brainstormer/api studio         # browse the data
```

Folder and note names are unique among siblings regardless of case. Prisma's schema language
cannot express that, so the initial migration adds three functional indexes by hand; keep them
in mind when editing migrations.

`pnpm check:arch` enforces [UI-Guidelines.md](./UI-Guidelines.md) on `apps/web/src`: folder
placement, hook location, export rules, file size, import cycles and module boundaries. Both
checkers are proven against planted violations in `apps/web/scripts/__fixtures__/` by tests that
run in CI.

## Production deployment (Azure VM)

Everything runs through `docker-compose.prod.yml`: the API and a Caddy container (serves the
web build, reverse-proxies `/api/*` to the API same-origin, and terminates TLS itself via
Let's Encrypt). Caddy publishes 80/443 directly — the VM's own public IP is the ingress, no
tunnel in front of it.

The database and file storage are **not** containers here — prod talks to a real
**Azure Database for PostgreSQL Flexible Server** and a real **Azure Storage Account**
(`DATABASE_URL` / `AZURE_STORAGE_CONNECTION_STRING` in `.env.production`), with the VM's
static public IP allow-listed in the Postgres server's firewall rules. (Dev still uses the
local Postgres and Azurite containers from `docker-compose.yml` — nothing there changes.)

Provisioning the VM, Postgres server and Storage Account themselves (region, SKU, firewall
rules, DNS) is an Azure-portal/CLI process outside this repo — see the deployment doc for the
full walkthrough.

**One-time setup, on the VM:**

```sh
curl -fsSL https://get.docker.com | sh   # Docker + compose plugin
# add a swapfile — small VMs can OOM building the web app otherwise
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
git clone <this-repo-url> && cd brainstormer
```

```sh
cp .env.production.example .env.production
# fill in WEB_ORIGIN, PUBLIC_DOMAIN, DATABASE_URL, AZURE_STORAGE_CONNECTION_STRING,
# and the three secrets:
printf 'JWT_ACCESS_SECRET=%s\nJWT_REFRESH_SECRET=%s\nOTP_PEPPER=%s\n' \
  "$(openssl rand -base64 32)" "$(openssl rand -base64 32)" "$(openssl rand -base64 32)"
```

Make sure the domain's DNS A record points at the VM's static public IP before the first
deploy — Caddy's certificate request needs it to resolve.

**Start/update:**

```sh
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

Migrations run automatically on API container startup (`prisma migrate deploy` before
`node dist/main.js`). To redeploy after a `git pull`, just re-run the same command.

`.env.production` is gitignored and must never be committed — only `.env.production.example`
(the template) is tracked.

## Layout

```
apps/api        NestJS API
apps/web        React web app (see UI-Guidelines.md for its structure)
packages/shared Types, constants and pure helpers shared by both
```
