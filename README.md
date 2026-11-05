# Brainstormer

An AI that thinks with you. Brainstormer reviews your notes while you write them and adds fact
checks, misleading statements, wrong assumptions and suggestions as comments beside the text.

Version: **V0.0.1**

## Stack

| Part        | Choice                                                  |
| ----------- | ------------------------------------------------------- |
| Web         | React 19 + Vite + Tailwind v4 + shadcn (dark, sky blue) |
| API         | NestJS 12 (ESM) + Prisma + Postgres 17                  |
| Model       | `claude-haiku-5-5`, or bring your own LLM               |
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
pnpm install          # host tooling + git hooks
docker compose up     # postgres, azurite, api, web
```

- Web: http://localhost:5173
- API: http://localhost:5173/api/health (proxied) or http://localhost:3000/api/health

## Checks

```sh
pnpm check:all        # format, lint, typecheck, architecture
pnpm test             # every workspace
```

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

## Layout

```
apps/api        NestJS API
apps/web        React web app (see UI-Guidelines.md for its structure)
packages/shared Types, constants and pure helpers shared by both
```
