# Groundwork: rules for coding agents

This repository is Groundwork, an AI-ready design system whose rules are machine-checked. Read this file, then the registry, before writing UI.

## Where the facts live

| Need | Read |
|---|---|
| Which components and patterns exist | `registry/registry.json` |
| One component's props, slots, callbacks, native attributes, states, tokens, accessibility and usage | `registry/<name>.json`, under `meta` |
| How a screen fits into the app | "Screens", below |
| Which tokens exist and what they mean | `registry/tokens.json` |
| Detailed rules by topic | `.claude/rules/*.md` |

The registry is generated from `packages/ui/src/**/*.contract.tsx` and `tokens/`. Never edit `registry/` or `packages/tokens/dist/` by hand.

**Read `meta`, not `files[].content`.** Each registry item also embeds the component's source in `files[].content`. That is there for installing the component into another project. It is not for reading: `meta` is the interface, and it is checked against the component's real props, so anything you may pass is listed there. If `meta` does not answer a question, say so; do not go to the source for an answer.

## Non-negotiables

1. **Build from the registry.** In app code use components from `@ai-ready-ds/ui`. Never write a raw `<button>`, `<input>`, `<select>`, `<textarea>`, `<table>` or `<dialog>`.
2. **Use only props that exist.** They are in `registry/<name>.json` under `meta`: `props` (values, with enums and defaults), `slots` (React nodes), `callbacks` (event handlers, with signatures) and `native` (the HTML element whose attributes pass through, if any). Do not invent props, variants or sizes. If something is missing, say so instead of adding it.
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

It runs, in order: token validation and contrast, token build, Figma drift check, TypeScript (which includes the meta drift check, M1), registry build, `lint-ui`, the state-matrix and behaviour tests, then the demo app type-check, the screen test and the build. Each failure names the file, the rule and the fix. Fix the cause; do not weaken a rule, delete a test or edit generated files.

## Screens

A screen is one file in `apps/demo/src/screens/`. The shell, `apps/demo/src/app.tsx`, renders it as a tab panel inside the page's only `<main>`. The shell already provides the page: the white base, the three glow layers, the padding, the glass header with the Scenario select and the theme and density switches, and the `<h1>`.

- **No `<main>`.** The root of a screen is a plain `<div className="flex flex-col gap-lg">`. Use `<section>` with `aria-label` or `aria-labelledby` for its parts.
- **No page background, no page padding, no full-height root.** Nothing like `bg-surface-base`, `p-xl` or `min-h-screen` on the root. Cards inside the screen still use `bg-surface-raised` and their own padding.
- **No glow layers.** The shell has them. A second set covers the first.
- **No theme or density code.** The shell sets `data-theme` and `data-density`.
- **Headings start at `<h2>`.** The shell owns the one `<h1>`, the page title, which uses `text-heading-page font-semibold`. In a screen, section headings (`<h2>`) use `text-heading-section font-semibold`, and card, panel and dialog headings (`<h3>`) use `text-heading-card font-medium`. `ApprovalWorkbench` renders its own `<h2>` from `itemId` and `title`, so do not repeat that title above it. Lint rule **H1** fails an `<h1>`, `<h2>` or `<h3>` that does not use the utilities of its level. If a heading looks too large or too small, it is the wrong level: change the element, not the size.
- **Export.** One named export per file, a PascalCase component (`export function IamUsers()`), in a kebab-case file (`iam-users.tsx`). No default export.
- **Navigation.** In `app.tsx`: import the component and add one entry to the `screens` array: `{ value, label, scenarios }`. The tab and the panel are built from it. A file in `screens/` that is not in the navigation fails the screen test.
- **Permissions and scenario state are props.** See "Permissions and scenarios", below. A screen never renders a control that switches them.

### Permissions and scenarios

A screen does not know who the user is or what happened before it opened. It is told, through props: what the user may do (`canApprove`), and which situation it is showing (`view="loading"`, `creditAttempts={2}`).

