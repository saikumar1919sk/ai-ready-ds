# Components and states

## Using a component

1. Find it in `registry/registry.json`.
2. Read `registry/<name>.json`: `meta.props` is the full list of props (JSON Schema, with defaults and enums), `meta.slots` lists the React-node props, `meta.usage` says when to use it and what never to do.
3. Import from `@ai-ready-ds/ui`.

TypeScript rejects props and enum values that are not in the schema. Do not cast around it.

## Required states

Every contract lists `requiredStates`. The state-matrix test renders one fixture per state and fails if a state is missing, cannot be found in the DOM, or has an accessibility violation.

Enterprise states to handle in every screen you build:

| Situation | What to render |
|---|---|
| Data is loading | `DataTable status="loading"` or the component's loading state. Never a blank area. |
| There is nothing yet | `EmptyState` with a title, a reason and one action. |
| A request failed | The component's error state, saying what happened and what to do. |
| The user may not see it | `DataTable status="permission-denied"`. |
| The user may see but not do it | `Button permission="denied"` with `permissionReason`. Do not hide the action. |
| The value is fixed | `Input readOnly`. |

## Rules

- **P1** (lint) App code never contains raw `<button>`, `<input>`, `<select>`, `<textarea>`, `<table>` or `<dialog>`.
- One primary `Button` per view.
- Every `Input`, `Select` and standalone `Checkbox` sits in a `FormField` or has an accessible name.
- `DataTable` always has a `caption`.
- Button and dialog labels name the action: "Reject credit", not "OK".

## Adding a component

Write the schema and component in `<name>.tsx`, then the contract in `<name>.contract.tsx`. Set `data-ds="<name>"` and `data-state="<state>"` on the root so the state test can find each state. Register it in `contracts.ts` and `index.ts`, then run `pnpm check`.
