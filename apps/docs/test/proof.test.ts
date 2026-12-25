// The readers behind /proof. Each one throws when a document loses the heading or table it reads, which fails the
// build; these tests also check that what they read agrees with the repository.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { repoRoot } from '../src/lib/agent-files';
import { contractsOf, hrefOf } from '../src/lib/contracts';
import { githubUrl } from '../src/lib/github';
import { SOURCES, a2, a3, adrs, gateFacts, knownLimits, lintRules, voiceover } from '../src/lib/proof';
import { homepage } from '../src/lib/site';

const root = repoRoot(import.meta.dirname);

describe('/proof readers', () => {
  test('the gate figures are read, and the tests are counted by vitest', () => {
    const gate = gateFacts();
    assert.ok(gate.tokens.total > gate.tokens.usable && gate.tokens.usable > 0);
    assert.ok(gate.contrast.pairings > 0 && gate.contrast.measured >= gate.contrast.pairings);
    assert.ok(gate.contrast.tightest.ratio >= gate.contrast.tightest.min, 'the tightest pairing fails');
    assert.ok(gate.tests.component > 0 && gate.tests.screen > 0);
    assert.ok(gate.contracts.components.length > 0 && gate.contracts.patterns.length > 0);
    assert.ok(gate.workflows.some((workflow) => workflow.badge.startsWith(`${githubUrl}/actions/workflows/`)));
  });

  test('every lint rule listed at the top of lint-ui is one the script reports', () => {
    const source = readFileSync(join(root, SOURCES.lint), 'utf8');
    for (const rule of lintRules()) assert.match(source, new RegExp(`report\\(file, '${rule.id}'`), `${rule.id} is listed but never reported`);
  });

  test('A3: two agent runs and one round of fixes, with counts', () => {
    const result = a3();
    assert.deepEqual(result.rounds.map((round) => round.agentRun), [true, true, false]);
    for (const round of result.rounds.filter((r) => r.agentRun)) {
      assert.match(round.firstAttempt, /^(Yes|No)$/);
      assert.match(round.problemsFound, /^\d+/);
      assert.match(round.guesses, /^\d+$/);
    }
    assert.equal(Number(result.rounds[0]?.problemsFound), result.problems.round1.length);
    assert.ok(result.guesses.round1.length > 0 && result.guesses.round2.every((group) => group.items.length > 0));
    assert.ok(result.fixesInRound3.closed.every((id) => result.problems.round2.some((problem) => problem.id === id)));
  });

  test('A2: one documentation link per component set, each to the docs page of a contract', () => {
    const result = a2();
    assert.equal(result.links.length, result.sets);
    const pages = new Set([...contractsOf('component'), ...contractsOf('pattern')].map((contract) => `${homepage}${hrefOf(contract)}`));
    for (const link of result.links) assert.ok(pages.has(link.href), `${link.name}: ${link.href} is not the docs page of a contract on ${homepage}`);
    assert.equal(new Set(result.links.map((link) => link.href)).size, result.sets, 'two component sets link to the same page');
  });

  test('VoiceOver says "Written, not yet run" for as long as the script says it has not been run', () => {
    const result = voiceover();
    assert.equal(result.label === 'Written, not yet run', /not yet run/i.test(result.status));
  });

  test('ADRs and known limits are read', () => {
    assert.ok(adrs().length > 0 && adrs().every((adr) => adr.title && adr.status));
    assert.ok(knownLimits().length > 0);
  });
});
