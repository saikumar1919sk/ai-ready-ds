# ADR-002: Component contracts and the AI pattern layer

- **Status:** Accepted
- **Date:** 2026-12-20
- **Phases:** 2 and 3

## Context

Phase 1 made tokens checkable. Components and AI-specific patterns need the same property: an agent must be able to read what exists and what is allowed, and a build must be able to prove the output followed it.

## Decisions

### 1. The contract is the source; everything else is derived

Each component has a `<name>.contract.tsx` with its props schema (Zod), required states, allowed tokens, surface kind, accessibility and usage rules, and one fixture per state. From it we derive:

- the registry file `registry/<name>.json` (shadcn-style item plus a `meta` block),
- the state-matrix test (one render and one axe run per required state),
- the token allow-list that `lint-ui` enforces.

Props types come from the schema (`z.input`), so the schema, the TypeScript types and the registry cannot disagree.

### 2. A state exists only if a test can find it

Roots carry `data-ds` and `data-state`. A required state passes when its fixture renders an element matching `[data-state~="<state>"]`, or the selector the contract names. Hover, focus-visible and active cannot be forced in jsdom, so the test requires the matching variant classes to be present.

### 3. Tokens per component are declared and enforced both ways

`lint-ui` extracts the token utilities from each source file and compares them with the contract. Using an undeclared token fails; declaring an unused one fails. This keeps "allowed tokens" in the registry true.

### 4. The primary action is neutral; the accent is a highlight

*Amended by ADR-003: the accent is now cobalt, information is cyan, and the neutral primary button is unchanged. The reasoning below applies to the original orange.*


`interactive.primary` is near-black in light and near-white in dark. `interactive.accent` (orange) marks focus, selection and small indicators, and `text.accent` is the link colour. Reasons: dark text on mid-orange and white text on orange both sit near the contrast limit, and an orange button reads as a warning in a finance tool. Warning moved from amber to yellow so the two are distinguishable, and lint rule A4 keeps them apart.

### 5. Glass has a wider but still bounded role

Glass is used for navigation, sidebars, tab lists, inspectors, action bars, dialogs, tooltips and toasts. It is forbidden for tables, forms, audit rows, traces and quarantined content (contract `surface: "solid"`, lint G1). `text.muted` is not allowed on glass (G2) because it fails AA over the accent backdrop.

### 6. AI meanings are enforced by ownership

- `trust.untrusted` may only appear in `QuarantinedContent` (A1).
- `confidence.*` colours may only appear in `ConfidenceBadge` (A2), which always writes the level in words.
- `QuarantinedContent` may not use `status.*` (A3).

Ownership rules are cheap to lint and stop the common failure: an agent reaching for red to mean "untrusted" or green to mean "confident".

### 7. Confidence thresholds are tokens

`confidence.threshold-high` (0.85) and `confidence.threshold-medium` (0.60) are semantic number tokens, exported to JavaScript. A score of 0.82 is therefore "Medium", in every screen.

### 8. Untrusted content is inert by construction

`QuarantinedContent` renders its content as a React text node. A test feeds it markup and an event handler and asserts that no element is created.

## Known limits

- **Figma and code are checked for variant and state names, not appearance.** There is no visual regression test yet.
- **No independent agent run.** The reference screens in `apps/demo` were written by the same author as the system. The with-and-without comparison is Phase 5.
- **Screen readers are untested.** Roles, labels and live regions are asserted in jsdom; nobody has listened to it.
- **Lint works on class strings.** It reads `className`, `cx(...)` and UPPER_CASE class maps. Classes built by string concatenation elsewhere are not seen.
- **`DataTable` is not virtualised.** 1,000 rows render and navigate by keyboard; tens of thousands would need windowing.
- **`npx shadcn add` is unverified.** Registry items follow the shadcn item shape, but installing from a hosted URL waits for Phase 4.
