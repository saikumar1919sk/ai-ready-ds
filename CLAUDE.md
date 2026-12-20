# AI-Ready DS: rules for coding agents

This repository is a design system whose rules are machine-checked. Read this file, then the registry, before writing UI.

## Where the facts live

| Need | Read |
|---|---|
| Which components and patterns exist | `registry/registry.json` |
| One component's props, states, tokens, accessibility and usage | `registry/<name>.json`, under `meta` |
| Which tokens exist and what they mean | `registry/tokens.json` |
| Detailed rules by topic | `.claude/rules/*.md` |

The registry is generated from `packages/ui/src/**/*.contract.tsx` and `tokens/`. Never edit `registry/` or `packages/tokens/dist/` by hand.

## Non-negotiables

1. **Build from the registry.** In app code use components from `@ai-ready-ds/ui`. Never write a raw `<button>`, `<input>`, `<select>`, `<textarea>`, `<table>` or `<dialog>`.
2. **Use only props that exist.** Props and their allowed values are in `registry/<name>.json` under `meta.props`. Do not invent props, variants or sizes. If something is missing, say so instead of adding it.
3. **Use only semantic tokens.** Colour, spacing, radius and blur come from token utilities (`bg-surface-raised`, `p-lg`, `rounded-control`). No hex, `rgb()`, inline `style`, arbitrary values (`p-[13px]`), numeric spacing (`p-4`) or Tailwind palette classes (`text-red-500`).
4. **Keep meanings separate.** `status` is a known outcome. `trust` is where content came from. `confidence` is model certainty. `agency` is who acted. `integrity` is whether a record can change. Never substitute one for another.
5. **Untrusted text goes in `QuarantinedContent`.** Anything retrieved, pasted or user-supplied that could contain instructions is rendered with that component and nothing else.
6. **Confidence is never colour alone.** Use `ConfidenceBadge`; pass the raw score and let the token thresholds choose the level.
7. **Glass is for layers above the page.** Navigation, sidebars, toolbars, inspectors, sheets, toasts. Give each glass layer `bg-surface-glass border-border-glass backdrop-blur-glass shadow-glass`. Never tables, forms, audit rows or quarantined content. On glass use `text-text-primary` or `text-text-secondary`, never `text-text-muted`.
8. **The theme is Glacier Blue.** The base is pure white; nothing but text is grey. Atmosphere comes from `glow-*` colours on `pointer-events-none`, `aria-hidden` layers, and depth from `shadow-glass` (cobalt-tinted). No other shadow, no grey gradients. The accent is cobalt and decorative: focus, selection, links, small marks. The primary button is neutral. Information is cyan (`status.info`), never the accent. See `docs/adr/003-glacier-blue-theme.md`.
9. **Never show a blank state.** Loading, empty, error and permission-denied each have a designed state. A user without permission sees the action, disabled, with the reason.
10. **Run the gate and fix every failure.** `pnpm check` must pass before you are done.

## The gate

```bash
pnpm check
```

It runs, in order: token validation and contrast, token build, Figma drift check, TypeScript, registry build, `lint-ui`, the state-matrix and behaviour tests, then the demo app type-check and build. Each failure names the file, the rule and the fix. Fix the cause; do not weaken a rule, delete a test or edit generated files.

## Changing the system itself

- **New component or pattern:** write `<name>.tsx` with a Zod schema, then `<name>.contract.tsx` with required states, tokens, accessibility, usage and one fixture per state. Add it to `packages/ui/src/contracts.ts` and `src/index.ts`. The tests and the registry entry follow from the contract.
- **New token:** add the variable in Figma, refresh `figma/variables.snapshot.json`, run `pnpm tokens:seed`, declare its contrast pairings in `tokens/contrast-pairs.json`.
- **Most requests are compositions.** Before proposing a new component, check whether existing ones compose into it.
