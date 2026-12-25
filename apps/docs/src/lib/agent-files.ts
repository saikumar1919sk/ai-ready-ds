// The files an agent reads, generated from the repository when the site is built:
// /r/*.json (the registry, copied), /llms.txt (the index) and /llms-full.txt (every rule and contract in one file).
// scripts/generate-public.ts writes them into public/ before `next build`; the /for-agents page reads the same functions.
// Nothing here is typed by hand: each line comes from registry/, CLAUDE.md, .claude/rules/ or the navigation.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { typeOf, type JsonSchema } from './json-schema';
import { sections } from './nav';
import { productName, site, tagline } from './site';

/** The monorepo root: the first directory above the working directory that holds registry/registry.json. */
export function repoRoot(from = process.cwd()): string {
  for (let dir = from; ; dir = dirname(dir)) {
    if (existsSync(/* turbopackIgnore: true */ join(dir, 'registry', 'registry.json'))) return dir;
    if (dirname(dir) === dir) throw new Error('agent-files: registry/registry.json was not found above ' + from);
  }
}

const read = (root: string, path: string) => readFileSync(/* turbopackIgnore: true */ join(root, path), 'utf8');
const readJson = <T>(root: string, path: string): T => JSON.parse(read(root, path)) as T;

export type IndexItem = { name: string; type: string; kind: 'lib' | 'component' | 'pattern'; title: string; description: string; url: string };
export type RegistryIndex = { name: string; version: string; description: string; tokens: string; items: IndexItem[] };
export type RegistryItem = {
  name: string;
  type: string;
  title?: string;
  description?: string;
  registryDependencies?: string[];
  files?: { path: string; type: string; content: string }[];
  meta?: {
    kind: string;
    props: JsonSchema;
    slots: Record<string, string>;
    callbacks: Record<string, string>;
    native: { element: string; omitted: string[] } | null;
    className: boolean;
    requiredStates: string[];
    tokens: string[];
    surface: string;
    a11y: { role: string; keyboard?: string[]; announcements?: string[] };
    usage: { use: string[]; never: string[] };
  };
};
type Token = { name: string; tier: string; type: string; cssVariable: string; usable: boolean; value: string | Record<string, string>; description?: string };
type TokenFile = { version: string; rules: string[]; tokens: Token[] };

export const registryIndex = (root: string) => readJson<RegistryIndex>(root, 'registry/registry.json');

/** Every file in registry/, by the name it is served at: /r/<name>.json. */
export const registryFileNames = (root: string) =>
  readdirSync(/* turbopackIgnore: true */ join(root, 'registry'))
    .filter((file) => file.endsWith('.json'))
    .sort();

/**
 * One registry file as it is served. Registry items name their dependencies by bare name ("cx", "button"), and the
 * shadcn CLI reads a bare name as one of shadcn's own components. Once the site's address is known, each dependency
 * that is an item of this registry becomes its full address, so `npx shadcn add` installs ours. Nothing else changes.
 */
export function servedFile(root: string, file: string, origin = site): string {
  const text = read(root, `registry/${file}`);
  if (!origin) return text;
  const json = JSON.parse(text) as RegistryItem;
  if (!json.registryDependencies?.length) return text;
  const own = new Set(registryIndex(root).items.map((item) => item.name));
  json.registryDependencies = json.registryDependencies.map((name) => (own.has(name) ? `${origin}/r/${name}.json` : name));
  return JSON.stringify(json, null, 2) + '\n';
}

const pageOf = (item: IndexItem) => (item.kind === 'pattern' ? `/patterns/${item.name}` : `/components/${item.name}`);

/** /llms.txt in the llmstxt.org format: an H1, a one-line summary in a blockquote, then sections of links.
 * Links are absolute once NEXT_PUBLIC_SITE_URL is set, and relative to the site before. */
