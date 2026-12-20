# AI-Ready Design System & Live Token Registry

A design system that humans and AI coding agents can both read and be checked against.

**Status:** Phases 1 to 3 complete (tokens, 12 core components, 8 AI patterns, agent rules, lint), on the Glacier Blue theme. Phase 4 (docs site on Vercel) and Phase 5 (the with-and-without proof test) are not started.

## Quick start

```bash
pnpm install
pnpm check      # every gate, in order
pnpm demo:dev   # reference screens at http://localhost:5173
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
  src/components/               12 core components, each with a .contract.tsx
  src/patterns/                 8 AI patterns, each with a .contract.tsx
  src/contracts.test.tsx        state-matrix + axe test, generated from the contracts
  src/behaviour.test.tsx        keyboard, focus, announcements, inert untrusted text
  scripts/build-registry.ts     contracts -> registry/*.json
  scripts/lint-ui.mjs           token and rule lint (T1-T3, G1-G3, A1-A4, P1, H1)
  scripts/figma-components-diff.ts   fails if Figma variants and code props disagree
registry/                       generated: tokens.json, registry.json, one file per component
apps/demo/                      FinOps approval and IAM users screens, built only from the registry
  src/screens.test.tsx          screen-level axe and landmark test, every screen in light and dark
docs/adr/                       decisions and their reasons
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

## For AI agents

Read `CLAUDE.md`, then `registry/registry.json`, then the `registry/<name>.json` files you need. Each one lists the exact props, required states, allowed tokens, accessibility contract and usage rules.

## Keeping Figma and code in step

- **Variables:** change in Figma, refresh `figma/variables.snapshot.json`, run `pnpm tokens:seed`, then `pnpm check`.
- **Components:** variant property names are the code prop names, and the `state` property lists the contract's required states. Refresh `figma/components.snapshot.json` after editing a set.

Both snapshots are refreshed through the Figma MCP connection. Figma's Variables REST API is limited to Enterprise plans, so CI cannot read the file directly.

## Known limits

- The docs site and hosted registry URLs do not exist yet. `npx shadcn add <url>` is untested.
- No visual regression test. Figma and code are compared by names and options, not pixels.
- No real screen-reader testing. Roles, labels and live regions are asserted in jsdom.
- The reference app was written by the same author as the system. The independent agent comparison is Phase 5.
- The reference app uses Vite. Next.js arrives with the docs site in Phase 4.
- Shadows are not tokens yet.
