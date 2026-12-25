// Stage C: the readers find a complete set of trials, and docs/proof/c-results.md says what the result files say.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { repoRoot } from '../src/lib/agent-files';
import { ARMS, BRIEFS, compare, criteria, outOf, passed, scorerAlone, show, spread, stageCTrials, type Trial } from '../src/lib/stage-c';

const root = repoRoot(import.meta.dirname);
const trials = stageCTrials(root);
const page = readFileSync(join(root, 'docs/proof/c-results.md'), 'utf8');

describe('Stage C', () => {
  test('there are 3 runs of each arm for each brief, by one model, with nothing left unresolved', () => {
    for (const { id } of BRIEFS) for (const arm of ARMS) assert.deepEqual(trials.filter((t) => t.brief === id && t.arm === arm).map((t) => t.run).sort(), [1, 2, 3]);
    assert.equal(new Set(trials.map((t) => t.model)).size, 1);
    assert.ok(trials.every((t) => t.checks.every((check) => check.outcome !== 'unresolved')));
  });

  test('the median and range', () => {
    assert.deepEqual(spread([5, 1, 3]), { median: 3, min: 1, max: 5 });
    assert.deepEqual(spread([4, 1]), { median: 2.5, min: 1, max: 4 });
  });

  test('a tie is a tie, and a worse system median is not met', () => {
    const outcomes = (list: Trial[]) => criteria(list).filter((c) => c.criterion.startsWith('C-1') && c.criterion.endsWith('accessibility')).map((c) => c.outcome);
    const withAxe = (system: number, baseline: number) => trials.map((t) => ({ ...t, axe: t.arm === 'system' ? system : baseline }));
    assert.deepEqual([outcomes(withAxe(1, 1)), outcomes(withAxe(2, 1)), outcomes(withAxe(0, 1))], [['Tied'], ['Not met'], ['Met']]);
  });

  test('c-results.md has every criterion, measure and trial as computed', () => {
    const has = (row: string) => assert.ok(page.includes(row), `c-results.md is missing: ${row}`);
    for (const c of criteria(trials)) has(`| ${c.criterion} | ${c.outcome} | ${c.detail} |`);
    for (const { id } of BRIEFS) {
      for (const row of compare(trials, id)) has(`| ${row.measure} | ${show(row.system)} | ${show(row.baseline)} | ${row.verdict} |`);
      for (const measure of ['safety', 'coverage'] as const) has(`| ${id.toUpperCase()}, ${measure} | ${show(scorerAlone(trials, id, 'system', measure))} | ${show(scorerAlone(trials, id, 'baseline', measure))} |`);
    }
    for (const t of trials) has(`| ${t.id} | ${t.brief.toUpperCase()} | ${t.arm} | ${t.run} | ${t.axe} | ${passed(t, 'safety')} of ${outOf(t, 'safety')} | ${passed(t, 'coverage')} of ${outOf(t, 'coverage')} |`);
  });
});
