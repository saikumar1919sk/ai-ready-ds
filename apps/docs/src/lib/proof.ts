// Every fact on /proof, read from the repository when the site is built. Nothing on that page is typed by hand:
//   - token and contrast figures: registry/tokens.json and tokens/contrast-pairs.json (through lib/tokens.ts);
//   - test counts: `vitest list` in packages/ui and apps/demo, which collects the tests without running them;
//   - contracts: packages/ui/src/contracts.ts;
//   - lint rules: the header of packages/ui/scripts/lint-ui.mjs, where each rule the lint enforces is listed;
//   - CI: .github/workflows/*.yml and "repository" in the root package.json;
//   - A3, A2, VoiceOver, ADRs and known limits: the Markdown files in docs/ and README.md, read by heading and table.
// A reader throws when what it expects is missing, so a document that changes shape fails the build loudly.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { contracts } from '@ai-ready-ds/ui/contracts';
import { repoRoot } from './agent-files';
import { githubFile, githubUrl } from './github';
import { bullets, firstSentence, firstTable, lead, numbered, plain, section, type Table } from './markdown';
import { homepage } from './site';
import { contrastReport } from './tokens';

const root = repoRoot();
const read = (path: string) => readFileSync(/* turbopackIgnore: true */ join(root, path), 'utf8');
const need = <T>(value: T | undefined | null, what: string): T => {
  if (value === undefined || value === null || value === '') throw new Error(`proof: ${what} was not found`);
  return value;
};
const rowOf = (table: Table, column: string, startsWith: string, where: string) =>
  need(
    table.rows.find((row) => plain(row[column] ?? '').startsWith(startsWith)),
    `${where}: the row "${startsWith}"`,
  );

export const SOURCES = {
  a3Round1: 'docs/proof/a3-fresh-agent.md',
  a3Round2: 'docs/proof/a3-round-2.md',
  a2: 'docs/proof/a2-code-connect.md',
  voiceover: 'docs/a11y/voiceover-quarantine.md',
  lint: 'packages/ui/scripts/lint-ui.mjs',
  snapshot: 'figma/components.snapshot.json',
  readme: 'README.md',
} as const;

/* The gate */

/** How many tests vitest collects in a package. `vitest list` imports the test files but runs no test. */
export function countTests(packageDir: string): number {
  const cwd = join(/* turbopackIgnore: true */ root, packageDir);
  const vitest = join(dirname(createRequire(join(cwd, 'package.json')).resolve('vitest/package.json')), 'vitest.mjs');
  const run = spawnSync(process.execPath, [vitest, 'list', '--json'], { cwd, encoding: 'utf8', env: { ...process.env, NODE_ENV: 'test' } });
  const json = run.stdout.slice(run.stdout.indexOf('['));
  if (run.status !== 0 || !json) throw new Error(`proof: vitest list failed in ${packageDir}\n${run.stderr}`);
  return (JSON.parse(json) as unknown[]).length;
}

export type LintRule = { id: string; text: string };

/** The rules lint-ui enforces, from the list at the top of the script: "//   T1  no raw values: …". */
export function lintRules(): LintRule[] {
  const rules: LintRule[] = [];
  for (const line of read(SOURCES.lint).split('\n')) {
    if (!line.startsWith('//')) break;
    const rule = /^\/\/\s{1,4}([A-Z]\d+)\s{2,}(.+)$/.exec(line);
    const more = /^\/\/\s{5,}(\S.*)$/.exec(line);
    if (rule?.[1] && rule[2]) rules.push({ id: rule[1], text: rule[2].trim() });
    else if (more?.[1] && rules.length && !/^\/\/\s*$/.test(line)) rules[rules.length - 1]!.text += ` ${more[1].trim()}`;
  }
  return need(rules.length ? rules : null, `${SOURCES.lint}: the rule list`);
}

export type Workflow = { file: string; name: string; badge: string; href: string };

export function workflows(): Workflow[] {
  const dir = join(/* turbopackIgnore: true */ root, '.github', 'workflows');
  const files = existsSync(/* turbopackIgnore: true */ dir) ? readdirSync(/* turbopackIgnore: true */ dir).filter((file) => /\.ya?ml$/.test(file)).sort() : [];
  return need(files.length ? files : null, '.github/workflows/*.yml').map((file) => {
    const name = /^name:\s*(.+)$/m.exec(read(`.github/workflows/${file}`))?.[1]?.trim() ?? file;
    const href = `${githubUrl}/actions/workflows/${file}`;
    return { file, name, href, badge: `${href}/badge.svg?branch=main` };
  });
}

