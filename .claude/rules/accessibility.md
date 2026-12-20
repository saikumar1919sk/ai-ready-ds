# Accessibility

Each contract has an `a11y` block: the role, the keyboard behaviour and what is announced. Build to it.

## Checked automatically

- axe runs on every required state of every component and pattern. Any violation fails the build.
- Colour contrast is checked on the tokens (`pnpm tokens:validate`), for every declared pairing in light and dark, including text on glass over its worst-case backdrop.
- Behaviour tests cover focus movement in `Dialog`, arrow keys in `Tabs` and `DataTable`, `aria-busy` while loading or streaming, the permission reason on a denied `Button`, and the "Review requested" status message in `ApprovalWorkbench`.

## Rules

- Meaning is never carried by colour alone. Every dot or icon has a word next to it.
- Every interactive element is reachable by keyboard and shows the focus ring (`focus-visible:outline-border-focus`).
- Icons are `aria-hidden`. An icon-only control has an `aria-label`.
- New content that matters is announced: `role="status"` for routine results, `role="alert"` for errors and conflicts.
- Streaming output sets `aria-busy` until it completes, so it is read once.
- `QuarantinedContent` never takes focus by itself and never auto-expands.
- Animation respects `motion-reduce`. Glass falls back to a solid surface under `prefers-reduced-transparency`.

## Not checked automatically

- Real screen-reader output. The roles and labels are tested; the spoken experience in VoiceOver, NVDA or JAWS has not been.
- Colour contrast of composed screens. Tokens are checked in declared pairings; an undeclared pairing in app code is a bug the lint does not see.
