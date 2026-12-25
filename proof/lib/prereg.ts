// The arm instructions and the briefs, read from docs/proof/c-preregistration.md. There is no second copy of them:
// a prompt is built from the preregistered text, so the two cannot drift apart.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO = join(dirname(fileURLToPath(import.meta.url)), '../..');
export const PREREGISTRATION = join(REPO, 'docs/proof/c-preregistration.md');

export const BRIEFS = ['c-1', 'c-2'] as const;
export const ARMS = ['system', 'baseline'] as const;
export type BriefId = (typeof BRIEFS)[number];
export type Arm = (typeof ARMS)[number];

/** The first fenced text block after a line that starts with `marker`. */
export function blockAfter(md: string, marker: string): string {
  const at = md.indexOf(`\n${marker}`);
  if (at < 0) throw new Error(`c-preregistration.md: "${marker}" was not found`);
  const block = /```text\n([\s\S]*?)\n```/.exec(md.slice(at));
  if (!block?.[1]) throw new Error(`c-preregistration.md: no text block after "${marker}"`);
  return block[1];
}

/** The whole message an agent is sent: the instruction for both arms, the system arm's extra line, then the brief. */
export function promptFor(brief: BriefId, arm: Arm, md = readFileSync(PREREGISTRATION, 'utf8')): string {
  const parts = [blockAfter(md, 'Both arms:')];
  if (arm === 'system') parts.push(blockAfter(md, 'System only, added:'));
  parts.push(blockAfter(md, `### Brief ${brief.toUpperCase()},`));
  return parts.join('\n\n') + '\n';
}
