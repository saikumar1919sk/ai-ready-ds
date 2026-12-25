// The "theme" registry item: what an app needs so that installed components have their styles.
// Built from packages/tokens/dist, so it cannot drift from the tokens. It carries
//   cssVars.theme  the Tailwind theme, which the shadcn CLI adds to the app's own @theme inline block;
//   css            the token variables for each theme and density (the CLI cannot put an @theme block here);
//   files          lib/ds-tokens.ts, the number tokens that code reads (the confidence thresholds).
// It is made for an app that already has a theme, so it differs from dist/tailwind.css in four ways:
//   - Tailwind's own palette, radii and shadows are not removed;
//   - --font-sans and --font-mono are left out: the app keeps its fonts;
//   - the container widths are put back. Tailwind reads max-w-lg from --spacing-lg before --container-lg, so our
//     spacing names would otherwise shrink every max-w-lg in the app;
//   - the class .dark works as well as data-theme="dark".
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import postcss, { type Container } from 'postcss';

export type CssTree = { [key: string]: string | CssTree };

/** The file the number tokens are installed to, as components import it. */
export const NUMBERS_MODULE = '@/lib/ds-tokens';

/** CSS as the nested object a registry item uses. Rules with the same selector are merged; comments are dropped. */
export function cssTree(container: Container, tree: CssTree = {}): CssTree {
  container.each((node) => {
    if (node.type === 'decl') tree[node.prop] = node.value;
    else if (node.type === 'rule' || node.type === 'atrule') {
      const key = node.type === 'rule' ? node.selectors.join(', ') : `@${node.name} ${node.params}`.trim();
      const into = tree[key];
      tree[key] = cssTree(node as Container, typeof into === 'object' ? into : {});
    }
  });
  return tree;
}

// The widths Tailwind takes from --container-*. `w-xs` is not put back: components use it as a spacing token.
const CONTAINERS = ['xs', 'sm', 'md', 'lg', 'xl', '2xl'];
const WIDTHS = { 'max-width': CONTAINERS, 'min-width': CONTAINERS, 'flex-basis': CONTAINERS, width: CONTAINERS.slice(1) };

/** An app set up by shadcn turns dark with the class .dark; this system uses data-theme="dark". Installed, both work. */
const withDarkClass = (tree: CssTree): CssTree =>
  Object.fromEntries(Object.entries(tree).map(([key, value]) => [key.replace('[data-theme="dark"]', '.dark, [data-theme="dark"]'), typeof value === 'object' ? withDarkClass(value) : value]));

export function themeItem(dist: string) {
  const read = (file: string) => readFileSync(join(dist, file), 'utf8');
  const variables = withDarkClass(cssTree(postcss.parse(read('tokens.css'))));
  const tailwind = cssTree(postcss.parse(read('tailwind.css')))['@theme inline'];
  if (typeof tailwind !== 'object') throw new Error('theme-item: @theme inline was not found in tailwind.css');
  // The CLI writes each key as a custom property, so the names go without their leading dashes.
  const theme = Object.fromEntries(
    Object.entries(tailwind)
      .filter(([name]) => !name.endsWith('-*') && !name.startsWith('--font-'))
      .map(([name, value]) => [name.slice(2), value]),
  );
  for (const [prefix, sizes] of Object.entries(WIDTHS)) for (const size of sizes) theme[`${prefix}-${size}`] = `var(--container-${size})`;
  return {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: 'theme',
    type: 'registry:lib',
    title: 'Theme',
    description: 'The tokens, as CSS variables and Tailwind utilities, added to the app\'s CSS file. Every component depends on it.',
    files: [
      {
        path: 'lib/ds-tokens.ts',
        type: 'registry:lib',
        content: read('values.js').replace(/\n};\s*$/, '\n} as const;\n'),
      },
    ],
    cssVars: { theme },
    css: variables,
  };
}
