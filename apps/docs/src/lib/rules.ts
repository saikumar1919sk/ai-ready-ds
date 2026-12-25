// The lint rules, read at build time from the rule files agents read (.claude/rules/*.md).
// Every page is prerendered, so the files are read during the build and are not needed by the deployed server.
// A rule is a bullet that starts with its id in bold: "- **A1** …". The text is shown as written.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { contracts } from '@ai-ready-ds/ui/contracts';
import { importName, type Contract } from './contracts';

export type Rule = { id: string; text: string; file: string };

function rulesDir() {
  for (let dir = process.cwd(); ; dir = dirname(dir)) {
    const candidate = join(/* turbopackIgnore: true */ dir, '.claude', 'rules');
    if (existsSync(/* turbopackIgnore: true */ candidate)) return candidate;
    if (dirname(dir) === dir) throw new Error('rules: .claude/rules was not found above ' + process.cwd());
  }
}

function readRules(): Rule[] {
  const dir = rulesDir();
  const seen = new Map<string, Rule>();
  // The AI pattern rules come first, so a rule that two files state is quoted from there.
  const files = readdirSync(/* turbopackIgnore: true */ dir).filter((file) => file.endsWith('.md')).sort((a, b) => Number(b.startsWith('ai-')) - Number(a.startsWith('ai-')) || a.localeCompare(b));
  for (const file of files) {
    for (const line of readFileSync(join(/* turbopackIgnore: true */ dir, file), 'utf8').split('\n')) {
      const match = /^- \*\*([A-Z]\d+)\*\*\s+(.+)$/.exec(line);
      if (match?.[1] && match[2] && !seen.has(match[1])) seen.set(match[1], { id: match[1], text: match[2].replace(/^\(lint\)\s*/, ''), file: `.claude/rules/${file}` });
    }
  }
  return [...seen.values()];
}

const rules = readRules();

/** One rule by its ID ("T2"), as the rule files state it. */
export const ruleById = (id: string) => rules.find((rule) => rule.id === id);
const mentions = (rule: Rule, contract: Contract) => new RegExp(`\\b${importName(contract)}\\b`).test(rule.text);

// Two rules depend on the surface the contract declares, which their text states in words.
const WHEN: Record<string, (contract: Contract) => boolean> = {
  G1: (contract) => contract.surface === 'solid',
  G2: (contract) => contract.surface === 'glass' || contract.tokens.includes('surface.glass'),
};

/**
 * The rules that apply to one contract. A rule that names a component applies to the components it names.
 * A rule that names none applies to every one, unless it depends on the surface.
 */
export function rulesFor(contract: Contract): { own: Rule[]; shared: Rule[] } {
  const own: Rule[] = [];
  const shared: Rule[] = [];
  for (const rule of rules) {
    const named = contracts.filter((candidate) => mentions(rule, candidate));
    const condition = WHEN[rule.id];
    if (named.length > 0) {
      if (named.includes(contract)) own.push(rule);
    } else if (condition) {
      if (condition(contract)) own.push(rule);
    } else {
      shared.push(rule);
    }
  }
  return { own, shared };
}
