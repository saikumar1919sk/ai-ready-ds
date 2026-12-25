// create-trial: makes one trial folder, outside this repository, for one arm of the with-and-without test.
//
//   pnpm proof:create --brief c-1 --arm system --run 1 [--out ~/ui-trials] [--no-install]
//
// Both arms get proof/starter, byte for byte. The system arm also gets CLAUDE.md, .claude/rules, registry/, the built
// packages and the lint command, and its src/styles.css imports the tokens. Nothing else differs: test/create.test.ts
// compares the two folders.
//
// The folder name is random, so neither the agent nor the reviewer can read the arm from a path. Which arm it is goes in
// proof/trials/<id>.json, in this repository, beside the exact prompt to send. This script starts no agent.
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { build } from 'esbuild';
import { ARMS, BRIEFS, REPO, promptFor, type Arm, type BriefId } from './lib/prereg';

const PROOF = dirname(fileURLToPath(import.meta.url));
export const TRIALS = join(PROOF, 'trials');

/** What the system arm is given, as it is committed. */
const SYSTEM_PATHS = ['CLAUDE.md', '.claude/rules', 'registry', 'packages/tokens', 'packages/ui'];

/** Words that would tell a baseline agent about the design system. Searched for in every file and path it is given. */
export const TRACES = /ai-ready|groundwork|glacier|--ds-|data-ds|lint-ui|claude|registry\.json|design[- ]system|proof/i;

/** The same for the path of the folder, which every agent sees. */
const NAMES = /ai-ready|groundwork|glacier|design[- ]system|baseline/i;

export type Key = {
  id: string;
  brief: BriefId;
  arm: Arm;
  run: number;
  folder: string;
  createdAt: string;
  commit: string;
  /** SHA-256 of every file as created, so the scorer can say which starter files the agent changed. */
  files: Record<string, string>;
};

export function listFiles(dir: string, root = dir): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.name !== 'node_modules' && entry.name !== '.DS_Store')
    .flatMap((entry) => (entry.isDirectory() ? listFiles(join(dir, entry.name), root) : [relative(root, join(dir, entry.name))]))
    .sort();
}

export const hashFiles = (dir: string) => Object.fromEntries(listFiles(dir).map((file) => [file, createHash('sha256').update(readFileSync(join(dir, file))).digest('hex')]));

/**
 * Agents read instruction files from every folder above the one they work in, and pnpm joins a workspace it finds there.
 * So a trial folder may have none of these above it. ~/.claude is the user's own configuration, not a project's: it is
 * the same for both arms, and the run command in the README leaves it out.
 */
export function inheritedFrom(folder: string): string[] {
  const found: string[] = [];
  for (let dir = dirname(folder); ; dir = dirname(dir)) {
    for (const name of ['CLAUDE.md', 'CLAUDE.local.md', 'AGENTS.md', '.claude', '.git', 'pnpm-workspace.yaml', 'node_modules']) {
      if (name === '.claude' && dir === realpathSync(homedir())) continue;
      if (existsSync(join(dir, name))) found.push(join(dir, name));
    }
    if (dirname(dir) === dir) return found;
  }
}

function replaceOnce(text: string, from: string, to: string, where: string): string {
  if (text.split(from).length !== 2) throw new Error(`create-trial: expected exactly one "${from}" in ${where}`);
  return text.replace(from, () => to);
}

const versionOf = (name: string) => (JSON.parse(readFileSync(join(REPO, 'packages/ui/node_modules', name, 'package.json'), 'utf8')) as { version: string }).version;
const writeJson = (file: string, value: unknown) => writeFileSync(file, JSON.stringify(value, null, 2) + '\n');

