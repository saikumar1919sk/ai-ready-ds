// The two arms differ only in what the preregistration says, and the baseline has no trace of the design system.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { TRACES, createTrial, inheritedFrom, listFiles, type Key } from '../create-trial';
import { REPO, promptFor } from '../lib/prereg';
import { scoreTrial } from '../score';

const root = realpathSync(mkdtempSync(join(tmpdir(), 'trials-')));
const options = { brief: 'c-1', out: join(root, 'out'), keys: join(root, 'keys'), allowDirty: true } as const;
let system: Key;
let baseline: Key;
const read = (key: Key, file: string) => readFileSync(join(key.folder, file), 'utf8');
const pnpm = (key: Key, script: string) => {
  const run = spawnSync('pnpm', [script], { cwd: key.folder, encoding: 'utf8' });
  return { ok: run.status === 0, output: run.stdout + run.stderr };
};

before(async () => {
  [system, baseline] = await Promise.all([createTrial({ ...options, arm: 'system', run: 1 }), createTrial({ ...options, arm: 'baseline', run: 1 })]);
});
after(() => rmSync(root, { recursive: true, force: true }));

describe('create-trial', () => {
  test('both arms have the same starter; only styles.css, package.json and the lockfile differ', () => {
    const files = listFiles(join(REPO, 'proof/starter'));
    for (const file of files) assert.equal(read(baseline, file), readFileSync(join(REPO, 'proof/starter', file), 'utf8'), file);
    assert.deepEqual(files.filter((file) => read(system, file) !== read(baseline, file)), ['package.json', 'src/styles.css']);
    assert.deepEqual(listFiles(baseline.folder), [...files, 'pnpm-lock.yaml'].sort());
  });

  test('the system arm adds CLAUDE.md, the rules, the registry and the built packages, and nothing else', () => {
    const extra = listFiles(system.folder).filter((file) => !listFiles(baseline.folder).includes(file));
    const allowed = /^(CLAUDE\.md|\.claude\/rules\/[\w-]+\.md|registry\/[\w-]+\.json|packages\/(ui|tokens)\/(package\.json|dist\/.+\.(js|css|d\.ts)|scripts\/lint-ui\.mjs))$/;
    assert.deepEqual(extra.filter((file) => !allowed.test(file.split(sep).join('/'))), []);
    for (const file of ['CLAUDE.md', '.claude/rules/tokens.md', '.claude/rules/components.md', '.claude/rules/ai-patterns.md', '.claude/rules/accessibility.md', 'registry/registry.json', 'registry/button.json']) assert.equal(read(system, file), readFileSync(join(REPO, file), 'utf8'), file);
  });

  test('the baseline names the design system nowhere, installed packages included', () => {
    for (const file of listFiles(baseline.folder)) assert.ok(!TRACES.test(file) && !TRACES.test(read(baseline, file)), file);
    assert.ok(!existsSync(join(baseline.folder, 'node_modules/@ai-ready-ds')));
    assert.ok(!/system|baseline/.test(baseline.folder.slice(root.length)));
  });

  test('both arms type-check and build, and the system arm lints', () => {
    for (const key of [system, baseline]) {
      const run = pnpm(key, 'check');
      assert.ok(run.ok, run.output);
    }
    assert.match(pnpm(system, 'lint').output, /lint-ui: OK/);
  });

  test('in the system arm the components resolve, are styled, and the lint applies the app rules to src/', () => {
    const file = join(system.folder, 'src/screen.tsx');
    const placeholder = readFileSync(file, 'utf8');
    writeFileSync(file, "import { Button } from '@ai-ready-ds/ui';\nexport function Screen() {\n  return <Button variant=\"primary\">Go</Button>;\n}\n");
    const good = pnpm(system, 'check');
    assert.ok(good.ok, good.output);
    writeFileSync(file, 'export function Screen() {\n  return <button className="p-4 bg-[#fff]">Go</button>;\n}\n');
    const bad = pnpm(system, 'lint');
    writeFileSync(file, "import { Button } from '@ai-ready-ds/ui';\nexport function Screen() {\n  return <Button variant=\"huge\">Go</Button>;\n}\n");
    const type = pnpm(system, 'typecheck');
    writeFileSync(file, placeholder);
    assert.ok(!bad.ok);
    for (const rule of ['P1', 'T1', 'T2']) assert.match(bad.output, new RegExp(`src/screen\\.tsx: \\[${rule}\\]`));
    assert.ok(!type.ok, 'an unknown variant must fail the type check');
  });

  test('a finished trial can be scored, and nothing given to the reviewer says which arm it is', async () => {
    // The placeholder screen is no answer to the brief: this only shows that scoring runs from end to end.
    for (const key of [system, baseline]) {
      const out = join(root, 'results', key.id);
      const result = await scoreTrial(key, { out });
      assert.ok(result.build.build && result.build.typecheck, result.build.output);
      assert.deepEqual([result.changedStarterFiles, result.addedFiles], [[], []]);
      assert.equal(result.totals.axeViolations, 0, 'the shell itself must be clean in both arms');
      assert.equal(result.checks.find((check) => check.id === 'k-focus')?.outcome, 'pass');
      assert.ok(existsSync(join(out, 'review/light-comfortable-initial.png')) && existsSync(join(out, 'review/dark-compact-initial.png')));
      assert.ok(!('arm' in result) && !/groundwork|baseline|ai-ready/i.test(readFileSync(join(out, 'review/review.md'), 'utf8')));
    }
  });

  test('the prompt is the preregistered text; only the system arm gets the extra line', () => {
    const [a, b] = [promptFor('c-1', 'system'), promptFor('c-1', 'baseline')];
    assert.equal(readFileSync(join(root, 'keys', `${system.id}.prompt.txt`), 'utf8'), a);
    assert.equal(a.replace('Follow CLAUDE.md. In registry items, read meta only. You may run the lint command.\n\n', ''), b);
    assert.ok(b.startsWith('Build the brief in src/screen.tsx.') && b.trimEnd().endsWith('It must work in light and dark themes, and in comfortable and compact density.'));
    assert.ok(!TRACES.test(b.replace(/IAM console/g, '')));
  });

  test('refused: the same run twice, a folder in this repository, and one that would inherit instructions', async () => {
    await assert.rejects(createTrial({ ...options, arm: 'system', run: 1 }), /exists already/);
    await assert.rejects(createTrial({ ...options, arm: 'system', run: 2, out: join(REPO, 'proof', 'node_modules', '.trials') }), /outside this repository/);
    const nested = join(root, 'nested');
    cpSync(join(REPO, '.claude/rules'), join(nested, '.claude/rules'), { recursive: true });
    await assert.rejects(createTrial({ ...options, arm: 'baseline', run: 2, out: join(nested, 'out') }), /would inherit/);
  });

  test("the user's own ~/.claude is not counted as inherited", () => {
    assert.ok(!inheritedFrom(join(homedir(), 'ui-trials', 'x')).includes(join(homedir(), '.claude')));
  });
});
