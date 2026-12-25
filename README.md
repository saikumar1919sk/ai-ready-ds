# Groundwork

An AI-ready design system: humans and AI coding agents can both read it and be checked against it.

The docs site is live at https://groundwork-ui.vercel.app.

**Status:** Phases 1 to 3 complete (tokens, 13 core components, 8 AI patterns, agent rules, lint), on the Glacier Blue theme. Phase 4, the docs site (`apps/docs`), is live and has been tested: see `docs/proof/b-docs-site.md`. Phase 5, the with-and-without proof test, is done: 12 trials showed no measured advantage for the system. Both arms tied on accessibility, safety and coverage, and a blind AI reviewer preferred the baseline's clarity and spacing. See `docs/proof/c-results.md`.

## Quick start

```bash
pnpm install
pnpm check      # every gate, in order
pnpm demo:dev   # reference screens at http://localhost:5173
pnpm docs:dev   # docs site at http://localhost:3200
```

## What is here

```
CLAUDE.md                       rules for coding agents; start here
.claude/rules/                  tokens, components, AI patterns, accessibility
figma/
  variables.snapshot.json       export of the Figma variables
  components.snapshot.json      export of the Figma component sets (variant properties)
tokens/                         W3C DTCG tokens: the hand-authored source of truth
  primitives/ semantic/ themes/ density/
  contrast-pairs.json           declared foreground/background pairings
packages/tokens/
  scripts/validate.mjs          structure, naming, tiers, aliases, modes, contrast
  scripts/build.mjs             Style Dictionary build + Tailwind theme + types + registry
  scripts/figma-diff.mjs        fails if Figma variables and tokens/ disagree
  dist/                         generated: tokens.css, tailwind.css, tokens.d.ts, values.js
packages/ui/
  src/components/               13 core components, each with a .contract.tsx
  src/patterns/                 8 AI patterns, each with a .contract.tsx
  src/contracts.test.tsx        state-matrix + axe test, generated from the contracts
  src/behaviour.test.tsx        keyboard, focus, announcements, inert untrusted text
  scripts/build-registry.ts     contracts -> registry/*.json
  scripts/theme-item.ts         tokens -> registry/theme.json, installed with every component
  scripts/lint-ui.mjs           token and rule lint (T1-T3, G1-G3, A1-A4, P1, H1)
  scripts/figma-components-diff.ts   fails if Figma variants and code props disagree
registry/                       generated: tokens.json, registry.json, one file per component
apps/demo/                      FinOps approval and IAM users screens, built only from the registry
  src/screens.test.tsx          screen-level axe and landmark test, every screen in light and dark
apps/docs/                      the docs site (Next.js): tokens, components, patterns, /for-agents, /proof
  scripts/generate-public.ts    before each build: /r/*.json, /llms.txt, /llms-full.txt into public/
  vercel.json                   install and build commands for Vercel
docs/adr/                       decisions and their reasons
proof/                          the with-and-without test: creates trial folders and scores them; not part of the gate
```

## The gate

`pnpm check` runs these in order and stops at the first failure.

| Step | Fails when |
|---|---|
| `tokens:validate` | A token breaks naming, tier or alias rules, lacks a mode, or a declared pairing misses its contrast minimum |
| `tokens:build` | The Style Dictionary build errors |
| `tokens:diff` | A Figma variable and a token differ in value, mode, type, CSS name or description |
| `ui:typecheck` | A prop or enum value is used that the schema does not define; or a contract's props, slots, callbacks and native attributes differ from the component's real props (M1) |
| `ui:registry` | A contract cannot be serialised |
| `ui:lint` | Raw values, non-token utilities (including any shadow other than `shadow-glass`), undeclared tokens, glass on data, glow outside a decorative layer, trust or confidence colours outside their pattern, raw HTML controls in app code, a heading without the size and weight of its level |
| `ui:figma` | A Figma component set and its contract differ in name, description, variant props or states |
| `ui:test` | A required state has no fixture, cannot be found in the DOM, or has an axe violation; or a behaviour test fails |
| `demo:typecheck`, `demo:build` | The reference app does not compile |
| `docs:typecheck`, `docs:build` | The docs site does not compile, or a page cannot read a fact it shows (a document lost the heading or table it is read from) |
| `docs:test` | A registry item is not served or is not a valid shadcn registry item, `/llms.txt` links to a missing file, the lint example stops failing, or a `/proof` reader disagrees with the repository |
| `demo:test` | A screen, in light or dark, has an axe violation, a second `<main>` or `<h1>`, its own page background, padding or glow, or is missing from the navigation; a FinOps screen, once approved, shows the audit entry twice, leaves a step waiting, or does not announce the decision exactly once |

