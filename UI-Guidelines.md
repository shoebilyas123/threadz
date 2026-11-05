# UI Structure Guidelines

For an LLM coding agent working in this React codebase. Read this before creating, moving, or renaming any file under the UI source tree — it governs **where code goes**, not how it's written.

## 1. Vocabulary

- **Module** — a self-contained feature area: one directory, one `index.ts`, everything about that feature inside it (e.g. `orders/`, `billing/`).
- **Globals** — code owned by no single module: either domain-free (a formatter, a debounce hook) or app-wide infrastructure (auth, routing, nav).
- **Index** — the one file (`index.ts`) another module may import from.
- **Namespace** — a named group re-exported from an index, e.g. `Hooks`, `components`, `api`.

## 2. Directory layout

```
src/
  globals/
    shell/                 # app bootstrap, router, top-level providers — never exported
    components/{molecules,organisms}/
    hooks/*.ts
    api/*.ts
    lib/*.ts
    constants/*.ts
    types/*.ts
    data/ assets/ styles/   # optional
    index.ts
  <module>/
    components/
      molecules/*.tsx
      organisms/*.tsx
    hooks/*.ts
    api/*.ts
    lib/*.ts
    constants/*.ts
    types/*.ts
    data/ assets/ styles/   # optional
    pages/*.tsx             # routed entry points, if this project has them
    index.ts
  __tests__/                # test infrastructure ONLY — setup, mocks, render helpers
  main.tsx                  # app entry point, untouched by this spec
```

A module is a directory, not a kind-folder. Never add a top-level `hooks/`, `components/`, `utils/`, etc. that spans multiple unrelated features — each module gets its own.

## 3. Folder meanings (strict)

| Folder                            | Holds                                        | Rule                                                                                            |
| --------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `components/molecules`            | Presentational components                    | Props in, JSX out. No data hooks, no context hooks.                                             |
| `components/organisms`            | Connected components                         | May call `hooks/` — data-fetching hooks, context hooks.                                         |
| `hooks/`                          | Every `use*` function                        | Query/mutation wrappers and context hooks included. Nothing named `useX` lives anywhere else.   |
| `api/`                            | Plain request functions, query-key factories | No hooks here.                                                                                  |
| `lib/`                            | Pure functions                               | No JSX, no side effects beyond what the function states.                                        |
| `constants/`                      | Reusable values, including config            | No functions.                                                                                   |
| `types/`                          | Type/interface declarations only             | Must not export a runtime value.                                                                |
| `data/` _(optional)_              | Static datasets                              |                                                                                                 |
| `assets/`, `styles/` _(optional)_ | Non-code files                               | Never exported from an index.                                                                   |
| `pages/`                          | One file per route                           | Exempt from the rules below except file size. Keeps a default export (needed for lazy loading). |

A file that mixes kinds (e.g. a formatter plus a component) is split by kind when created or moved — never left mixed.

## 4. The index rule

Every module has exactly one `index.ts` — the only file another module may import from. Every resource folder inside it also gets an `index.ts`, listing **only what another module actually uses**:

```ts
// orders/hooks/index.ts — only what other modules use
export { useOrder } from './use-order';

// orders/index.ts — the module's full surface
export * as Hooks from './hooks';
export * as components from './components';
export * as api from './api';
export * as lib from './lib';
export * as constants from './constants';
export type * as types from './types';

// a consumer in another module
import { Hooks, components } from '@/orders';

const order = Hooks.useOrder(id);
return <components.OrderStatusPill status={order.status} />;
```

- Within a module, files import each other **directly by relative path**, never through the module's own index — importing your own index is a cycle.
- Cross-module imports go through the _other_ module's index only — never reach into `@/other-module/hooks/use-thing` directly.
- `globals/index.ts` never exports `shell/` — exporting the app bootstrap would create router → module → globals → router, a cycle.
- `import * as mod from '@/module'` is **banned**. Import namespaces by name: `import { Hooks, components } from '@/module'`. On a clash, alias with the module name: `Hooks as OrdersHooks`.
- Pages are exempt entirely: no index exports a page, and only the router imports one, lazily — `lazy(() => import('@/orders/pages/order-detail'))`.