- **Props, with defaults from a fixture.** Declare the props on the screen component. Put their default values in one object named `fixture` at the top of the file, and use it for the defaults: `export function FinopsAgentTest({ canApprove = fixture.canApprove }: { canApprove?: boolean })`. Rendered with no props, the screen shows the fixture. Write the props type inline; the file still has one export.
- **No switches in the screen.** Never add a checkbox, button, select or "demo control" that changes a permission or a scenario. A screen shows one state at a time, the one its props describe. Controls that belong to the task itself, such as filters or the decision buttons, are not switches.
- **The shell's Scenario select shows the other states.** `app.tsx` has the page's only Scenario select, in the header, outside the screens. Each entry in `screens` lists `scenarios: [{ value, label, panel }]`, where `panel` is the screen with that scenario's props (`<FinopsAgentTest canApprove />`). The first scenario passes no props. To show another state in the demo, add a scenario there. Choosing a scenario remounts the screen, so nothing is carried over.
- **Show what the props say.** `canApprove={false}` becomes `ApprovalWorkbench permission="denied"` with `permissionReason`. Show `IdempotencyBanner` only when the props say a retry happened.

`ApprovalWorkbench permission="denied"` disables only the approve button. Reject and Request review stay enabled. The workbench shows `permissionReason` itself, once, in its decision bar, and the approve button points to it. So pass the reason as `permissionReason` and do not write it anywhere else on the screen.

`ApprovalWorkbench` also has the reviewer note built in: a `Textarea` labelled "Reviewer note". Do not add a note field of your own. `onApprove`, `onReject` and `onRequestReview` each receive the note text; save it with the audit entry. To control the note from the screen, pass `note` and `onNoteChange`.

`ApprovalWorkbench` renders its evidence itself, from its props. Pass the data and do not render the same thing again beside it:

| Prop | What the workbench renders |
|---|---|
| `itemId`, `title` | Its own `<h2>` |
| `confidence` | A `ConfidenceBadge` |
| `citations` | A list of `CitationChip`, labelled "Sources" |
| `quarantined` | One `QuarantinedContent` block per item |
| `steps` | An `ExecutionTrace` |
| `note`, `defaultNote` | The reviewer note, a `Textarea` |
| `audit` | An `AuditLogRow`, under the note |

When the decision is made, do three things: pass the new `decision`; pass the decision's audit entry as `audit`; and change the step that was `pending` to `done` or `failed`. **Never repeat the `audit` entry in another list on the same screen.** The workbench is where it is shown. A list of other entries leaves it out.

Request review is shown only when `onRequestReview` is passed. After it is called the workbench confirms by itself: a `role="status"` message, "Review requested", and Request review is disabled until the reviewer edits the note, so the same request cannot be sent twice. Record the request; do not add a confirmation of your own. If saving can fail, return the promise from `onRequestReview`: the workbench confirms only when it resolves, and shows nothing when it rejects, so show the error yourself. The confirmation belongs to one `itemId`; a new item starts clean.

`AuditLogRow` takes the reviewer note as `note` and shows it on a second line. Put the note there, never into `action`. Pass `at` as the raw ISO 8601 timestamp, ending in `Z` or an offset: the row formats it for reading ("20 Dec 2026, 14:06:41 UTC") inside a `<time>` whose `dateTime` keeps the raw value. Do not format it yourself. A value without `Z` or an offset is shown exactly as given, because it does not name one instant.

A list of "recent" audit entries shows the newest N, newest first, whatever their integrity, and links to the full log. It may leave older entries out. The full log never hides an entry: sealed and superseded entries always stay in it.

The screen test (`apps/demo/src/screens.test.tsx`) renders the shell with each screen, in light and in dark, runs axe on the whole page, and fails on a second `<main>`, a second or missing `<h1>`, page background or padding on a screen root, or a glow layer inside a screen. It checks that the page has one Scenario select, in the header. It also takes each FinOps screen to a decided state: it clicks Approve, then fails if the decision's audit entry is on the page more than once, if a step still says "Waiting for approval", or if the decision is announced by more or fewer than one new status message. A new screen with an `ApprovalWorkbench` is added to the `FINOPS` list in that file. It runs in jsdom, so it does not check colour contrast or layout.

## Changing the system itself

- **New component or pattern:** write `<name>.tsx` with a Zod schema, then `<name>.contract.tsx` with the component itself (`component`), required states, tokens, accessibility, usage and one fixture per state. List every prop the component accepts: values in the schema, nodes in `slots`, event handlers in `callbacks`, `className: true` if it takes one, and `native` if it spreads the rest onto an element. `tsc` fails with "M1 meta drift" and the prop names if the contract and the component's props disagree. Add it to `packages/ui/src/contracts.ts` and `src/index.ts`. The tests and the registry entry follow from the contract.
- **New token:** add the variable in Figma, refresh `figma/variables.snapshot.json`, run `pnpm tokens:seed`, declare its contrast pairings in `tokens/contrast-pairs.json`.
- **Most requests are compositions.** Before proposing a new component, check whether existing ones compose into it.