export function llmsTxt(root: string, origin = site): string {
  const index = registryIndex(root);
  const link = (label: string, path: string, note: string) => `- [${label}](${origin}${path}): ${note}`;
  const of = (kind: IndexItem['kind']) => index.items.filter((item) => item.kind === kind);
  const itemLink = (item: IndexItem) => link(item.title, item.url, `${item.description} Page: ${origin}${pageOf(item)}`);
  return [
    `# ${productName}`,
    '',
    `> ${tagline}. ${index.description}`,
    '',
    `Version ${index.version}. Every component and pattern is a registry item: read \`meta\` in its JSON for the props, slots, callbacks, required states, allowed tokens, accessibility and usage. Do not read \`files[].content\` for answers; it is the source, there for installing. The rules are in CLAUDE.md, copied in full into /llms-full.txt. Run \`pnpm ui:lint\` on your code and fix each failure by its rule ID.`,
    '',
    '## Start here',
    '',
    link('Full rules and contracts', '/llms-full.txt', 'CLAUDE.md, every rule file, the token list and a summary of every contract, in one file'),
    link('Registry index', '/r/registry.json', 'every component and pattern, with the address of its item'),
    link('Tokens', index.tokens, 'every token: name, CSS variable, value per theme or density, and whether UI code may use it'),
    link('For agents', '/for-agents', 'how an agent uses the system, with real lint output'),
    '',
    '## Components',
    '',
    ...of('component').map(itemLink),
    '',
    '## AI patterns',
    '',
    ...of('pattern').map(itemLink),
    '',
    '## Docs',
    '',
    link('Home', '/', 'what the system is and what the gate checks'),
    ...sections.map((section) => link(section.label, `/${section.slug}`, section.summary)),
    '',
    '## Optional',
    '',
    ...of('lib').map((item) => link(item.title, item.url, item.description)),
    '',
  ].join('\n');
}

