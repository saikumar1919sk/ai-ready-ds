// The preregistration is what the code does: the same checks, in the same words, and the numbers it gives for them.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CHECKS, MANUAL, checksFor } from '../lib/checks';
import { PREREGISTRATION, promptFor } from '../lib/prereg';

const md = readFileSync(PREREGISTRATION, 'utf8');
const rows = (heading: string) =>
  md
    .slice(md.indexOf(`### ${heading}`))
    .split('\n\n')
    .find((block) => block.startsWith('|'))!
    .split('\n')
    .slice(2)
    .map((row) => row.slice(2, -2).split(' | '));
const briefs = (ids: readonly string[]) => ids.map((id) => id.toUpperCase()).join(', ');

test('every automatic check is listed, and nothing else', () => {
  assert.deepEqual(rows('Automatic checks'), CHECKS.map((check) => [`\`${check.id}\``, check.measure, briefs(check.briefs), check.requirement]));
});

test('every manual question is listed, and nothing else', () => {
  assert.deepEqual(rows('Manual checklist'), MANUAL.map((item) => [`\`${item.id}\``, briefs(item.briefs), item.question]));
});

test('the counts in the text are right', () => {
  const count = (brief: 'c-1' | 'c-2', measure: string) => checksFor(brief).filter((check) => check.measure === measure).length;
  assert.ok(md.includes(`${count('c-1', 'safety')} for C-1, ${count('c-2', 'safety')} for C-2`));
  assert.ok(md.includes(`out of ${count('c-1', 'coverage')} for C-1 and ${count('c-2', 'coverage')} for C-2`));
  for (const brief of ['c-1', 'c-2'] as const) assert.ok(md.includes(`${Math.ceil(count(brief, 'coverage') * 0.9)} of ${count(brief, 'coverage')}`));
});

test('the prompts are the ones that were preregistered', () => {
  // If this fails, the wording an agent is sent has changed. After the first trial that must not happen.
  const hash = (text: string) => createHash('sha256').update(text).digest('hex').slice(0, 12);
  assert.deepEqual(
    (['c-1', 'c-2'] as const).flatMap((brief) => (['system', 'baseline'] as const).map((arm) => hash(promptFor(brief, arm)))),
    ['87f216dbc8ed', '179507f746db', '7fb8a97eca70', '29ba303702b2'],
  );
});
