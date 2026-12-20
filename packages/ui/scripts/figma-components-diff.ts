// figma-components-diff: compares figma/components.snapshot.json with the contracts. Exits 1 on any difference.
// For every contract there must be a Figma component set with the same title and description, one variant
// property per enum prop (same name, same options) and a `state` property listing exactly the required states.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { contracts } from '../src/contracts';

type FigmaSet = { name: string; description: string; variants: number; properties: Record<string, string[]> };

const here = dirname(fileURLToPath(import.meta.url));
const arg = process.argv.find((a) => a.startsWith('--snapshot='));
const snapshot = JSON.parse(readFileSync(arg ? arg.slice(11) : join(here, '../../../figma/components.snapshot.json'), 'utf8')) as { componentSets: FigmaSet[] };
const sets = new Map(snapshot.componentSets.map((s) => [s.name, s]));
const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|');
const drift: string[] = [];

for (const c of contracts) {
  const set = sets.get(c.title);
  if (!set) {
    drift.push(`${c.name}: no Figma component set named "${c.title}"`);
    continue;
  }
  sets.delete(c.title);
  if (set.description !== c.description) drift.push(`${c.name}: description differs between Figma and the contract`);

  const schema = z.toJSONSchema(c.props, { io: 'input' }) as { properties?: Record<string, { enum?: string[] }> };
  const enumProps = Object.entries(schema.properties ?? {}).filter(([, p]) => Array.isArray(p.enum)) as [string, { enum: string[] }][];
  for (const [prop, { enum: options }] of enumProps) {
    const figma = set.properties[prop];
    if (!figma) drift.push(`${c.name}: prop "${prop}" has no Figma variant property`);
    else if (!same(figma, options)) drift.push(`${c.name}.${prop}: code allows [${options.join(', ')}], Figma has [${figma.join(', ')}]`);
  }
  const state = set.properties.state;
  if (!state) drift.push(`${c.name}: Figma set has no "state" property`);
  else if (!same(state, c.requiredStates)) drift.push(`${c.name}: required states are [${c.requiredStates.join(', ')}], Figma shows [${state.join(', ')}]`);

  const known = new Set([...enumProps.map(([p]) => p), 'state']);
  for (const prop of Object.keys(set.properties)) if (!known.has(prop)) drift.push(`${c.name}: Figma variant property "${prop}" is not a prop in code`);
}
for (const name of sets.keys()) drift.push(`"${name}": Figma component set has no contract in code`);

if (drift.length) {
  console.error(`figma-components-diff: ${drift.length} difference(s)`);
  for (const d of drift) console.error(`  ${d}`);
  process.exit(1);
}
console.log(`figma-components-diff: OK, ${contracts.length} contracts match their Figma component sets (names, descriptions, variant props, states)`);
