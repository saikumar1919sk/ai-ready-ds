// build-registry: contracts -> registry/<name>.json + registry/registry.json
// Each item is a shadcn-style registry item, extended with a `meta` block that carries the contract:
// props as JSON Schema, slots, callbacks, native pass-through, required states, allowed tokens, accessibility and usage rules.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { contracts } from '../src/contracts';

const here = dirname(fileURLToPath(import.meta.url));
const SRC = join(here, '../src');
const OUT = join(here, '../../../registry');
const VERSION = '0.1.0';

const target = (file: string) => (file.startsWith('patterns/') ? `components/patterns/${file.slice(9)}` : `components/ui/${file.replace(/^components\//, '')}`);
const portable = (source: string) =>
  source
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

const index = [];
for (const c of contracts) {
  const item = {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: c.name,
    type: c.kind === 'pattern' ? 'registry:component' : 'registry:ui',
    title: c.title,
    description: c.description,
    dependencies: [...(c.dependencies ?? [])],
    registryDependencies: ['cx', ...(c.registryDependencies ?? [])],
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
  items: [{ name: 'cx', type: 'registry:lib', kind: 'lib', title: 'cx', description: cxItem.description, url: '/r/cx.json' }, ...index],
};
writeFileSync(join(OUT, 'registry.json'), JSON.stringify(registry, null, 2) + '\n');
console.log(`build-registry: wrote ${index.length} items (${index.filter((i) => i.kind === 'component').length} components, ${index.filter((i) => i.kind === 'pattern').length} patterns) + registry.json`);
