// The files agents read: every registry item is served at /r/<name>.json and is a valid shadcn registry item,
// /llms.txt follows llmstxt.org and links only to files that exist, and the broken lint example still fails.
// shadcn-registry-item.schema.json is a copy of https://ui.shadcn.com/schema/registry-item.json, kept here so the
// test runs offline. Refresh it with: curl -sSL https://ui.shadcn.com/schema/registry-item.json -o test/shadcn-registry-item.schema.json
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { Ajv } from 'ajv';
import { generatePublic } from '../scripts/generate-public';
import { lintExample, llmsFull, llmsTxt, registryFileNames, registryIndex, repoRoot, servedFile, type RegistryItem } from '../src/lib/agent-files';

const root = repoRoot(import.meta.dirname);
const schema = JSON.parse(readFileSync(join(import.meta.dirname, 'shadcn-registry-item.schema.json'), 'utf8'));
// The schema names draft-07 by its https address, which Ajv does not know; Ajv's default dialect is draft-07.
const validate = new Ajv({ strict: false, allErrors: true }).compile({ ...schema, $schema: undefined });
const index = registryIndex(root);
let out = '';

before(() => {
  out = mkdtempSync(join(tmpdir(), 'docs-public-'));
  generatePublic(root, out);
});
after(() => rmSync(out, { recursive: true, force: true }));

