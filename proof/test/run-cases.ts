// Runs the fixture pages of some checks. The checks are split over several test files, which node runs at the same time.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import type { Browser } from 'playwright-core';
import { CHECKS, type Check } from '../lib/checks';
import { launch, scorePage, serve } from '../score';
import { CASES } from './fixtures';

/** The checks no page can fail, and why. */
export const NEVER_FAILS: Record<string, string> = {
  'c1-already-applied': 'the notice may depend on a state the scorer cannot reach, so not seeing it is unresolved',
  'c2-email': 'every other step starts from this field, so a form without it is unresolved',
};

/** A browser and a folder of pages for one test file. */
export function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'scorer-'));
  const open = {} as { browser: Browser; put: (html: string) => string; dir: string };
  let server: Awaited<ReturnType<typeof serve>>;
  let n = 0;
  before(async () => {
    server = await serve(dir);
    open.dir = dir;
    open.browser = await launch();
    open.put = (html) => {
      const name = `${n++}.html`;
      writeFileSync(join(dir, name), html);
      return server.url + name;
    };
  });
  after(async () => {
    await open.browser.close();
    server.close();
    rmSync(dir, { recursive: true, force: true });
  });
  return open;
}

export function runCases(name: string, belongs: (check: Check) => boolean) {
  const open = setup();
  describe(name, { concurrency: 3 }, () => {
    for (const check of CHECKS.filter(belongs)) {
      const cases = CASES[check.id]!;
      const pages = [{ name: 'should pass', html: cases.pass, outcome: 'pass' }, ...(cases.fail ? [{ name: 'should fail', html: cases.fail, outcome: 'fail' }] : []), ...(cases.also ?? [])];
      for (const { name, html, outcome } of pages) {
        test(`${check.id}: ${name} (${outcome})`, async () => {
          const score = await scorePage(open.browser, open.put(html), check.briefs[0]!, { only: [check.id] });
          assert.equal(score.checks.length, 1);
          assert.equal(score.checks[0]!.outcome, outcome, score.checks[0]!.evidence);
        });
      }
    }
  });
}
