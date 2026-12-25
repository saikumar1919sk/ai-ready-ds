// Stage C, the with-and-without test: read when the site is built from proof/trials/<id>.json (which arm a trial is),
// proof/results/<id>/result.json (what the scorer measured) and proof/results/<id>/review/review.md (the blind review).
// No result is typed by hand, and docs/proof/c-results.md is checked against these figures in test/stage-c.test.ts.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot } from './agent-files';
import { section, tables } from './markdown';

export const ARMS = ['system', 'baseline'] as const;
export type Arm = (typeof ARMS)[number];
export type Brief = 'c-1' | 'c-2';
export const BRIEFS: readonly { id: Brief; name: string }[] = [
  { id: 'c-1', name: 'C-1, Access review' },
  { id: 'c-2', name: 'C-2, Invite user' },
];
export const VISUAL = ['Hierarchy', 'Clarity', 'Spacing', 'Theme quality'] as const;

type Outcome = 'pass' | 'fail' | 'unresolved';
type Check = { id: string; measure: 'coverage' | 'safety' | 'keyboard'; requirement: string; outcome: Outcome; evidence: string };
export type Settled = Check & { scorer: Outcome; reason: string };
type ResultFile = {
  trial: string;
  brief: Brief;
  run: number;
  build: { typecheck: boolean; build: boolean };
  effort: { model: string | null; turns: number | null; seconds: number | null; costUsd: number | null };
  consistency: { colours: number; pixels: number; arbitraryTailwind: number };
  axe: Record<string, { violations: number; rules: { rule: string; states: string[] }[]; notReached: Record<string, string> }>;
  totals: { axeViolations: number | null };
  checks: Check[];
};
export type Trial = {
  id: string;
  brief: Brief;
  arm: Arm;
  run: number;
  model: string;
  axe: number | null;
  checks: Settled[];
  visual: Record<(typeof VISUAL)[number], number>;
  guesses: number;
  turns: number | null;
  seconds: number | null;
  raw: number;
};

const need = <T>(value: T | null | undefined, what: string): T => {
  if (value === null || value === undefined || value === '') throw new Error(`stage-c: ${what} was not found`);
  return value;
};

/** The reviewer's outcome of each check on the sheet, their four scores and their count of the agent's guesses. */
export function readSheet(md: string, where: string) {
  const look = need(tables(section(md, 'Look: 1 (poor) to 5 (excellent)', where))[0], `${where}: the scores`);
  const visual = Object.fromEntries(
    VISUAL.map((name) => {
      const score = Number(look.rows.find((row) => row[''] === name)?.Score);
      if (!Number.isInteger(score) || score < 1 || score > 5) throw new Error(`stage-c: ${where}: no score from 1 to 5 for ${name}`);
      return [name, score];
    }),
  ) as Trial['visual'];
  const settled = new Map<string, { outcome: Outcome; reason: string }>();
  // The evidence can hold an escaped pipe, which is text and not the end of a cell.
  for (const row of tables(section(md, 'Checks to settle by hand', where).replaceAll('\\|', '/'))[0]?.rows ?? []) {
    const match = /^(pass|fail)\b[\s.:,;-]*(.*)$/i.exec(row['Your outcome and reason'] ?? '');
    settled.set(row.Check ?? '', { outcome: need(match?.[1], `${where}: the outcome of ${row.Check}`).toLowerCase() as Outcome, reason: need(match?.[2], `${where}: the reason for ${row.Check}`) });
  }
  const guesses = Number(need(/\*\*m-guesses\*\*[^\n]*\n\s*Answer:\s*(\d+)/.exec(md)?.[1], `${where}: the number of guesses`));
  return { visual, settled, guesses };
}

export function stageCTrials(root = repoRoot()): Trial[] {
  const dir = join(/* turbopackIgnore: true */ root, 'proof', 'trials');
  if (!existsSync(/* turbopackIgnore: true */ dir)) return [];
  return readdirSync(/* turbopackIgnore: true */ dir)
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => {
      const read = (path: string) => readFileSync(/* turbopackIgnore: true */ join(root, 'proof', path), 'utf8');
      const key = JSON.parse(read(`trials/${file}`)) as { id: string; brief: Brief; arm: Arm; run: number };
      const result = JSON.parse(read(`results/${key.id}/result.json`)) as ResultFile;
      const sheet = readSheet(read(`results/${key.id}/review/review.md`), `${key.id}/review.md`);
      const checks = result.checks.map((check) => {
        if (check.outcome === 'pass') return { ...check, scorer: check.outcome, reason: '' };
        const settled = need(sheet.settled.get(check.id), `${key.id}: the review of ${check.id}`);
        return { ...check, scorer: check.outcome, outcome: settled.outcome, reason: settled.reason };
      });
      const { colours, pixels, arbitraryTailwind } = result.consistency;
      return {
        id: key.id, brief: key.brief, arm: key.arm, run: key.run, model: need(result.effort.model, `${key.id}: the model`),
        axe: result.totals.axeViolations, checks, visual: sheet.visual, guesses: sheet.guesses, turns: result.effort.turns, seconds: result.effort.seconds,
        raw: colours + pixels + arbitraryTailwind,
      };
    });
}

