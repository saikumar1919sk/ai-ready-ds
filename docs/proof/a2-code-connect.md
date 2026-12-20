# A2: Figma Code Connect

Date: 2026-12-20. Branch: `docs/a2-code-connect`.

Code Connect could not be set up. The Figma file is on a Professional plan, and Figma accepts code connections only in libraries on an Organization or Enterprise plan. This note records the attempt, what stands in for Code Connect, and what would change on a higher plan.

## The attempt

Made through the Figma MCP connection.

| Step | Result |
|---|---|
| `add_code_connect_map` for Button (node `30:126`) | Refused: "Code connections can only be made in libraries that are in Organization or Enterprise plans." |
| The suggestions check | Reported that mappings need a published team library. |

Only Button was tried. No mapping was created, and no `.figma.ts` file was written.

## What stands in for it

Code Connect would show each Figma component's real code beside it in Figma. That is not available here. What the repository has instead keeps the two sides in step, but does not put code into Figma:

- **`figma-diff`** (`packages/tokens/scripts/figma-diff.mjs`, run as `pnpm tokens:diff`) fails if the Figma variables and `tokens/` disagree.
- **`figma-components-diff`** (`packages/ui/scripts/figma-components-diff.ts`, run as `pnpm ui:figma`) fails if a component's Figma variants and its contract disagree.

Both are part of `pnpm check`, which CI runs (`.github/workflows/check.yml`). They read the snapshots in `figma/`, which are refreshed through the Figma MCP connection.

- **The docs site** is planned to give every component a page with its props, tokens and install command. Those pages do not exist yet. On `main` the site (`apps/docs`) has its shell and Home page; the Components section is a placeholder.
- **Source links in Figma.** Each of the 21 component sets has a documentation link to its source file on GitHub (`packages/ui/src/components/*.tsx` or `packages/ui/src/patterns/*.tsx`), visible in Figma's right panel and Dev Mode. They were set with `componentSet.documentationLinks`, because the plugin API used through the MCP doesn't support dev resources. Component descriptions are unchanged, so `figma-components-diff` is unaffected. Once the docs site is live, these links will point to the docs pages instead.

## On an Organization plan

1. Publish the library.
2. Add one `.figma.ts` template per component.

Neither step has been tried.