const served = (url: string) => join(out, url.replace(/^\//, ''));
const items = () => registryFileNames(root).filter((file) => file !== 'registry.json' && file !== 'tokens.json');

describe('/r: the registry, served', () => {
  test('every item listed in registry.json is served at its url', () => {
    assert.ok(index.items.length > 0, 'registry.json lists no items');
    for (const item of index.items) {
      assert.match(item.url, /^\/r\/[a-z0-9-]+\.json$/, `${item.name}: url`);
      assert.ok(existsSync(served(item.url)), `${item.name} is listed in registry.json but ${item.url} is not served`);
      assert.equal((JSON.parse(readFileSync(served(item.url), 'utf8')) as RegistryItem).name, item.name, `${item.url} serves another item`);
    }
  });

  test('registry.json, the tokens file and every other registry/*.json are served', () => {
    for (const url of ['/r/registry.json', index.tokens, ...registryFileNames(root).map((file) => `/r/${file}`)]) {
      assert.ok(existsSync(served(url)), `${url} is not served`);
    }
  });

  test('every item is a valid shadcn registry item, with and without the site address', () => {
    for (const file of items()) {
      for (const origin of ['', 'https://example.test']) {
        const item = JSON.parse(servedFile(root, file, origin)) as RegistryItem;
        // The schema's required fields, checked by hand as well, so a schema refresh cannot drop them unnoticed.
        assert.ok(typeof item.name === 'string' && item.name.length > 0, `${file}: name`);
        assert.ok(typeof item.type === 'string' && item.type.startsWith('registry:'), `${file}: type`);
        assert.ok(validate(item), `${file}${origin ? ` (served at ${origin})` : ''}: ${JSON.stringify(validate.errors)}`);
      }
    }
  });

  test('with the site address, dependencies on this registry become full addresses', () => {
    const item = JSON.parse(servedFile(root, 'dialog.json', 'https://example.test')) as RegistryItem;
    assert.deepEqual(item.registryDependencies, ['https://example.test/r/theme.json', 'https://example.test/r/cx.json', 'https://example.test/r/button.json']);
  });
});

// What `npx shadcn add` gives an app is the item and everything it depends on, and nothing else from this repository.
describe('an installed item has everything it needs', () => {
  type CssTree = { [key: string]: string | CssTree };
  type Installed = RegistryItem & { dependencies?: string[]; cssVars?: { theme: Record<string, string> }; css?: CssTree };
  const itemOf = (name: string) => JSON.parse(readFileSync(join(root, 'registry', `${name}.json`), 'utf8')) as Installed;
  const withDependencies = (name: string, seen = new Map<string, Installed>()): Map<string, Installed> => {
    if (seen.has(name)) return seen;
    const item = itemOf(name);
    seen.set(name, item);
    for (const dependency of item.registryDependencies ?? []) withDependencies(dependency, seen);
    return seen;
  };
  const contractItems = index.items.filter((item) => item.kind !== 'lib');
  const theme = itemOf('theme').css ?? {};
  const utilities = itemOf('theme').cssVars?.theme ?? {};

  test('every import is react, a declared npm package or an installed file', () => {
    for (const { name } of contractItems) {
      const installed = [...withDependencies(name).values()];
      const packages = new Set(['react', ...installed.flatMap((item) => item.dependencies ?? [])]);
      const files = installed.flatMap((item) => item.files ?? []);
      const paths = new Set(files.map((file) => file.path.replace(/\.tsx?$/, '')));
      for (const file of files) {
        for (const [, from = ''] of file.content.matchAll(/^(?:import|export)\s[^;]*?from '([^']+)'/gm)) {
          const path = from.startsWith('@/') ? from.slice(2) : from.startsWith('./') ? join(file.path, '..', from) : null;
          assert.ok(path ? paths.has(path) : packages.has(from), `${name}: ${file.path} imports ${from}, which is not installed with it`);
        }
      }
    }
  });

  test('every token a contract lists reaches the app as a utility and a variable', () => {
    const light = theme[':root, [data-theme="light"]'] as Record<string, string>;
    // shadow-glass uses its colours through --ds-shadow-glass-elevation; every other utility names its variable directly.
    const values = [...Object.values(utilities), ...Object.values(theme).flatMap((rule) => (typeof rule === 'object' && rule['--ds-shadow-glass-elevation'] ? [String(rule['--ds-shadow-glass-elevation'])] : []))];
    for (const { name } of contractItems) {
      assert.ok(withDependencies(name).has('theme'), `${name} does not depend on the theme`);
      for (const token of itemOf(name).meta?.tokens ?? []) {
        const variable = `--ds-${token.replace(/\./g, '-')}`;
        assert.ok(light[variable], `${name}: ${variable} is not in the theme`);
        assert.ok(values.some((value) => value.includes(`var(${variable})`)), `${name}: no utility uses ${variable}`);
      }
    }
  });

  test('the theme takes nothing from the app: no resets, no fonts, and max-w-lg keeps its width', () => {
    assert.ok(Object.keys(utilities).length > 0);
    for (const name of Object.keys(utilities)) assert.doesNotMatch(name, /\*|^-|^font-/);
    // The shadcn CLI fails on declarations placed directly in an at-rule of `css`.
    for (const [key, rule] of Object.entries(theme)) if (key.startsWith('@')) for (const value of Object.values(rule)) assert.equal(typeof value, 'object', `${key} holds a declaration`);
    assert.equal(utilities['max-width-lg'], 'var(--container-lg)');
    // Every variable a value refers to is defined by the theme itself or, for the widths, by Tailwind.
    const defined = new Set(JSON.stringify(theme).match(/--ds-[a-z0-9-]+(?=":)/g));
    for (const used of JSON.stringify([theme, utilities]).match(/(?<=var\()--ds-[a-z0-9-]+/g) ?? []) assert.ok(defined.has(used), `${used} is used but not defined`);
  });

  test('no file has an asChild attribute, which the shadcn CLI rewrites for Base UI', () => {
    for (const { name } of contractItems) for (const file of itemOf(name).files ?? []) assert.doesNotMatch(file.content, /<[^<>]*\sasChild(?=[\s=>])/, `${name}: ${file.path}`);
  });

  test('files that attach handlers or keep state are client files, and FormField is not', () => {
    const startsClient = (name: string) => /^'use client';/.test(itemOf(name).files?.[0]?.content ?? '');
    for (const name of ['button', 'checkbox', 'data-table', 'dialog', 'toast', 'quarantined-content', 'approval-workbench']) assert.ok(startsClient(name), `${name} has no 'use client'`);
    // Its child is a function, which a Server Component cannot pass to a client file.
    assert.ok(!startsClient('form-field'));
  });
});

describe('/llms.txt', () => {
  test('follows llmstxt.org: an H1, a one-line summary, then sections of links', () => {
    const lines = llmsTxt(root, '').split('\n');
    assert.match(lines[0] ?? '', /^# \S/);
    assert.match(lines.find((line, i) => i > 0 && line.trim()) ?? '', /^> \S/);
    assert.ok(lines.filter((line) => line.startsWith('## ')).length >= 3, 'fewer than three sections');
    assert.ok(lines.some((line) => /^- \[[^\]]+\]\([^)]+\): \S/.test(line)), 'no "- [name](url): notes" links');
  });

  test('links are relative without the site address and absolute with it', () => {
    const relative = [...llmsTxt(root, '').matchAll(/\]\(([^)]+)\)/g)].map((match) => match[1] ?? '');
    const absolute = [...llmsTxt(root, 'https://example.test').matchAll(/\]\(([^)]+)\)/g)].map((match) => match[1] ?? '');
    assert.ok(relative.length > 0 && relative.every((href) => href.startsWith('/')), 'a relative link is not a path');
    assert.deepEqual(absolute, relative.map((href) => `https://example.test${href}`));
    assert.ok(llmsFull(root, 'https://example.test').includes('https://example.test/r/button.json'));
    assert.ok(!llmsFull(root, '').includes('undefined'));
  });

  test('every /r and .txt link points to a generated file', () => {
    const links = [...llmsTxt(root, '').matchAll(/\]\(([^)]+)\)/g)].map((match) => match[1] ?? '');
    for (const href of links.filter((href) => href.startsWith('/r/') || href.endsWith('.txt'))) assert.ok(existsSync(served(href)), `${href} is linked but not generated`);
    for (const item of index.items) assert.ok(links.includes(item.url), `${item.name} is not linked from /llms.txt`);
  });
});

describe('the lint example on /for-agents', () => {
  test('the broken screen fails lint-ui with the rules the page explains', () => {
    const run = lintExample(root);
    assert.equal(run.exitCode, 1, run.output);
    const rules = new Set(run.failures.map((failure) => failure.rule));
    for (const rule of ['P1', 'T1', 'T2', 'H1', 'G3', 'A2']) assert.ok(rules.has(rule), `${rule} no longer fails:\n${run.output}`);
  });
});