async function addSystem(folder: string) {
  cpSync(join(REPO, 'CLAUDE.md'), join(folder, 'CLAUDE.md'));
  cpSync(join(REPO, '.claude/rules'), join(folder, '.claude/rules'), { recursive: true });
  cpSync(join(REPO, 'registry'), join(folder, 'registry'), { recursive: true });

  // The packages keep their paths from this repository, so what CLAUDE.md says about packages/tokens/dist holds here too.
  // They are built: JavaScript and type declarations, no TypeScript source and no tests.
  const tokens = join(folder, 'packages/tokens');
  cpSync(join(REPO, 'packages/tokens/dist'), join(tokens, 'dist'), { recursive: true });
  writeJson(join(tokens, 'package.json'), {
    name: '@ai-ready-ds/tokens',
    version: '0.1.0',
    type: 'module',
    exports: {
      './tokens.css': './dist/tokens.css',
      './tailwind.css': './dist/tailwind.css',
      './types': { types: './dist/tokens.d.ts' },
      './values': { types: './dist/values.d.ts', default: './dist/values.js' },
    },
    files: ['dist'],
  });

  const ui = join(folder, 'packages/ui');
  const source = JSON.parse(readFileSync(join(REPO, 'packages/ui/package.json'), 'utf8')) as { version: string; dependencies: Record<string, string> };
  const external = Object.keys(source.dependencies).filter((name) => name !== '@ai-ready-ds/tokens');
  await build({
    entryPoints: [join(REPO, 'packages/ui/src/index.ts')],
    outfile: join(ui, 'dist/index.js'),
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    jsx: 'automatic',
    // tokens/values holds two numbers and is bundled; React and the libraries stay imports.
    external: external.flatMap((name) => [name, `${name}/*`]),
    logLevel: 'warning',
  });
  execFileSync(process.execPath, [join(REPO, 'packages/ui/node_modules/typescript/bin/tsc'), '-p', join(PROOF, 'tsconfig.ui-types.json'), '--outDir', join(ui, 'dist')], { stdio: 'inherit' });
  writeJson(join(ui, 'package.json'), {
    name: '@ai-ready-ds/ui',
    version: source.version,
    type: 'module',
    exports: { '.': { types: './dist/index.d.ts', default: './dist/index.js' } },
    files: ['dist'],
    dependencies: Object.fromEntries(external.filter((name) => !name.startsWith('react')).map((name) => [name, versionOf(name)])),
    peerDependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' },
  });

  // The lint, unchanged but for what counts as app code: here that is src/, not apps/. Without this, rule P1 (no raw
  // <button>, <input>, …) would silently not apply to the screen.
  const lint = 'packages/ui/scripts/lint-ui.mjs';
  mkdirSync(join(ui, 'scripts'), { recursive: true });
  writeFileSync(join(folder, lint), replaceOnce(readFileSync(join(REPO, lint), 'utf8'), "file.startsWith('apps/')", "file.startsWith('src/')", lint));

  const manifest = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8')) as { scripts: Record<string, string>; dependencies: Record<string, string> };
  manifest.scripts.lint = `node ${lint} --dir=src`;
  // CLAUDE.md asks for `pnpm check`. In both arms it runs what that arm may run.
  manifest.scripts.check = 'pnpm typecheck && pnpm lint && pnpm build';
  manifest.dependencies = { '@ai-ready-ds/tokens': 'file:./packages/tokens', '@ai-ready-ds/ui': 'file:./packages/ui', ...manifest.dependencies };
  writeJson(join(folder, 'package.json'), manifest);

  let css = readFileSync(join(folder, 'src/styles.css'), 'utf8');
  css = replaceOnce(css, '@import "tailwindcss";\n', '@import "tailwindcss";\n@import "@ai-ready-ds/tokens/tokens.css";\n@import "@ai-ready-ds/tokens/tailwind.css";\n@source "../packages/ui/dist";\n', 'styles.css');
  css = replaceOnce(css, 'background-color: Canvas;', 'background-color: var(--ds-surface-base);', 'styles.css');
  css = replaceOnce(css, 'color: CanvasText;', 'color: var(--ds-text-primary);', 'styles.css');
  writeFileSync(join(folder, 'src/styles.css'), css);
}

