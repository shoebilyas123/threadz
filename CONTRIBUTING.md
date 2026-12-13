# Contributing to Threadz

Thanks for helping out. For anything larger than a small fix, open an issue first so we can agree
on the approach.

## Setup

Follow the [quickstart](./README.md#quickstart), then run `pnpm install` for host tooling and git
hooks.

## Workflow

1. Fork the repository and branch from `main`, named `<you>/<short-description>`.
2. Use [conventional commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`...
3. Before opening a pull request, both of these must pass:

   ```sh
   pnpm check:all
   pnpm test
   ```

## Code conventions

- Follow the existing style. Reuse shared UI, types and helpers instead of duplicating them.
- New files in `apps/web` must follow [UI-Guidelines.md](./UI-Guidelines.md). `pnpm check:arch`
  enforces it.
- Give new functions a short JSDoc comment (description, params, returns). Avoid other comments
  unless they explain something the code cannot.
- Schema changes need a Prisma migration.
- Add or update tests for behaviour you change.

By contributing you agree that your work is released under the [MIT license](./LICENSE).
