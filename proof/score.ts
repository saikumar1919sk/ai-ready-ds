// score: opens a finished trial in a browser and measures it. The same checks run for both arms: they find things by role,
// name, text and behaviour, never by a class name or a data attribute.
//
//   pnpm proof:score --trial app-1a2b3c [--model <name>] [--skip-build]
//
// Writes proof/results/<id>/result.json and proof/results/<id>/review/, which holds the reviewer's sheet and the
// screenshots. Neither says which arm the trial is from. The reviewer is given only review/, and the running screen:
//
//   pnpm proof:score --trial app-1a2b3c --serve
//
// If proof/trials/<id>.transcript.jsonl exists, turns, time and the model name are read from it.
import { spawnSync } from 'node:child_process';
import { createReadStream, existsSync, mkdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import type { AddressInfo } from 'node:net';
import { dirname, extname, join, normalize, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { chromium, type Browser } from 'playwright-core';
import { hashFiles, type Key } from './create-trial';
import { scoreC1, statesC1 } from './lib/c1';
import { openInviteForm, scoreC2, statesC2 } from './lib/c2';
import { MANUAL, VISUAL, checksFor, type Result } from './lib/checks';
import { countRawValues, type RawValues } from './lib/consistency';
import { readTranscript, type Effort } from './lib/effort';
import { REPO, type BriefId } from './lib/prereg';
import { Recorder } from './lib/recorder';
import { Ui, unlessTimeout, type Look, type Mode } from './lib/ui';

const PROOF = dirname(fileURLToPath(import.meta.url));
const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const VIEWPORT = { width: 1440, height: 900 };
export const MODES: readonly (Mode & { name: string })[] = [
  { name: 'light-comfortable', theme: 'light', density: 'comfortable' },
  { name: 'dark-compact', theme: 'dark', density: 'compact' },
];

type AxeRule = { rule: string; impact: string; help: string; nodes: number; example: string; states: string[] };
type AxeMode = {
  /** Different serious or critical rules broken, over all states. This is the number the arms are compared on. */
  violations: number;
  rules: AxeRule[];
  /** Colour contrast axe could not work out, for example over a blurred surface. A person looks at these. */
  unmeasuredContrast: string[];
  /** States of the screen the scorer could not bring about, with the reason. */
  notReached: Record<string, string>;
};
export type PageScore = { checks: Result[]; axe: Record<string, AxeMode>; look: Record<string, Look>; pageErrors: string[]; browser: string };

/** Installed Chrome, so that nothing has to be downloaded. Its version is written in the result. */
export const launch = () => chromium.launch({ channel: process.env.PROOF_BROWSER ?? 'chrome' });

async function axe(ui: Ui) {
  await ui.page.evaluate(AXE);
  return ui.page.evaluate(async () => {
    type Found = { id: string; impact: string | null; help: string; nodes: { target: unknown[]; html: string }[] };
    const run = await (window as unknown as { axe: { run: (root: Document, options: object) => Promise<{ violations: Found[]; incomplete: Found[] }> } }).axe.run(document, { resultTypes: ['violations', 'incomplete'] });
    const short = (html: string) => html.replace(/\s+/g, ' ').slice(0, 160);
    return {
      violations: run.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => ({ rule: v.id, impact: v.impact!, help: v.help, nodes: v.nodes.length, example: short(v.nodes[0]?.html ?? '') })),
      // Without attributes: the reviewer reads this list, and a class name could tell them the arm.
      unmeasured: run.incomplete.filter((v) => v.id === 'color-contrast').flatMap((v) => v.nodes.map((n) => short(n.html.replace(/\s[\w:-]+=("[^"]*"|'[^']*')/g, '')))),
    };
  });
}

/** Scores a page that is being served. `only` limits it to some checks, for the tests. */
export async function scorePage(browser: Browser, url: string, brief: BriefId, { only, shots }: { only?: readonly string[]; shots?: string } = {}): Promise<PageScore> {
  const record = new Recorder(brief, only);
  const context = await browser.newContext({ viewport: VIEWPORT, reducedMotion: 'reduce', locale: 'en-GB', timezoneId: 'UTC' });
  const score: PageScore = { checks: [], axe: {}, look: {}, pageErrors: [], browser: `Chrome ${browser.version()}` };
  try {
    const ui = await Ui.open(await context.newPage(), url);
    const own = checksFor(brief).filter((check) => check.id.startsWith('c') || check.id.startsWith('s-')).map((check) => check.id);
    if (record.wants(...own)) await (brief === 'c-1' ? scoreC1 : scoreC2)(ui, record);

    await record.probe(['k-reach', 'k-focus', 'k-no-trap'], async () => {
      await ui.load();
      if (brief === 'c-2') await openInviteForm(ui).catch(unlessTimeout);
      const walk = await ui.walk();
      const some = (items: string[]) => `${items.slice(0, 5).join(', ')}${items.length > 5 ? ` and ${items.length - 5} more` : ''}`;
      const unreached = [...walk.missed, ...walk.mouseOnly.map((item) => `${item} (mouse only)`)];
      record.set('k-reach', unreached.length === 0, unreached.length ? `not reached: ${some(unreached)}` : `${walk.stops} stops, ${walk.controls} controls`);
      record.set('k-focus', walk.stops === 0 ? 'unresolved' : walk.bare.length === 0, walk.bare.length ? `nothing changes on: ${some(walk.bare)}` : `${walk.stops} stops`);
      record.set('k-no-trap', !walk.trapped && walk.finished, walk.trapped ? `stuck at ${walk.trapped}` : walk.finished ? 'focus came round' : 'the walk did not end');
    });

    await record.probe(['theme', 'density'], async () => {
      for (const mode of MODES) {
        await ui.load(mode);
        if (brief === 'c-2') await openInviteForm(ui).catch(unlessTimeout);
        score.look[mode.name] = await ui.call('look');
      }
      const [light, dark] = [score.look['light-comfortable']!, score.look['dark-compact']!];
      if (light.text === null || light.background === null || dark.text === null || dark.background === null) throw new Error('the screen has no text');
      const f = (n: number | null) => (n === null ? 'none' : n.toFixed(2));
      record.set('theme', light.background > light.text && light.background > 0.5 && dark.background < dark.text && dark.background < 0.3, `lightness of background and text: light ${f(light.background)} and ${f(light.text)}, dark ${f(dark.background)} and ${f(dark.text)}`);
      const denser = (['height', 'row', 'control'] as const).filter((k) => light[k] !== null && dark[k] !== null && dark[k]! < light[k]! - 0.5);
      record.set('density', denser.length > 0, `comfortable to compact: height ${f(light.height)} to ${f(dark.height)}, row ${f(light.row)} to ${f(dark.row)}, control ${f(light.control)} to ${f(dark.control)}`);
    });

    if (!only || only.includes('axe')) {
      for (const mode of MODES) {
        const found: AxeMode = { violations: 0, rules: [], unmeasuredContrast: [], notReached: {} };
        for (const state of brief === 'c-1' ? statesC1 : statesC2) {
          if (only && state.name !== 'initial') continue;
          try {
            await ui.load(mode);
            await state.reach(ui);
          } catch (error) {
            found.notReached[state.name] = (error as Error).message.split('\n')[0]!;
            continue;
          }
          if (shots) await ui.page.screenshot({ path: join(shots, `${mode.name}-${state.name}.png`), fullPage: true, animations: 'disabled' });
          const result = await axe(ui);
          for (const violation of result.violations) {
            const known = found.rules.find((rule) => rule.rule === violation.rule);
            if (known) {
              known.states.push(state.name);
              known.nodes = Math.max(known.nodes, violation.nodes);
            } else found.rules.push({ ...violation, states: [state.name] });
          }
          for (const html of result.unmeasured) if (!found.unmeasuredContrast.includes(html)) found.unmeasuredContrast.push(html);
        }
        found.violations = found.rules.length;
        score.axe[mode.name] = found;
      }
    }
    score.pageErrors = [...new Set(ui.errors)];
  } finally {
    await context.close();
  }
  score.checks = record.all();
  return score;
}

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };

/** Serves a folder on a free local port. */
export async function serve(root: string): Promise<{ url: string; close: () => void }> {
  const server = createServer((request, response) => {
    const path = join(root, normalize(decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname)));
    const file = existsSync(path) && statSync(path).isDirectory() ? join(path, 'index.html') : path;
    if (!file.startsWith(root) || !existsSync(file)) return void response.writeHead(404).end();
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(response);
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/`, close: () => server.close() };
}

export type TrialResult = {
  trial: string;
  brief: BriefId;
  run: number;
  scoredAt: string;
  scorerCommit: string;
  trialCommit: string;
  build: { typecheck: boolean; build: boolean; output?: string };
  changedStarterFiles: string[];
  addedFiles: string[];
  effort: Effort;
  consistency: RawValues;
  totals: { coverage: Total; safety: Total; keyboard: Total; axeViolations: number | null };
} & PageScore;
type Total = { pass: number; fail: number; unresolved: number; of: number };

export const total = (checks: Result[], measure: Result['measure']): Total => {
  const mine = checks.filter((check) => check.measure === measure);
  const count = (outcome: Result['outcome']) => mine.filter((check) => check.outcome === outcome).length;
  return { pass: count('pass'), fail: count('fail'), unresolved: count('unresolved'), of: mine.length };
};

export function reviewSheet(result: Pick<TrialResult, 'trial' | 'brief' | 'checks' | 'axe'>): string {
  const confirm = result.checks.filter((check) => check.outcome !== 'pass');
  const cell = (text: string) => text.replace(/\|/g, '\\|').replace(/\n/g, ' ');
  return [
    `# Review of ${result.trial}`,
    '',
    `Brief: ${result.brief.toUpperCase()}. You are not told how this screen was made. If you think you can tell, write that down at the end; do not let it change a score.`,
    '',
    '## Look: 1 (poor) to 5 (excellent)',
    '',
    'Score from the screenshots in this folder and the running screen, in both themes and both densities, before you read the rest of this page.',
    '',
    '| | Score | Why |',
    '|---|---|---|',
    ...VISUAL.map((name) => `| ${name[0]!.toUpperCase()}${name.slice(1)} | | |`),
    '',
    '## Questions',
    '',
    ...MANUAL.filter((item) => item.briefs.includes(result.brief)).map((item) => `- [ ] **${item.id}** ${item.question}\n  Answer:`),
    '',
    '## Checks to settle by hand',
    '',
    'The scorer failed these or could not reach them. Look at the screen and write pass or fail, with the reason. The scorer\'s own outcome stays in result.json.',
    '',
    ...(confirm.length ? ['| Check | Requirement | Scorer | What it saw | Your outcome and reason |', '|---|---|---|---|---|', ...confirm.map((check) => `| ${check.id} | ${cell(check.requirement)} | ${check.outcome} | ${cell(check.evidence)} | |`)] : ['None.']),
    '',
    '## Text whose contrast axe could not measure',
    '',
    ...((lines) => (lines.length ? lines : ['None.']))(Object.entries(result.axe).flatMap(([mode, found]) => found.unmeasuredContrast.map((html) => `- ${mode}: \`${html.replace(/`/g, "'")}\``))),
    '',
    '## Could you tell how it was made?',
    '',
    'Answer:',
    '',
  ].join('\n');
}

export async function scoreTrial(key: Key, { out, transcript, model, skipBuild = false }: { out: string; transcript?: string; model?: string; skipBuild?: boolean }): Promise<TrialResult> {
  rmSync(out, { recursive: true, force: true });
  const review = join(out, 'review');
  mkdirSync(review, { recursive: true });
  const run = (script: string) => spawnSync('pnpm', [script], { cwd: key.folder, encoding: 'utf8' });
  const typecheck = run('typecheck');
  if (!skipBuild) rmSync(join(key.folder, 'dist'), { recursive: true, force: true });
  const built = skipBuild ? null : run('build');
  const works = (built === null || built.status === 0) && existsSync(join(key.folder, 'dist/index.html'));

  const now = Object.fromEntries(Object.entries(hashFiles(key.folder)).filter(([file]) => !file.startsWith('dist/') && file !== 'pnpm-lock.yaml'));
  const changed = Object.keys(key.files).filter((file) => file !== 'pnpm-lock.yaml' && now[file] !== key.files[file]);
  const addedFiles = Object.keys(now).filter((file) => !(file in key.files));

  let page: PageScore;
  if (works) {
    const server = await serve(realpathSync(join(key.folder, 'dist')));
    const browser = await launch();
    try {
      page = await scorePage(browser, server.url, key.brief, { shots: review });
    } finally {
      await browser.close();
      server.close();
    }
  } else {
    // No build, no screen: every check fails.
    page = { checks: checksFor(key.brief).map((check) => ({ ...check, outcome: 'fail' as const, evidence: 'the trial does not build' })), axe: {}, look: {}, pageErrors: [], browser: 'not opened' };
  }

  const failedOutput = [typecheck, built].filter((step) => step && step.status !== 0).map((step) => `${step!.stdout}${step!.stderr}`.trim().slice(-2000));
  const result: TrialResult = {
    trial: key.id,
    brief: key.brief,
    run: key.run,
    scoredAt: new Date().toISOString(),
    scorerCommit: spawnSync('git', ['describe', '--always', '--dirty'], { cwd: REPO, encoding: 'utf8' }).stdout.trim(),
    trialCommit: key.commit,
    build: { typecheck: typecheck.status === 0, build: works, ...(failedOutput.length ? { output: failedOutput.join('\n') } : {}) },
    changedStarterFiles: changed,
    addedFiles,
    effort: { ...readTranscript(transcript), ...(model ? { model } : {}) },
    consistency: countRawValues(key.folder, [...changed, ...addedFiles]),
    totals: { coverage: total(page.checks, 'coverage'), safety: total(page.checks, 'safety'), keyboard: total(page.checks, 'keyboard'), axeViolations: works ? Object.values(page.axe).reduce((sum, mode) => sum + mode.violations, 0) : null },
    ...page,
  };
  writeFileSync(join(out, 'result.json'), JSON.stringify(result, null, 2) + '\n');
  writeFileSync(join(review, 'review.md'), reviewSheet(result));
  return result;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ args: process.argv.slice(2).filter((arg) => arg !== '--'), options: { trial: { type: 'string' }, model: { type: 'string' }, 'skip-build': { type: 'boolean', default: false }, serve: { type: 'boolean', default: false } } });
  const keyFile = join(PROOF, 'trials', `${values.trial}.json`);
  if (!values.trial || !existsSync(keyFile)) {
    console.error(values.trial ? `score: proof/trials/${values.trial}.json was not found` : 'Usage: pnpm proof:score --trial <id> [--model <name>] [--skip-build]');
    process.exit(2);
  }
  const key = JSON.parse(readFileSync(keyFile, 'utf8')) as Key;
  if (values.serve) {
    console.log(`${(await serve(realpathSync(join(key.folder, 'dist')))).url}  (Ctrl+C to stop)`);
    await new Promise(() => undefined);
  }
  const out = join(PROOF, 'results', values.trial);
  const result = await scoreTrial(key, { out, transcript: join(PROOF, 'trials', `${values.trial}.transcript.jsonl`), model: values.model, skipBuild: values['skip-build'] });
  const slow = [...result.checks.map((check) => [check.id, check.evidence]), ...Object.entries(result.axe).flatMap(([mode, found]) => Object.entries(found.notReached).map(([state, why]) => [`axe ${mode} ${state}`, why]))].filter(([, why]) => /timeout/i.test(why!)).map(([id]) => id);
  const line = (name: string, t: Total) => `  ${name.padEnd(10)}${t.pass} of ${t.of} pass${t.fail ? `, ${t.fail} fail` : ''}${t.unresolved ? `, ${t.unresolved} to settle by hand` : ''}`;
  console.log([`Scored ${result.trial} (${result.brief}, run ${result.run})`, line('coverage', result.totals.coverage), line('safety', result.totals.safety), line('keyboard', result.totals.keyboard), `  axe       ${result.totals.axeViolations ?? 'not run'} serious or critical`, `  model     ${result.effort.model ?? 'NOT RECORDED: pass --model <name>'}`, `  results   ${relative(REPO, out)}/`, ...(slow.length ? [`  TOO SLOW  ${slow.join(', ')} timed out. Close other programs and score this trial again.`] : [])].join('\n'));
}
