# Components and states

## Using a component

1. Find it in `registry/registry.json`.
2. Read `meta` in `registry/<name>.json`. Together these four keys are every prop the component accepts:

   | Key | What it lists |
   |---|---|
   | `meta.props` | Value props, as JSON Schema with defaults and enums. |
   | `meta.slots` | Props that take a React node, or a function that returns one (`children`, `footer`, `renderCell`). |
   | `meta.callbacks` | Event handlers the component defines, each with its signature and when it fires (`onApprove`, `onOpenChange`). |
   | `meta.native` | `null`, or the HTML element the remaining props are spread onto. See "Native attributes". |

   `meta.className` says whether `className` is accepted. `meta.usage` says when to use the component and what never to do.
3. Import from `@ai-ready-ds/ui`.

TypeScript rejects props and enum values that are not listed. Do not cast around it.

Rule **M1** (checked by `tsc`, in `packages/ui/src/lib/contract.ts`) keeps this true: a contract that lists a prop the component does not accept, or misses one it does, does not compile.

## Native attributes

Seven components spread their remaining props onto one HTML element. For these, every attribute and event handler of that element is accepted and reaches it unchanged, apart from the exceptions in the table.

| Component | Element | Passes through, for example | Exceptions |
|---|---|---|---|
| `Input` | `<input>` | `value`, `defaultValue`, `onChange`, `onBlur`, `placeholder`, `type`, `name`, `id`, `required`, `autoComplete`, `aria-*`, `data-*`, `className` | `size`, `disabled`, `readOnly` are the design-system props of the same name. `aria-invalid` is set from `invalid`. |
| `Textarea` | `<textarea>` | `value`, `defaultValue`, `onChange`, `onBlur`, `placeholder`, `rows`, `maxLength`, `name`, `id`, `required`, `aria-*`, `data-*`, `className` | `disabled` and `readOnly` are the design-system props of the same name. `size` is the design-system prop (`md` or `sm`). `rows` defaults to 3. `aria-invalid` is set from `invalid`. |
| `Select` | `<select>` | `value`, `defaultValue`, `onChange`, `name`, `id`, `required`, `aria-*`, `data-*`, `className` | No `children`: pass `options`. `placeholder` is the design-system prop (a disabled first option). `size` and `disabled` are the design-system props. `aria-invalid` is set from `invalid`. |
| `Checkbox` | `<input type="checkbox">` | `onChange`, `name`, `value`, `id`, `required`, `aria-*`, `data-*`, `className` | No `type`. `checked`, `defaultChecked` and `disabled` are the design-system props. `aria-invalid` is set from `invalid`. |
| `Button` | `<button>` | `onClick`, `type` (defaults to `button`), `name`, `value`, `form`, `aria-*`, `data-*`, `className` | `disabled` is the design-system prop. `onClick` does not fire while `loading`, `disabled` or `permission="denied"`. A denied button with `aria-describedby` is described by that element and does not add `permissionReason` itself. |
| `Badge` | `<span>` | `id`, `title`, `aria-*`, `data-*`, `className` | None. |
| `ConfidenceBadge` | `<span>` | `id`, `title`, `aria-*`, `data-*`, `className` | None. |

`Input`, `Textarea`, `Select`, `Checkbox` and `Button` forward `ref` to the element. Every other component has `meta.native: null` and accepts only its own props, slots and callbacks; an `aria-*` or `data-*` attribute on those is a type error.

`FormField` passes its child function `{ id, aria-describedby, invalid, required, disabled }`. Spread the whole object onto `Input`, `Textarea` or `Select` (`{(c) => <Input {...c} value={v} onChange={…} />}`); on `Checkbox` too. Do not put `placeholder` text in place of a label.

## Required states

Every contract lists `requiredStates`. The state-matrix test renders one fixture per state and fails if a state is missing, cannot be found in the DOM, or has an accessibility violation.

Enterprise states to handle in every screen you build:

| Situation | What to render |
|---|---|
| Data is loading | `DataTable status="loading"` or the component's loading state. Never a blank area. |
| There is nothing yet | `EmptyState` with a title, a reason and one action. |
| A request failed | The component's error state, saying what happened and what to do. |
| The user may not see it | `DataTable status="permission-denied"`. |
| The user may see but not do it | `Button permission="denied"` with `permissionReason`. Do not hide the action. If the reason is already visible beside the button, pass its id as `aria-describedby` and leave `permissionReason` out. |
| The screen must show one of these states | Take the state as a prop, with its default in the `fixture` object at the top of the file. Never add a control to the screen that switches between states; the shell's Scenario select does that. See "Permissions and scenarios" in `CLAUDE.md`. |
| The text runs to several lines | `Textarea` in a `FormField`. Use `Input` for a single-line value. |
| The value is fixed | `Input readOnly` or `Textarea readOnly`. |

## Rules

- **P1** (lint) App code never contains raw `<button>`, `<input>`, `<select>`, `<textarea>`, `<table>` or `<dialog>`. A raw `<textarea>` is banned in design-system source too: the only file that may render one is `packages/ui/src/components/textarea.tsx`.
- One primary `Button` per view.
- Every `Input`, `Textarea`, `Select` and standalone `Checkbox` sits in a `FormField` or has an accessible name.
- `DataTable` always has a `caption`.
- Button and dialog labels name the action: "Reject credit", not "OK".

## Adding a component

Write the schema and component in `<name>.tsx`, then the contract in `<name>.contract.tsx`. In the contract, set `component` and list every non-schema prop: nodes in `slots`, event handlers in `callbacks` (start each description with the signature), `className: true`, and `native: { element, omitted }` if the rest is spread onto an element. If the list and the component's props disagree, `tsc` fails with "M1 meta drift" and names the props. Set `data-ds="<name>"` and `data-state="<state>"` on the root so the state test can find each state. Register it in `contracts.ts` and `index.ts`, then run `pnpm check`.