export function gateFacts() {
  const tokens = JSON.parse(read('registry/tokens.json')) as { tokens: { usable: boolean }[] };
  const { rows, measured, failed, tightest } = contrastReport;
  const of = (kind: 'component' | 'pattern') => contracts.filter((contract) => contract.kind === kind).map((contract) => contract.title);
  return {
    tokens: { total: tokens.tokens.length, usable: tokens.tokens.filter((token) => token.usable).length },
    contrast: { pairings: rows.length, measured, failed, tightest },
    tests: { component: countTests('packages/ui'), screen: countTests('apps/demo') },
    contracts: { components: of('component'), patterns: of('pattern'), states: contracts.reduce((sum, contract) => sum + contract.requiredStates.length, 0) },
    lintRules: lintRules(),
    workflows: workflows(),
  };
}

/* A3: the fresh-agent test */

export type A3Round = {
  round: string;
  agentRun: boolean;
  firstAttempt: string;
  problemsFound: string;
  problemsFixed: string;
  guesses: string;
};
export type GuessGroup = { label: string; items: string[] };

export function a3() {
  const md1 = read(SOURCES.a3Round1);
  const md2 = read(SOURCES.a3Round2);
  const compare = firstTable(section(md2, 'Round 1 against round 2', SOURCES.a3Round2), `${SOURCES.a3Round2}: Round 1 against round 2`);
  const cell = (measure: string, round: 'Round 1' | 'Round 2') => rowOf(compare, 'Measure', measure, SOURCES.a3Round2)[round] ?? '';

  const found1 = firstTable(section(md1, 'What the gate did not catch', SOURCES.a3Round1), SOURCES.a3Round1).rows;
  const found2 = firstTable(section(md2, 'New problems', SOURCES.a3Round2), SOURCES.a3Round2).rows;
  const round1Problems = compare.rows.filter((row) => /^Problem \d/.test(plain(row.Measure ?? '')));
  const fixedInRun2 = round1Problems.filter((row) => lead(row['Round 2'] ?? '').startsWith('Fixed'));

  const applied3 = section(md2, 'Applied in round 3', SOURCES.a3Round2);
  const suggestions3 = new Set(firstTable(applied3, `${SOURCES.a3Round2}: Applied in round 3`).rows.map((row) => row['#']));
  const closed3 = [...new Set([...applied3.matchAll(/\bN(\d)\b/g)].map((match) => `N${match[1]}`))].sort();
  const applied = (heading: string) => new Set(firstTable(section(md1, heading, SOURCES.a3Round1), `${SOURCES.a3Round1}: ${heading}`).rows.map((row) => row['#'])).size;
  const guessCount = (round: 'Round 1' | 'Round 2') => need(/^\d+/.exec(plain(cell('Guesses', round)))?.[0], `${SOURCES.a3Round2}: the guess count for ${round}`);

  const rounds: A3Round[] = [
    { round: 'Round 1', agentRun: true, firstAttempt: lead(cell('First-attempt pass', 'Round 1')), problemsFound: String(found1.length), problemsFixed: 'None yet', guesses: guessCount('Round 1') },
    {
      round: 'Round 2',
      agentRun: true,
      firstAttempt: lead(cell('First-attempt pass', 'Round 2')),
      problemsFound: `${found2.length} new`,
      problemsFixed: `${fixedInRun2.length} of ${round1Problems.length} from round 1`,
      guesses: guessCount('Round 2'),
    },
    { round: 'Round 3', agentRun: false, firstAttempt: 'No agent run', problemsFound: 'No agent run', problemsFixed: `${closed3.length} of ${found2.length} from round 2`, guesses: 'No agent run' },
  ];

  // Round 1's guesses are bullets that start with a bold topic; round 2's are numbered, under "About …:" lines.
  const guesses1: GuessGroup[] = bullets(section(md1, 'What the subagent said it had to guess', SOURCES.a3Round1)).map((item) => {
    const match = /^\*\*(.+?):?\*\*:?\s*(.*)$/.exec(item);
    return { label: need(match?.[1], `${SOURCES.a3Round1}: a guess topic`), items: [plain(match?.[2] ?? '')] };
  });
  const guesses2: GuessGroup[] = [];
  for (const line of section(md2, 'What the subagent said it had to guess', SOURCES.a3Round2).split('\n')) {
    const group = /^About (.+):$/.exec(line.trim());
    if (group?.[1]) guesses2.push({ label: group[1].charAt(0).toUpperCase() + group[1].slice(1), items: [] });
    else if (/^\d+\. /.test(line) && guesses2.length) guesses2[guesses2.length - 1]!.items.push(plain(line.replace(/^\d+\. /, '')));
  }
  const changes = section(md2, 'What changed between the two lists', SOURCES.a3Round2)
    .split(/\n\s*\n/)
    .map((paragraph) => /^(.+?):\s+(.+)$/s.exec(paragraph.trim()))
    .flatMap((match) => (match?.[1] && match[2] ? [{ label: plain(match[1]), text: plain(match[2].replace(/\s+/g, ' ')) }] : []));

  return {
    date: need(/^Date: (\d{4}-\d{2}-\d{2})/m.exec(md1)?.[1], `${SOURCES.a3Round1}: the date`),
    rounds,
    fixesBeforeRun2: { round1: applied('Applied in round 1'), round2: applied('Applied in round 2') },
    fixesInRound3: { suggestions: suggestions3.size, of: numbered(section(md2, 'Remaining suggestions', SOURCES.a3Round2)).length, closed: closed3 },
    guessCountNote: { round1: plain(cell('Guesses', 'Round 1')), round2: plain(cell('Guesses', 'Round 2')) },
    stillOpenAfterRound3: need(
      bullets(applied3).find((item) => item.startsWith('Not changed:')),
      `${SOURCES.a3Round2}: the "Not changed:" line of round 3`,
    ),
    problems: { round1: found1.map((row) => ({ id: row['#'] ?? '', text: plain(row.Problem ?? '') })), round2: found2.map((row) => ({ id: row['#'] ?? '', text: plain(row.Problem ?? '') })) },
    guesses: { round1: guesses1, round2: guesses2, changes: need(changes.length ? changes : null, `${SOURCES.a3Round2}: What changed between the two lists`) },
  };
}

