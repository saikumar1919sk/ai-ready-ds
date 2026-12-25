// build-registry: contracts -> registry/<name>.json + registry/registry.json
// Each item is a shadcn-style registry item, extended with a `meta` block that carries the contract:
// props as JSON Schema, slots, callbacks, native pass-through, required states, allowed tokens, accessibility and usage rules.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { contracts } from '../src/contracts';
import { NUMBERS_MODULE, themeItem } from './theme-item';

const here = dirname(fileURLToPath(import.meta.url));
const SRC = join(here, '../src');
const OUT = join(here, '../../../registry');
const VERSION = '0.1.0';

const target = (file: string) => (file.startsWith('patterns/') ? `components/patterns/${file.slice(9)}` : `components/ui/${file.replace(/^components\//, '')}`);
// A file that keeps state or attaches a handler of its own runs on the client. Next.js needs that said in the file. It is
// added here and not in the source, because the docs site reads the schemas in these files on the server. useId alone does
// not count: it works on the server, and FormField takes a function as its child, which a client file could not receive.
const runsOnClient = (source: string) => /\bReact\.use(?!Id\b)[A-Z]|\bon[A-Z]\w*=\{/.test(source);
const portable = (source: string) =>
  (runsOnClient(source) ? "'use client';\n\n" : '') +
  source
    // shadcn's default preset uses Base UI, and its CLI then rewrites every `asChild` attribute for Base UI. These files use
    // Radix, so the prop is written as a spread, which means the same to Radix and is left alone by the CLI.
    .replace(/(<Radix[\w.]+) asChild(?=[\s>])/g, '$1 {...{ asChild: true }}')
    .replace(/from '@ai-ready-ds\/tokens\/values'/g, `from '${NUMBERS_MODULE}'`)
    .replace(/from '\.\.\/lib\/cx'/g, "from '@/lib/cx'")
    .replace(/from '\.\.\/components\/([a-z-]+)'/g, "from '@/components/ui/$1'")
    .replace(/from '\.\/([a-z-]+)'/g, (_m, name: string) => `from './${name}'`);

mkdirSync(OUT, { recursive: true });

const cxItem = {
  $schema: 'https://ui.shadcn.com/schema/registry-item.json',
  name: 'cx',
  type: 'registry:lib',
  title: 'cx',
  description: 'Joins class names. Every component depends on it.',
  files: [{ path: 'lib/cx.ts', type: 'registry:lib', content: readFileSync(join(SRC, 'lib/cx.ts'), 'utf8') }],
};
writeFileSync(join(OUT, 'cx.json'), JSON.stringify(cxItem, null, 2) + '\n');

const theme = themeItem(join(here, '../../tokens/dist'));
writeFileSync(join(OUT, 'theme.json'), JSON.stringify(theme, null, 2) + '\n');

const index = [];
for (const c of contracts) {
  const item = {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: c.name,
    type: c.kind === 'pattern' ? 'registry:component' : 'registry:ui',
    title: c.title,
    description: c.description,
    dependencies: [...(c.dependencies ?? [])],
    registryDependencies: ['theme', 'cx', ...(c.registryDependencies ?? [])],
    files: c.files.map((file) => ({
      path: target(file),
      type: c.kind === 'pattern' ? 'registry:component' : 'registry:ui',
      content: portable(readFileSync(join(SRC, file), 'utf8')),
    })),
    meta: {
      version: VERSION,
      kind: c.kind,
      source: c.files.map((f) => `packages/ui/src/${f}`),
      props: z.toJSONSchema(c.props, { io: 'input' }),
      slots: c.slots ?? {},
      callbacks: c.callbacks ?? {},
      // null: only the props, slots and callbacks above are accepted. Otherwise every attribute and event handler
      // of this element is passed through to it, except the omitted ones.
      native: c.native ? { element: c.native.element, omitted: [...(c.native.omitted ?? [])] } : null,
      className: Boolean(c.className || c.native),
      requiredStates: c.requiredStates,
      stateSelectors: c.stateSelectors ?? {},
      tokens: [...c.tokens].sort(),
      surface: c.surface,
      a11y: c.a11y,
      usage: c.usage,
    },
  };
  writeFileSync(join(OUT, `${c.name}.json`), JSON.stringify(item, null, 2) + '\n');
  index.push({ name: c.name, type: item.type, kind: c.kind, title: c.title, description: c.description, url: `/r/${c.name}.json`, requiredStates: c.requiredStates.length, surface: c.surface });
}

const registry = {
  $schema: 'https://ui.shadcn.com/schema/registry.json',
  name: 'ai-ready-ds',
  version: VERSION,
  description: 'Components and AI patterns with machine-readable contracts. Read tokens.json for the tokens they use.',
  tokens: '/r/tokens.json',
  items: [...[theme, cxItem].map((lib) => ({ name: lib.name, type: lib.type, kind: 'lib', title: lib.title, description: lib.description, url: `/r/${lib.name}.json` })), ...index],
};
writeFileSync(join(OUT, 'registry.json'), JSON.stringify(registry, null, 2) + '\n');
console.log(`build-registry: wrote ${index.length} items (${index.filter((i) => i.kind === 'component').length} components, ${index.filter((i) => i.kind === 'pattern').length} patterns) + registry.json`);