/** Moves every Markdown heading down by `by` levels, outside code fences, so a whole file can sit under one heading. */
function demote(markdown: string, by: number): string {
  let fenced = false;
  return markdown
    .split('\n')
    .map((line) => {
      if (/^\s*```/.test(line)) fenced = !fenced;
      return !fenced && /^#{1,6} /.test(line) ? '#'.repeat(by) + line : line;
    })
    .join('\n')
    .trim();
}

const valueOf = (value: Token['value']) => (typeof value === 'string' ? value : Object.entries(value).map(([mode, v]) => `${mode} ${v}`).join(', '));

function tokenSection(root: string): string[] {
  const file = readJson<TokenFile>(root, 'registry/tokens.json');
  const usable = file.tokens.filter((token) => token.usable);
  return [
    '## Tokens',
    '',
    `From /r/tokens.json, version ${file.version}. ${usable.length} tokens may be used in UI code. The other ${file.tokens.length - usable.length} are primitives: build inputs that never appear in UI code, so they are not listed here.`,
    '',
    '### Token rules',
    '',
    ...file.rules.map((rule) => `- ${rule}`),
    '',
    '### Usable tokens',
    '',
    ...usable.map((token) => `- \`${token.name}\` (\`${token.cssVariable}\`, ${token.tier} ${token.type}): ${valueOf(token.value)}${token.description ? `. ${token.description}` : ''}`),
  ];
}

function contractSection(root: string, item: IndexItem, origin: string): string[] {
  const meta = readJson<RegistryItem>(root, `registry/${item.name}.json`).meta;
  if (!meta) return [];
  const required = new Set(meta.props.required ?? []);
  const props = Object.entries(meta.props.properties ?? {}).map(([name, schema]) => {
    const extra = [required.has(name) ? 'required' : '', schema.default !== undefined ? `default ${JSON.stringify(schema.default)}` : ''].filter(Boolean).join(', ');
    return `  - \`${name}\`: \`${typeOf(schema)}\`${extra ? ` (${extra})` : ''}${schema.description ? `. ${schema.description}` : ''}`;
  });
  const list = (entries: Record<string, string>) => Object.entries(entries).map(([name, text]) => `  - \`${name}\`: ${text}`);
  const native = meta.native ? `\`<${meta.native.element}>\`: its other attributes pass through${meta.native.omitted.length ? `, except ${meta.native.omitted.map((name) => `\`${name}\``).join(', ')}` : ''}` : 'none: only the props, slots and callbacks listed';
  return [
    `### ${item.title} (${item.kind})`,
    '',
    item.description,
    '',
    `- Item: ${origin}${item.url}. Page: ${origin}${pageOf(item)}.`,
    `- Props:${props.length ? '' : ' none'}`,
    ...props,
    ...(Object.keys(meta.slots).length ? ['- Slots:', ...list(meta.slots)] : []),
    ...(Object.keys(meta.callbacks).length ? ['- Callbacks:', ...list(meta.callbacks)] : []),
    `- Native attributes: ${native}. className: ${meta.className ? 'accepted' : 'not accepted'}.`,
    `- Required states: ${meta.requiredStates.join(', ')}.`,
    `- Tokens: ${meta.tokens.map((token) => `\`${token}\``).join(', ')}.`,
    `- Surface: ${meta.surface}.`,
    `- Accessibility: role ${meta.a11y.role}.${[...(meta.a11y.keyboard ?? []), ...(meta.a11y.announcements ?? [])].map((line) => ` ${line}`).join('')}`,
    ...meta.usage.use.map((line) => `- Use: ${line}`),
    ...meta.usage.never.map((line) => `- Never: ${line}`),
    '',
  ];
}

/** /llms-full.txt: CLAUDE.md, every rule file, the token list and a summary of every contract. */
export function llmsFull(root: string, origin = site): string {
  const index = registryIndex(root);
  const ruleFiles = readdirSync(/* turbopackIgnore: true */ join(root, '.claude', 'rules'))
    .filter((file) => file.endsWith('.md'))
    .sort();
  return [
    `# ${productName}: full context for agents`,
    '',
    `> ${tagline}. ${index.description}`,
    '',
    `Generated from the repository when the site was built: CLAUDE.md, the rule files in .claude/rules/, the token list and a summary of every contract in the registry (version ${index.version}). The index of addresses is ${origin}/llms.txt.`,
    '',
    '## CLAUDE.md',
    '',
    demote(read(root, 'CLAUDE.md'), 2),
    '',
    ...ruleFiles.flatMap((file) => [`## .claude/rules/${file}`, '', demote(read(root, `.claude/rules/${file}`), 2), '']),
    ...tokenSection(root),
    '',
    '## Contracts',
    '',
    'A summary of `meta` in each registry item. The item itself is the full contract.',
    '',
    ...index.items.filter((item) => item.kind !== 'lib').flatMap((item) => contractSection(root, item, origin)),
  ].join('\n');
}

export const LINT_EXAMPLE_DIR = 'apps/docs/.lint-example';
export type LintFailure = { file: string; rule: string; message: string };
export type LintRun = { command: string; exitCode: number; summary: string; output: string; failures: LintFailure[] };

/** Runs the real lint (packages/ui/scripts/lint-ui.mjs) on the deliberately broken screen in apps/docs/.lint-example. */
export function lintExample(root: string): LintRun {
  const args = ['packages/ui/scripts/lint-ui.mjs', `--dir=${LINT_EXAMPLE_DIR}`];
  const script = join(/* turbopackIgnore: true */ root, 'packages/ui/scripts/lint-ui.mjs');
  const dir = join(/* turbopackIgnore: true */ root, LINT_EXAMPLE_DIR);
  const run = spawnSync(process.execPath, [script, `--dir=${dir}`], { cwd: root, encoding: 'utf8' });
  const output = `${run.stdout}${run.stderr}`.trimEnd();
  const failures = output.split('\n').flatMap((line) => {
    const match = /^\s+(\S+): \[([A-Z]\d+)\] (.+)$/.exec(line);
    return match?.[1] && match[2] && match[3] ? [{ file: match[1], rule: match[2], message: match[3] }] : [];
  });
  return { command: `node ${args.join(' ')}`, exitCode: run.status ?? -1, summary: output.split('\n')[0] ?? '', output, failures };
}
