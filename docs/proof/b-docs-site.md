# B: the live docs site

Date: 2026-12-25. Branch: `proof/b-docs-site`. Site: https://groundwork-ui.vercel.app.

Two tests of the deployed site. Lighthouse passes on every page tested, after two fixes. The shadcn install test failed: components install from the site, but do not work on their own, because the registry does not deliver the tokens.

## Lighthouse

Lighthouse 13.9.1, desktop preset, light mode, headless Chrome, run from a laptop against the live site, one page at a time. The targets are Accessibility 100 and 90 or above for the rest.

### Before the fixes

| Page | Performance (3 runs) | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| `/` | 73, 100, 100 | 100 | 96 | 100 |
| `/tokens` | 68, 100, 100 | 100 | 96 | 100 |
| `/components/button` | 79, 100, 100 | **96** | 96 | 100 |
| `/patterns/quarantined-content` | 100, 100, 100 | **96** | 96 | 100 |

Performance was run three times because the first run missed the target on three pages. The laptop was busy with other work then: Lighthouse's own CPU benchmark fell from 1,684 to 732 between pages, and the longest blocking tasks belonged to no script or page. The next two runs scored 100 everywhere, so nothing was changed for performance. The other categories were run once.

### What was fixed

Both fixes are in [#14](https://github.com/saikumar1919sk/groundwork/pull/14).

- **Touch targets (Accessibility).** The token links in the contract rail were 19.5px high, under the 24px minimum. They are now at least 28px, or 24px in compact.
- **Missing icon (Best practices).** Every page logged a 404 for `/favicon.ico`. The site now has an icon.

### After the fixes

| Page | Performance (3 runs) | Accessibility | Best practices | SEO |
|---|---|---|---|---|
| `/` | 100, 100, 100 | 100 | 100 | 100 |
| `/tokens` | 100, 100, 100 | 100 | 100 | 100 |
| `/components/button` | 100, 100, 100 | 100 | 100 | 100 |
| `/patterns/quarantined-content` | 100, 100, 100 | 100 | 100 | 100 |

Not covered: mobile, dark mode, compact density and the other pages. An Accessibility score of 100 means the automatic checks passed, not that the page was tested with a screen reader.

## shadcn install test

**Result: failed.** The items install, but the app does not build, and Button has no styles. The cause is that the registry does not deliver the tokens.

Run in a new folder outside this repository, with the live site as the only source.

| Tool | Version |
|---|---|
| Next.js (`create-next-app --yes`) | 16.5.3, with Turbopack |
| React | 19.3.1 |
| Tailwind CSS | 4.3.3 |
| shadcn CLI (`init -d`: Next, preset `base-nova`) | 4.24.1 |

### Step by step

| Step | Result |
|---|---|
| `npx shadcn@latest init` | Passed. The preset also adds shadcn's own `components/ui/button.tsx`. |
| `npx shadcn@latest add …/r/button.json` | Stopped at "The file button.tsx already exists. Would you like to overwrite?" `lib/cx.ts` was already written by then; Button was not. With `--overwrite`, our Button replaced shadcn's. |
| `npx shadcn@latest add …/r/confidence-badge.json` | Installed `components/patterns/confidence-badge.tsx`. |
| `cx` comes from this registry | Passed. `lib/cx.ts` is ours, fetched from `/r/cx.json`. |
| npm dependencies | Passed for the declared ones: `lucide-react` and `zod` were added. |
| Tokens come from this registry | **Failed.** Neither item carries or names the tokens, and `app/globals.css` did not change. |
| `next build` | **Failed.** `Module not found: Can't resolve '@ai-ready-ds/tokens/values'`, from `confidence-badge.tsx`. |
| Button renders with its styles | **Failed.** Without ConfidenceBadge the build passes, but Button has a transparent background, no radius and no padding. |
| ConfidenceBadge renders with its styles | **Failed.** It does not build. |

### What failed, and why

1. **The tokens are not delivered.** Components use utilities such as `bg-interactive-primary` and `rounded-control`, which exist only when `tokens.css` and `tailwind.css` from `@ai-ready-ds/tokens` are imported. No registry item provides them.
2. **ConfidenceBadge imports a package nobody outside this repository can install.** It reads its thresholds from `@ai-ready-ds/tokens/values`. The package is private and is not on npm, and the item does not declare it. The unused file alone is enough to fail the type check.
3. **Button has no `"use client"`.** It attaches a click handler of its own when it is `loading`, `disabled` or `permission="denied"`. A loading Button in a Server Component failed the build with "Event handlers cannot be passed to Client Component props"; `disabled` and denied use the same code and were not tried separately. In its default state, or inside a Client Component, it builds.
4. **Button's file name is the same as shadcn's.** After the default `init`, installing it needs `--overwrite`, or a yes at the prompt.

### Control

To check that nothing else is missing, `@ai-ready-ds/tokens` was copied by hand into `node_modules` in a second copy of the app, its two CSS files were imported in `app/globals.css`, and the page was made a Client Component. The build passed and both components rendered with their styles in Chrome:

| Computed style | As installed | With the tokens added by hand |
|---|---|---|
| Primary Button background | transparent | `rgb(9, 9, 11)` |
| Primary Button text | `lab(2.75381 0 0)` (the app's own colour) | `rgb(255, 255, 255)` |
| Button height, radius, left padding | 24px, 0, 0 | 36px, 8px, 16px |
| ConfidenceBadge | does not build | High, Medium and Low at 0.92, 0.70 and 0.30; 28px high, pill radius |

So the first two problems explain the failed build and the missing styles. None of the four is fixed here; see "Known limits" in the README.
