# Tokens

Source of truth: `registry/tokens.json`. Tokens marked `"usable": false` are primitives and must not appear in UI code.

## Utilities

| Purpose | Pattern | Examples |
|---|---|---|
| Colour | `{bg,text,border,outline,ring,fill,stroke}-<token>` | `bg-surface-raised`, `text-text-secondary`, `border-border-subtle` |
| Spacing, size | `{p,m,gap,size,h,w,...}-<xs\|sm\|md\|lg\|xl\|2xl\|control\|control-sm\|icon\|row>` | `p-lg`, `gap-sm`, `h-control`, `size-icon` |
| Radius | `rounded-<control\|surface\|inset\|glass\|pill\|mark>` | `rounded-control` |
| Font size | `text-<body\|label\|data>` | `text-body` |
| Heading size | `text-heading-<page\|section\|card>` | `text-heading-section font-semibold`. See "Headings". |
| Blur | `backdrop-blur-glass` | |
| Shadow | `shadow-glass` (or `shadow-none`) | Glass layers only |
| Glow | `bg-glow-{primary,secondary,tertiary}/NN` | Decorative light, on a `pointer-events-none` `aria-hidden` layer |

Also allowed: `0`, `px`, `auto`, `full`, `screen`, `fit`, `min`, `max`, `prose`, and fractions such as `w-1/2`.

## Headings

Each heading level has one size token and one weight. The sizes change with density.

| Element | Utilities | Use |
|---|---|---|
| `<h1>` | `text-heading-page font-semibold` | The page title. One per page; the shell owns it. |
| `<h2>` | `text-heading-section font-semibold` | A section heading inside a screen. |
| `<h3>` | `text-heading-card font-medium` | The heading of a card, panel or dialog. |

Pick the token by the heading's level, not by how large it should look. Heading text is `text-text-primary`. Do not use Tailwind's own sizes (`text-lg`, `text-xl`) for headings. `Dialog` renders its title as an `<h3>`. Lint rule H1 checks all of this.

## Rules (enforced by `lint-ui`)

- **T1** No raw values: hex, `rgb()`, `hsl()`, inline `style`, arbitrary values in square brackets, `opacity-*` other than 0 and 100.
- **T2** Every colour, spacing, radius, blur and shadow utility resolves to a token. `p-4`, `rounded-lg`, `shadow-lg` and `text-red-500` fail.
- **G3** Glow colours appear only on decorative layers marked `pointer-events-none` (and `aria-hidden`).
- **T3** A component uses exactly the tokens its contract lists. Add a token to the source and the contract together.
- **H1** Every `<h1>`, `<h2>` and `<h3>`, in design-system source and in app code, has the size and weight utilities of its level and no other text size or font weight. If the heading should look different, change its level.
- `max-w-md`, `max-w-lg` and similar resolve to spacing tokens here, not container widths. Use `max-w-prose`, `max-w-full` or a fraction.

## Theme: Glacier Blue

- The light base is pure white. Only text is grey; hairlines (`border-border-subtle`) and quiet fills (`bg-surface-subtle`) are blue-tinted.
- Atmosphere comes from glow layers: `glow-primary` top right at 50 to 60%, `glow-secondary` lower left at 70 to 80%, `glow-tertiary` lower right at 20 to 30%. Blur them (`blur-3xl`) and keep them behind content.
- Depth comes from `shadow-glass` on glass layers only. It is cobalt-tinted in light and black in dark. No other shadow and no grey gradients.
- The accent (`interactive-accent`, `text-accent`) is cobalt and decorative. `status-info` is cyan; never use the accent to mean information.

## Modes

- Theme: `data-theme="light"` (default) or `"dark"` on any ancestor.
- Density: `data-density="comfortable"` (default) or `"compact"`.
- Never write `dark:` variants or branch on the mode in a component. The tokens already change.

## Text on surfaces

Only pairings declared in `tokens/contrast-pairs.json` are allowed. In short: `text.primary`, `text.secondary`, `text.muted` and `text.accent` on solid surfaces; `text.primary` and `text.secondary` on glass; `text.on-primary` on `interactive.primary`.
