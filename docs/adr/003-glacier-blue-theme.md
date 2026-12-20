# ADR-003: Glacier Blue theme

- **Status:** Accepted. Supersedes the orange accent in ADR-001 §5a and ADR-002 §4.
- **Date:** 2026-12-20
- **Decided from:** eleven colour options on the same Token explorer screen (Figma page 11). Option 7, Glacier Blue, was chosen and then made one step subtler.

## The look in one sentence

Pure white, lit by soft blue glows, with blue-tinted hairlines, a cobalt accent, a neutral primary button, and frosted glass that casts faint cobalt shadows.

## Decisions

### 1. The base is pure white

`surface.base` and `surface.raised` are both `#FFFFFF` in light. Nothing in the light theme is grey except text. Hairlines and quiet fills come from a blue-tinted glacier ramp:

| Token | Light | Role |
|---|---|---|
| `surface.subtle` | glacier.50 `#F8FAFE` | Insets, table headers, chips |
| `border.subtle` | glacier.200 `#E3EAF5` | Hairlines |
| `border.strong` | glacier.300 `#CBD7EA` | Hover and stronger dividers |
| `border.control` | slate.500 `#64748B` | Input and checkbox boundaries (3:1) |
| `surface.tint` | cobalt at 6% | Quiet fills for controls on glass |
| `surface.accent` | blue.50 `#EFF6FF` | Selection wash |

Dark mode keeps its zinc surfaces; only the accent, glows and shadows change there.

### 2. Light comes from glow tokens

Three decorative colour tokens give the page its atmosphere:

| Token | Light | Dark | Placement | Opacity |
|---|---|---|---|---|
| `glow.primary` | blue.200 | blue.700 | top right, large | 50 to 60% |
| `glow.secondary` | sky.100 | blue.900 | lower left, large | 70 to 80% |
| `glow.tertiary` | indigo.200 | blue.800 | lower right, small | 20 to 30% |

Glows sit on `pointer-events-none`, `aria-hidden` layers behind content (lint rule G3). Text over a glow must pass AA with the glow at full strength; the validator checks it.

### 3. Shadows are cobalt, never grey

Glass layers use one two-layer shadow, exposed as the Tailwind utility `shadow-glass` and the Figma effect style **Glass**:

- `shadow.glass`: cobalt at 8%, 10px down, 28px blur, −4px spread.
- `shadow.glass-edge`: cobalt at 4%, 1px down, 2px blur.

In dark mode the same tokens resolve to black at 40% and 20%. Tailwind's own shadow scale is removed; lint rule T2 rejects any other `shadow-*`.

### 4. The accent is cobalt; information moves to cyan

`interactive.accent` is blue.600 (blue.400 in dark). It marks focus, selection, links and small indicators. The primary button stays near-black, as before.

`status.info` moved to cyan.700 (cyan.400 in dark) so a piece of information is never mistaken for an accent. Confidence stays in the blue ramp because `ConfidenceBadge` is the only component allowed to use it (lint rule A2) and it always writes the level in words.

### 5. Subtler than the exploration

Compared with option 7 as first shown: glow opacity lowered, tint lowered from 8% to 6%, and shadows lowered from 12% and 6% to 8% and 4%.

## Consequences

- Orange primitives were removed. 171 tokens; 157 declared contrast pairings pass in both themes.
- The tightest pairing is `text.secondary` over `glow.primary` in dark mode at 4.53 to 1. Any glow change must be re-validated.
- Every Figma page is bound to the variables, so a future palette change is a variable edit plus `pnpm check`.