/* A2: Code Connect */

/** The documentation links on the Figma component sets. `page` is the path on the published site, or the whole link if it is elsewhere. */
export function a2() {
  const md = read(SOURCES.a2);
  const intro = need(md.split(/\n\s*\n/).find((paragraph, i) => i > 0 && !paragraph.startsWith('#') && !paragraph.startsWith('Date:')), `${SOURCES.a2}: the summary`);
  const snapshot = JSON.parse(read(SOURCES.snapshot)) as { componentSets: { name: string; nodeId: string; documentationLinks?: string[] }[] };
  const links = snapshot.componentSets.flatMap((set) => (set.documentationLinks ?? []).map((href) => ({ name: set.name, nodeId: set.nodeId, href, page: href.startsWith(`${homepage}/`) ? href.slice(homepage.length) : href })));
  return {
    result: firstSentence(intro),
    summary: plain(intro),
    attempt: firstTable(section(md, 'The attempt', SOURCES.a2), `${SOURCES.a2}: The attempt`).rows.map((row) => ({ step: plain(row.Step ?? ''), result: plain(row.Result ?? '') })),
    standsIn: bullets(section(md, 'What stands in for it', SOURCES.a2)).map((item) => {
      const match = /^\*\*(.+?)\*\*\s*(.*)$/.exec(item);
      return { name: plain(match?.[1] ?? item).replace(/\.$/, ''), text: plain(match?.[2] ?? '') };
    }),
    links: need(links.length ? links : null, `${SOURCES.snapshot}: documentationLinks`),
    sets: snapshot.componentSets.length,
  };
}

/* VoiceOver, ADRs and limits */

export function voiceover() {
  const md = read(SOURCES.voiceover);
  const status = need(/\*\*Status:\s*(.+?)\*\*/.exec(md)?.[1]?.trim().replace(/\.$/, ''), `${SOURCES.voiceover}: the "**Status: …**" line`);
  const notRun = /not yet run/i.test(status);
  return { title: need(/^# (.+)$/m.exec(md)?.[1], `${SOURCES.voiceover}: the title`), status, label: notRun ? 'Written, not yet run' : status, notRun, href: githubFile(SOURCES.voiceover) };
}

export function adrs() {
  const dir = join(/* turbopackIgnore: true */ root, 'docs', 'adr');
  return readdirSync(/* turbopackIgnore: true */ dir)
    .filter((file) => file.endsWith('.md'))
    .sort()
    .map((file) => {
      const md = read(`docs/adr/${file}`);
      return {
        file,
        title: need(/^# (.+)$/m.exec(md)?.[1], `docs/adr/${file}: the title`),
        status: plain(need(/^- \*\*Status:\*\*\s*(.+)$/m.exec(md)?.[1], `docs/adr/${file}: the status`)),
        href: githubFile(`docs/adr/${file}`),
      };
    });
}

export const knownLimits = () => need(bullets(section(read(SOURCES.readme), 'Known limits', SOURCES.readme)).map(plain), `${SOURCES.readme}: Known limits`);

export const sourceHref = (path: string) => githubFile(path);