export type Options = { brief: BriefId; arm: Arm; run: number; out: string; install?: boolean; keys?: string; allowDirty?: boolean };

export async function createTrial({ brief, arm, run, out, install = true, keys = TRIALS, allowDirty = false }: Options): Promise<Key> {
  const git = (...args: string[]) => execFileSync('git', args, { cwd: REPO, encoding: 'utf8' }).trim();
  const dirty = git('status', '--porcelain', '--', ...SYSTEM_PATHS, 'proof/starter', 'docs/proof/c-preregistration.md');
  if (dirty && !allowDirty) throw new Error(`create-trial: commit these first, so that a trial can be traced to a commit:\n${dirty}`);

  mkdirSync(keys, { recursive: true });
  for (const file of readdirSync(keys).filter((name) => name.endsWith('.json'))) {
    const key = JSON.parse(readFileSync(join(keys, file), 'utf8')) as Key;
    if (key.brief === brief && key.arm === arm && key.run === run) throw new Error(`create-trial: ${brief}, ${arm}, run ${run} exists already: ${key.id}`);
  }

  const inRepo = (path: string) => !relative(realpathSync(REPO), path).startsWith('..');
  const refuse = () => new Error('create-trial: --out must be outside this repository');
  if (inRepo(resolve(out))) throw refuse();
  mkdirSync(out, { recursive: true });
  const parent = realpathSync(out);
  if (inRepo(parent)) throw refuse(); // through a link
  const id = `app-${randomBytes(3).toString('hex')}`;
  const folder = join(parent, id);
  const inherited = inheritedFrom(folder);
  if (inherited.length) throw new Error(`create-trial: an agent in ${folder} would inherit:\n  ${inherited.join('\n  ')}`);
  if (NAMES.test(folder)) throw new Error(`create-trial: the path ${folder} names the design system. Choose another --out`);

  cpSync(join(PROOF, 'starter'), folder, { recursive: true, filter: (path) => !/node_modules|\.DS_Store/.test(relative(PROOF, path)) });
  if (arm === 'system') await addSystem(folder);
  if (install) execFileSync('pnpm', ['install', '--silent'], { cwd: folder, stdio: 'inherit' });

  if (arm === 'baseline') {
    const traces = listFiles(folder).filter((file) => TRACES.test(file) || TRACES.test(readFileSync(join(folder, file), 'utf8')));
    if (traces.length) throw new Error(`create-trial: the baseline folder has a trace of the design system in ${traces.join(', ')}`);
  }

  const key: Key = { id, brief, arm, run, folder, createdAt: new Date().toISOString(), commit: git('rev-parse', 'HEAD'), files: hashFiles(folder) };
  writeJson(join(keys, `${id}.json`), key);
  writeFileSync(join(keys, `${id}.prompt.txt`), promptFor(brief, arm));
  return key;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    args: process.argv.slice(2).filter((arg) => arg !== '--'),
    options: { brief: { type: 'string' }, arm: { type: 'string' }, run: { type: 'string' }, out: { type: 'string', default: join(homedir(), 'ui-trials') }, 'no-install': { type: 'boolean', default: false } },
  });
  const brief = BRIEFS.find((b) => b === values.brief);
  const arm = ARMS.find((a) => a === values.arm);
  const run = Number(values.run);
  if (!brief || !arm || !Number.isInteger(run) || run < 1) {
    console.error('Usage: pnpm proof:create --brief c-1|c-2 --arm system|baseline --run 1 [--out <folder outside the repository>] [--no-install]');
    process.exit(2);
  }
  try {
    const key = await createTrial({ brief, arm, run, out: resolve(values.out), install: !values['no-install'] });
    console.log(`Created ${key.id}\n  folder  ${key.folder}\n  key     ${relative(REPO, join(TRIALS, key.id))}.json\n  prompt  ${relative(REPO, join(TRIALS, key.id))}.prompt.txt\nNo agent was started. See proof/README.md for the run command.`);
  } catch (error) {
    console.error((error as Error).message);
    process.exit(1);
  }
}