## 5. Why `Hooks` is capitalised and nothing else is

Most hook-call lint rules (`eslint-plugin-react-hooks`, oxlint's `react-hooks/rules-of-hooks`) flag `X.useY()` as a hook call only when `X` starts with a capital letter — deliberately, so calls like `jest.useFakeTimers()` aren't mistaken for hooks. A lowercase `hooks.useOrder()` is invisible to that check, so a conditional or out-of-order hook call behind a lowercase namespace would pass lint silently.

Three rules follow:

1. The hooks namespace is always `Hooks`. Every other namespace (`components`, `api`, `lib`, `constants`, `data`) stays lowercase.
2. **Every `use*` function lives in a `hooks/` folder** — not in `api/`, not inline in a component.
3. `import * as` from a module index is banned (§4) — it would let `mod.Hooks.useX()` slip past the same check.

Confirm this against the project's actual linter before relying on it; the mechanism is specific to `eslint-plugin-react-hooks` and oxlint's rule.

## 6. Exports

Named exports everywhere, one subject per file. **The only exception is a route page**, which keeps a default export — most lazy-loading APIs (`React.lazy`, dynamic `import()`) resolve only a module's default export.

```ts
// ✅ orders/hooks/use-order.ts
export function useOrder(id: string) {
  /* ... */
}

// ✅ orders/pages/order-detail.tsx — the one exception
export default function OrderDetailPage() {
  /* ... */
}
```

No file re-exports another module's symbols from inside a component or hook file.

## 7. Imports

- Relative `./` only within the same directory.
- Everything else through an alias to the module root (`@/<module>`) or the globals root (`@/globals`), landing on that module's `index.ts`.
- If the UI is split across packages (e.g. a shared component package consumed by several apps), a package importing its own modules uses its own package-name alias (`@scope/shared-ui/<module>`), restricted to module indexes only — never a path alias like `@/`, which resolves differently inside the package than inside a consumer.
- A package's build-tool path aliases must resolve to exactly the same entries as its published `package.json` `exports` map. A mismatch is how a file quietly becomes unreachable from one consumer while still compiling for another.

## 8. Tests

Colocated: `x.test.ts(x)` sits beside `x.ts(x)`, same directory, same package. `__tests__/` holds only shared test infrastructure — setup files, mocks, render helpers — never test files themselves.

A test mocks the leaf file it exercises, never an index — mocking an index hides which module a dependency came from and drags its whole surface into the test.

## 9. File size

Warn at 400 lines, fail at 600. A flat lower cap forces cohesive modules apart; a higher one stops catching genuine god-files. Split an oversized file only where a real seam exists.

## 10. Cycles

None of the above is safe without a cycle check in CI — an import-graph walker that fails the build on any loop, and specifically on (a) a module importing its own index, and (b) `globals` exporting the app shell. Index files make cycles easy to create by accident: a hook in module A imports module B's index, which renders a component that imports module A's index back. Ship the check with a planted-violation self-test, so the detector is proven to actually catch something.

## 11. Introducing this into an existing codebase

- **Every new file follows this spec from day one**, whatever state the rest of the package is in.
- A legacy file may be edited in place without being moved.
- A legacy file moves into the new structure only as part of a dedicated, reviewed migration step for its module — never as a side effect of an unrelated feature PR.
- CI allowlists existing legacy paths and rejects any **new** file that doesn't match this structure, so drift cannot keep accumulating mid-migration.

## 12. Before creating a file, ask

1. Domain-free or used app-wide? → `globals/`. Otherwise → the owning module.
2. What kind — component, hook, api call, pure function, constant, type, static data? → that folder, never mixed.
3. Does another module need it? → add that one symbol to the relevant sub-folder index, then to the module's root index under the right namespace. Nothing else becomes public by accident.
4. Is it a `use*` function? → `hooks/`, wherever else it might have been tempting to put it.
5. Is it a routed page? → `pages/`, default export, never placed in any index.
