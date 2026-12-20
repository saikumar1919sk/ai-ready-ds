# ADR-001: Token architecture

- **Status:** Accepted
- **Date:** 2026-12-20
- **Phase:** 1

## Context

The system must serve two kinds of product UI from one token set:

- deterministic enterprise UI (an IAM console: dense tables, permissions, policy editors), and
- probabilistic AI UI (an agent control plane: confidence, provenance, quarantined untrusted text, immutable audit records).

It must also be usable by AI coding agents without drift. That means names instead of raw values, and a build that fails when a rule is broken instead of relying on review.

## Decisions

### 1. Three tiers, one direction

| Tier | Holds | Used by UI |
|---|---|---|
| Primitive | Literal values (`color.zinc.100`, `space.8`) | Never |
| Semantic | Roles that alias a primitive (`surface.raised`, `trust.untrusted`) | Yes |
| Density | Spacing, control size and font-size roles that alias a primitive | Yes |

Semantic and density tokens alias a primitive in exactly one hop. No raw values above the primitive tier, no semantic-to-semantic chains. A component tier is allowed later but must stay sparse.

### 2. Modes override aliases, never primitives

- Theme: `light` (default) and `dark`, as peer modes of the semantic colour tokens.
- Density: `comfortable` (default) and `compact`, on spacing, sizes and font sizes only.
- Colours never change with density. Primitives have no modes.

In CSS a mode is a second block of the same variable names under `[data-theme="dark"]` or `[data-density="compact"]`. Switching is one attribute, with no component re-render.

### 3. Semantic domains for AI UI sit beside status, not inside it

| Domain | Question it answers |
|---|---|
| `status` | Does the system know the outcome? |
| `trust` | Where did this content come from? |
| `confidence` | How certain is the model? (ordinal, one hue) |
| `agency` | Who acted: human, agent or system? |
| `integrity` | Can this record still change? |

`trust.untrusted` is not `status.danger`. Quarantine is containment, not failure, and conflating them teaches users that every injected document is an error. Confidence is a lightness ramp of one hue, never a green/red traffic light, and thresholds will live in tokens so UI and policy agree.

### 4. Glass is one surface role with rules

`surface.glass`, `border.glass`, `blur.glass` and `radius.glass` exist for floating chrome only: navigation, action bars, sheets, toasts. Data surfaces stay solid. The build emits a `prefers-reduced-transparency` fallback to `surface.overlay`.

### 5. Contrast is declared and enforced

`tokens/contrast-pairs.json` lists every allowed foreground/background pairing and its minimum ratio. The validator checks each pairing in both themes, compositing translucent surfaces over their worst-case backdrop. An undeclared pairing is not allowed.

Consequence already felt: seven light-mode tokens were darkened from the first draft to reach 4.5:1, and `text.muted` is not permitted on glass.

### 5a. Accent and primary action (amended in Phase 2)

*Superseded by ADR-003 (Glacier Blue): the accent is now cobalt and `status.info` is cyan.* The brand accent moved from blue to orange. `interactive.primary` is a new, neutral token for the primary button; `interactive.accent` marks focus, selection and small indicators; `text.accent` is the link colour. Blue remains for meaning only (`status.info`, `confidence.*`, `integrity.sealed`). Warning moved from amber to yellow so it is not confused with the accent. See ADR-002.

### 6. Names and prefix

- Grammar: `domain.role[.property]`, lowercase kebab-case segments.
- CSS variables are prefixed: `surface.base` becomes `--ds-surface-base`. The prefix avoids collisions with Tailwind's own theme variables (`--radius-*`, `--color-*`).
- Tailwind v4 maps utilities to those variables through `@theme inline`, and its default colour palette and radius scale are removed so non-token classes do not compile.

### 7. Source of truth and drift

`tokens/` (W3C DTCG JSON) is the source of truth for code. Figma variables mirror it. `figma-diff` compares a snapshot of the Figma variables with `tokens/` and fails on any difference in value, mode, type, CSS name or description.

## Alternatives considered

- **Reuse `status` colours for trust and confidence.** Rejected: fewer tokens, but meanings collide and agents cannot tell which to use.
- **Dark mode as separate utilities (`dark:` variants everywhere).** Rejected: doubles the surface an agent can get wrong. Mode-aware variables keep component code mode-free.
- **Figma as the only source of truth.** Rejected for now: the Variables REST API needs an Enterprise plan, so CI cannot read Figma directly. A committed snapshot plus a diff is the honest version.

## Known limits

- The snapshot is refreshed manually (Figma MCP export or Tokens Studio).
- Typography is partly tokenised: font families and the density-dependent sizes are tokens; the heading scale still uses Tailwind's default text sizes.
- Shadows are not tokens yet. The glass shadow is a single value in Figma and a Tailwind utility in the demo.
- Contrast uses WCAG 2.x ratios, not APCA.
