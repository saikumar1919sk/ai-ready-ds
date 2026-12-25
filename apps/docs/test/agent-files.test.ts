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
    assert.deepEqual(item.registryDependencies, ['https://example.test/r/cx.json', 'https://example.test/r/button.json']);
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