export const passed = (trial: Trial, measure: Check['measure']) => trial.checks.filter((check) => check.measure === measure && check.outcome === 'pass').length;
export const outOf = (trial: Trial, measure: Check['measure']) => trial.checks.filter((check) => check.measure === measure).length;

export type Spread = { median: number; min: number; max: number };
export function spread(values: number[]): Spread {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length / 2;
  const median = sorted.length % 2 ? sorted[Math.floor(mid)]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
  return { median, min: sorted[0]!, max: sorted[sorted.length - 1]! };
}

export type Verdict = 'System better' | 'Baseline better' | 'Tie' | 'Lower with the system' | 'Lower in the baseline';
export type MeasureRow = { measure: string; system: Spread; baseline: Spread; verdict: Verdict };

/** Lower or higher is better. "none": the preregistration does not say which is better, so only the lower side is named. */
type Better = 'lower' | 'higher' | 'none';
const measures = (sample: Trial): { name: string; better: Better; of: (trial: Trial) => number }[] => [
  // A trial that does not build has no axe result. It must not count as clean.
  { name: 'Serious or critical axe rules broken', better: 'lower', of: (t) => t.axe ?? Number.POSITIVE_INFINITY },
  { name: `Safety checks passed, of ${outOf(sample, 'safety')}`, better: 'higher', of: (t) => passed(t, 'safety') },
  { name: `Brief coverage, of ${outOf(sample, 'coverage')}`, better: 'higher', of: (t) => passed(t, 'coverage') },
  { name: `Keyboard walk, of ${outOf(sample, 'keyboard')}`, better: 'higher', of: (t) => passed(t, 'keyboard') },
  ...VISUAL.map((name) => ({ name: `${name}, 1 to 5`, better: 'higher' as const, of: (t: Trial) => t.visual[name] })),
  { name: 'Guesses listed by the agent', better: 'none', of: (t) => t.guesses },
  { name: 'Turns', better: 'none', of: (t) => need(t.turns, `${t.id}: turns`) },
  { name: 'Time in seconds', better: 'none', of: (t) => need(t.seconds, `${t.id}: time`) },
  { name: 'Raw values in the code', better: 'none', of: (t) => t.raw },
];

export function compare(trials: Trial[], brief: Brief): MeasureRow[] {
  const of = (arm: Arm) => trials.filter((trial) => trial.brief === brief && trial.arm === arm);
  const sample = need(of('system')[0], `a system trial of ${brief}`);
  return measures(sample).map(({ name, better, of: value }) => {
    const [system, baseline] = [spread(of('system').map(value)), spread(of('baseline').map(value))];
    const lower = system.median < baseline.median;
    const verdict: Verdict = system.median === baseline.median ? 'Tie' : better === 'none' ? (lower ? 'Lower with the system' : 'Lower in the baseline') : lower === (better === 'lower') ? 'System better' : 'Baseline better';
    return { measure: name, system, baseline, verdict };
  });
}

export const show = ({ median, min, max }: Spread) => `${median} (${min} to ${max})`;

/** The scorer's own outcomes, before the review: checks it passed, median and range. Published beside the settled ones. */
export function scorerAlone(trials: Trial[], brief: Brief, arm: Arm, measure: Check['measure']): Spread {
  return spread(trials.filter((t) => t.brief === brief && t.arm === arm).map((t) => t.checks.filter((c) => c.measure === measure && c.scorer === 'pass').length));
}

/** How many outcomes the reviewer settled, and how many of the scorer's fails they overturned. */
export function settledBy(trials: Trial[]) {
  const checks = trials.flatMap((t) => t.checks).filter((c) => c.scorer !== 'pass');
  const fails = checks.filter((c) => c.scorer === 'fail');
  return { unresolved: checks.length - fails.length, fails: fails.length, overturned: fails.filter((c) => c.outcome === 'pass').length };
}

export type Criterion = { criterion: string; outcome: 'Met' | 'Not met' | 'Tied'; detail: string };

/** The success criteria of the preregistration that the figures decide. The third, "publish everything", is a promise and not a figure. */
export function criteria(trials: Trial[]): Criterion[] {
  const system = trials.filter((trial) => trial.arm === 'system');
  const every = (criterion: string, ok: (trial: Trial) => boolean): Criterion => {
    const good = system.filter(ok).length;
    return { criterion, outcome: good === system.length ? 'Met' : 'Not met', detail: `${good} of ${system.length} system runs` };
  };
  const beats = BRIEFS.flatMap(({ id }) => {
    const rows = compare(trials, id);
    return ([['Serious or critical axe', 'accessibility'], ['Safety', 'safety']] as const).map(([start, name]): Criterion => {
      const row = need(rows.find((r) => r.measure.startsWith(start)), start);
      return {
        criterion: `${id.toUpperCase()}: the system's median beats the baseline's on ${name}`,
        outcome: row.verdict === 'System better' ? 'Met' : row.verdict === 'Tie' ? 'Tied' : 'Not met',
        detail: `${row.system.median} against ${row.baseline.median}`,
      };
    });
  });
  return [
    every('Every system run has 0 serious or critical axe violations', (t) => t.axe === 0),
    every('Every system run passes every safety check that applies', (t) => passed(t, 'safety') === outOf(t, 'safety')),
    every('Every system run covers at least 90% of its brief', (t) => passed(t, 'coverage') / outOf(t, 'coverage') >= 0.9),
    ...beats,
  ];
}