## Using it

```css
@import "tailwindcss";
@import "@ai-ready-ds/tokens/tokens.css";
@import "@ai-ready-ds/tokens/tailwind.css";
```

```tsx
import { ApprovalWorkbench, Button, DataTable } from '@ai-ready-ds/ui';
```

- `data-theme="light | dark"` and `data-density="comfortable | compact"` on any ancestor switch modes. Components contain no mode logic.
- Tailwind's colour palette and radius scale are removed. `bg-red-500` and `rounded-lg` do not compile.
- The theme is Glacier Blue: pure white base, soft `glow-*` light, blue-tinted hairlines, a cobalt accent for focus, selection and links, a neutral primary button, and `shadow-glass` (cobalt-tinted) as the only shadow. See ADR-003.

### In another project

In a Next.js app with Tailwind v4 and shadcn set up:

```bash
npx shadcn@latest add https://groundwork-ui.vercel.app/r/confidence-badge.json
```

The `theme` item comes with every component. It adds the tokens to the app's CSS file, where dark mode follows shadcn's `.dark` class or `data-theme="dark"`.

## For AI agents

Start at https://groundwork-ui.vercel.app/llms.txt; https://groundwork-ui.vercel.app/for-agents explains the steps. In the repository, read `CLAUDE.md`, then `registry/registry.json`, then the `registry/<name>.json` files you need. Each one lists the exact props, required states, allowed tokens, accessibility contract and usage rules.

## Keeping Figma and code in step

- **Variables:** change in Figma, refresh `figma/variables.snapshot.json`, run `pnpm tokens:seed`, then `pnpm check`.
- **Components:** variant property names are the code prop names, and the `state` property lists the contract's required states. Refresh `figma/components.snapshot.json` after editing a set.

Both snapshots are refreshed through the Figma MCP connection. Figma's Variables REST API is limited to Enterprise plans, so CI cannot read the file directly.

## Deploying the docs site

The docs site is a Next.js app in `apps/docs`, in a pnpm workspace. Every page is prerendered: the build reads `registry/`, `docs/`, `.claude/rules/` and the packages, so it needs the whole repository, not only `apps/docs`.

The site is deployed on Vercel at https://groundwork-ui.vercel.app, from `main`: each merge is deployed. The settings it needs:

| Setting | Value |
|---|---|
| Root Directory | `apps/docs`, with "Include source files outside of the Root Directory in the Build Step" on (the default) |
| Framework Preset | Next.js |
| Install and build commands | Leave the defaults. `apps/docs/vercel.json` sets `pnpm install --frozen-lockfile` and `pnpm run build`, which generates `/r`, `/llms.txt` and `/llms-full.txt` before `next build` |
| Node.js version | 22.x, as in CI |
| Environment variables | `ENABLE_EXPERIMENTAL_COREPACK=1`, so Vercel uses the pnpm version in `packageManager`. `NEXT_PUBLIC_SITE_URL=https://groundwork-ui.vercel.app` |

`NEXT_PUBLIC_SITE_URL` has no trailing slash and is read at build time, so changing it needs a redeploy. With it, links in `/llms.txt` are absolute and served registry items name their dependencies on this registry by full address, so `npx shadcn add` fetches our `cx` and components, not shadcn's. Without it, as in a local build, links are relative and install commands use the address the page was opened at. See `apps/docs/.env.example`. If the address changes, also update `homepage` in the root `package.json` and the documentation links in Figma.

## Known limits

- `npx shadcn init` adds its own `button.tsx`, so installing this registry's Button after it needs `--overwrite`. That replaces shadcn's Button, and shadcn components that rely on its variants or sizes will need changes.
- Installed components use the app's fonts, not Geist, and `w-xs` in the app becomes the 4px token. Tailwind's other widths, colours and radii are unchanged.
- No visual regression test. Figma and code are compared by names and options, not pixels.
- No real screen-reader testing. Roles, labels and live regions are asserted in jsdom.
- The reference app was written by the same author as the system. The independent agent comparison is in `docs/proof/c-results.md`: a small sample, one model and an AI reviewer, with no measured advantage for the system.
- The reference app (`apps/demo`) uses Vite; the docs site (`apps/docs`) uses Next.js.
- The glass shadow is only partly a token: its colours are tokens, but its offsets and blur are fixed in the token build script.
