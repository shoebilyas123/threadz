# Threadz

[![CI](https://github.com/shoebilyas123/threadz/actions/workflows/ci.yml/badge.svg)](https://github.com/shoebilyas123/threadz/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![NestJS 12](https://img.shields.io/badge/NestJS-12-e0234e?logo=nestjs&logoColor=white)
![Postgres 17](https://img.shields.io/badge/Postgres-17-4169e1?logo=postgresql&logoColor=white)

**An AI that thinks with you.** Threadz reviews your notes while you write them and flags shaky
facts, misleading statements and wrong assumptions as comments beside the text.

Open source, self-hosted, and you choose the model. See it in action at
[threadz.app](https://threadz.app).

## Features

- **Auto review.** Pause while writing and the new text is checked. Only what changed is reviewed,
  with earlier content used as context so findings are not repeated.
- **Manual review and Ask AI.** Select a passage, then ask for a review or ask a question about it.
- **Comments in the margins.** Findings sit beside your note, connected to the text they refer to,
  and follow it as you edit.
- **Workspace.** Nested folders, notes, search, images and recently used files.
- **Bring your own model.** OpenAI-compatible, Anthropic, or a local model. See
  [Models](#models).
- **Sign-in your way.** Email codes out of the box, Google sign-in if you add a client id.

## Quickstart

You need [Docker](https://docs.docker.com/get-docker/). For git hooks and editor tooling you also
need Node 24 and pnpm 10.

```sh
git clone https://github.com/shoebilyas123/threadz.git
cd threadz
cp .env.example .env
printf 'JWT_ACCESS_SECRET=%s\nJWT_REFRESH_SECRET=%s\nOTP_PEPPER=%s\nBYO_ENCRYPTION_KEY=%s\n' \
  "$(openssl rand -base64 32)" "$(openssl rand -base64 32)" \
  "$(openssl rand -base64 32)" "$(openssl rand -base64 32)" >> .env
docker compose up
```

Open <http://localhost:5173> and sign in with your email. Without an email provider the code is
printed in the API log:

```sh
docker compose logs api | grep OTP
```

Then pick a model: set one for everyone in `.env`, or add your own under
**account menu → LLM settings**.

## Models

Reviews need a model. There are two ways to provide one, and you can use both.

### Built-in model (server-wide)

Set in `.env`, used by everyone who has not configured their own.

| Provider     | Variables                                                                     |
| ------------ | ----------------------------------------------------------------------------- |
| Azure OpenAI | `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_DEPLOYMENT`    |
| Anthropic    | `ANTHROPIC_API_KEY` (also the fallback when Azure OpenAI is unset or failing) |

### Bring your own (per user)

Configure it under **LLM settings** in the app.

- **Cloud providers** (OpenAI-compatible or Anthropic) are called by the server. The URL must be
  public HTTPS. API keys are stored encrypted with AES-256-GCM, which needs `BYO_ENCRYPTION_KEY`.
- **Local models** (Ollama, LM Studio; OpenAI-compatible only) are called **by your browser**, so
  the server never needs to reach your machine. Use a `localhost` or LAN address, for example
  `http://localhost:11434/v1`.

The local server has to allow requests from your Threadz origin. For Ollama:

```sh
OLLAMA_ORIGINS=http://localhost:5173 ollama serve
```

If Threadz is served over HTTPS, browsers generally block plain `http://` addresses elsewhere on
your LAN. `localhost` is the reliable choice.

## Configuration

`.env.example` documents every variable.

| Variable                                                | Required      | Purpose                                             |
| ------------------------------------------------------- | ------------- | --------------------------------------------------- |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `OTP_PEPPER` | In production | Signing and hashing secrets, 32+ characters         |
| `BYO_ENCRYPTION_KEY`                                    | For BYO keys  | Encrypts users' API keys: `openssl rand -base64 32` |
| `ANTHROPIC_API_KEY` / `AZURE_OPENAI_*`                  | No            | Built-in review model                               |
| `RESEND_API_KEY`, `RESEND_FROM`                         | No            | Email delivery via [Resend](https://resend.com)     |
| `CONTACT_NOTIFY_EMAIL`                                  | Recommended   | Where contact-form messages go. Set it to your own  |
| `GOOGLE_CLIENT_ID`                                      | No            | Enables Google sign-in                              |

For Google sign-in, create an OAuth client of type **Web application** in the
[Google Cloud console](https://console.cloud.google.com/apis/credentials) and add your origin
(for local use, `http://localhost:5173`) to the authorised JavaScript origins. No redirect URI is
needed.

## Production

`docker-compose.prod.yml` runs the API and a [Caddy](https://caddyserver.com) container that
serves the web app, proxies `/api/*` and obtains a TLS certificate.

You need:

- a Linux host with Docker and ports 80 and 443 open
- a domain whose DNS A record points at it
- a Postgres 17 database
- an Azure Blob Storage account for uploaded files

```sh
cp .env.production.example .env.production
# fill in the values, then:
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

Migrations run when the API starts, so updating is `git pull` followed by the same command. On a
small VM, add swap before building.

> **Upgrading an existing install:** the migration that removed billing permanently drops the
> subscription, payment, usage and waitlist tables. Back up first if you need that data.

## Development

| Part        | Choice                                             |
| ----------- | -------------------------------------------------- |
| Web         | React 19, Vite, Tailwind v4, shadcn                |
| API         | NestJS 12 (ESM), Prisma, Postgres 17               |
| Storage     | Azure Blob (Azurite locally)                       |
| Tooling     | pnpm workspaces, TypeScript, oxlint, oxfmt, Vitest |
| Environment | Docker Compose                                     |

```
apps/api          NestJS API
apps/web          React web app (structure: UI-Guidelines.md)
packages/shared   Types, constants and pure helpers used by both
infra             Caddy config and production web image
```

```sh
pnpm install      # host tooling and git hooks
pnpm check:all    # format, lint, typecheck, architecture
pnpm test         # every workspace
```

```sh
pnpm --filter @brainstormer/api migrate   # create and apply a migration
pnpm --filter @brainstormer/api studio    # browse the data
```

Folder and note names are unique among siblings regardless of case. Prisma cannot express that, so
the initial migration adds functional indexes by hand; keep them in mind when editing migrations.

The `@brainstormer/*` package scope is the project's former name and is internal only.

## Contributing

Issues and pull requests are welcome. Start with [CONTRIBUTING.md](./CONTRIBUTING.md). Report
security problems privately, as described in [SECURITY.md](./SECURITY.md).

## License

[MIT](./LICENSE) © 2026 Shoeb Ilyas
