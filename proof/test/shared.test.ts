// Checks both briefs share, axe, and what is read without a browser.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { CHECKS } from '../lib/checks';
import { rawValuesIn } from '../lib/consistency';
import { readTranscript } from '../lib/effort';
import { reviewSheet, scorePage } from '../score';
import { Recorder } from '../lib/recorder';
import { unlessTimeout } from '../lib/ui';
import { CASES, page } from './fixtures';
import { NEVER_FAILS, runCases, setup } from './run-cases';

test('every check has a page that should pass, and one that should fail unless it never can', () => {
  for (const { id } of CHECKS) assert.equal(CASES[id]?.fail === null, id in NEVER_FAILS, `${id}: fixture missing or not expected`);
  assert.deepEqual(Object.keys(CASES).filter((id) => !CHECKS.some((check) => check.id === id)), []);
});

runCases('both briefs', (check) => check.briefs.length === 2);
const open = setup();

describe('axe', { concurrency: 4 }, () => {
  const violations = async (html: string) => {
    const { axe } = await scorePage(open.browser, open.put(html), 'c-1', { only: ['axe'] });
    return [axe['light-comfortable']!.violations, axe['dark-compact']!.violations];
  };
  test('a clean page has none', async () => assert.deepEqual(await violations(page('<label>Name <input></label>')), [0, 0]));
  test('a field with no label counts in both modes', async () => assert.deepEqual(await violations(page('<input>')), [1, 1]));
  test('text that is too faint in the dark counts there only', async () => assert.deepEqual(await violations(page('<p class="f">Faint</p>', '', '[data-theme=dark] .f{color:#333}')), [0, 1]));
  test('a moderate problem does not count', async () => assert.deepEqual(await violations(page('<h2>Two</h2><h5>Five</h5>')), [0, 0]));
});

describe('what is read without a browser', () => {
  test('a timeout leaves a check unresolved; a step that may do nothing does not stop it', async () => {
    const record = new Recorder('c-1', ['s-link', 's-audit']);
    await record.probe(['s-link'], async () => {
      await Promise.reject(new Error('locator.click: Timeout 8000ms exceeded.')).catch(unlessTimeout);
      record.set('s-link', true, 'must not get here');
    });
    await record.probe(['s-audit'], async () => {
      await Promise.reject(new Error('Clicking the checkbox did not change its state')).catch(unlessTimeout);
      record.set('s-audit', true, 'carried on');
    });
    assert.deepEqual(record.all().map((check) => check.outcome), ['unresolved', 'pass']);
  });
  test('raw values: colours, pixels and arbitrary classes, each once', () => {
    const found = rawValuesIn(`
      // #ffffff in a comment is not counted, nor is 12px
      const a = <p className="p-[13px] text-red-500 hover:bg-[#fff] data-[state=open]:p-4 p-4" style={{ color: '#1d4ed8', width: '20px' }} />;
      :root { --brand: #0ea5e9; --gap: 8px }
      .x { color: rgb(1 2 3); background: var(--brand) }`);
    assert.deepEqual([found.colours, found.pixels, found.arbitraryTailwind, found.definedOnce], [2, 1, 2, 2]);
  });
  test('tokens, palette classes and the scale are not raw values', () => {
    const found = rawValuesIn('<p className="bg-surface-raised p-lg text-slate-700 dark:bg-slate-900 w-1/2">#12 of 40</p>');
    assert.deepEqual([found.colours, found.pixels, found.arbitraryTailwind], [0, 0, 0]);
  });
  test('turns, time and the model come from the transcript', () => {
    const file = join(open.dir, 't.jsonl');
    writeFileSync(file, ['{"type":"system","subtype":"init","model":"model-x","claude_code_version":"1.0"}', 'noise', '{"type":"result","num_turns":12,"duration_ms":61000,"total_cost_usd":0.5,"result":"Done. I guessed two things."}'].join('\n'));
    assert.deepEqual(readTranscript(file), { model: 'model-x', turns: 12, seconds: 61, costUsd: 0.5, claudeCode: '1.0', closingMessage: 'Done. I guessed two things.' });
    assert.equal(readTranscript(join(open.dir, 'none.jsonl')).turns, null);
  });
  test("the reviewer's sheet lists what is not settled, and nothing that passed", () => {
    const [a, b, c] = CHECKS;
    const sheet = reviewSheet({ trial: 'app-000000', brief: 'c-1', axe: {}, checks: [{ ...a!, outcome: 'pass', evidence: '' }, { ...b!, outcome: 'fail', evidence: 'x|y' }, { ...c!, outcome: 'unresolved', evidence: '' }] });
    assert.ok(!sheet.includes(`| ${a!.id} |`) && sheet.includes(`| ${b!.id} |`) && sheet.includes(`| ${c!.id} |`) && sheet.includes('x\\|y'));
    assert.ok(!/system|baseline|groundwork/i.test(sheet));
  });
});
