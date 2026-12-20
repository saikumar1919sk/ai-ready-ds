// figma-diff: compares figma/variables.snapshot.json with tokens/. Exits 1 on any drift.
// The snapshot is an export of the Figma file's local variables. Refresh it (through the Figma MCP
// export or Tokens Studio) whenever variables change in Figma, then run this.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, loadTokens, cssVar } from '../lib/tokens.mjs';
import { dtcgType, dtcgValue, tokenName, MODE_MAP } from '../lib/figma.mjs';

const snapshotArg = process.argv.find((a) => a.startsWith('--snapshot='));
const snapshot = JSON.parse(readFileSync(snapshotArg ? snapshotArg.slice(11) : join(ROOT, 'figma/variables.snapshot.json'), 'utf8'));
const { tokens } = loadTokens();
const drift = [];
const seen = new Set();

for (const v of snapshot.variables) {
  const name = tokenName(v.name);
  seen.add(name);
  const token = tokens.get(name);
  if (!token) {
    drift.push(`only in Figma: ${v.collection} / ${v.name}`);
    continue;
  }
  if (token.type !== dtcgType(v)) drift.push(`${name}: type is ${token.type} in code, ${dtcgType(v)} in Figma`);
  const modeMap = MODE_MAP[v.collection];
  if (!modeMap) {
    drift.push(`${name}: unknown Figma collection "${v.collection}"`);
    continue;
  }
  for (const [figmaMode, mode] of Object.entries(modeMap)) {
    const expected = dtcgValue(v, v.values[figmaMode]);
    // A token that does not vary by mode is stored once in code.
    const actual = mode in token.modes ? token.modes[mode] : Object.values(token.modes)[0];
    if (actual !== expected) drift.push(`${name} [${mode}]: code has ${actual}, Figma has ${expected}`);
  }
  if (v.web !== `var(${cssVar(name)})`) drift.push(`${name}: Figma code syntax is "${v.web}", expected "var(${cssVar(name)})"`);
  if ((v.description || '') !== token.description) drift.push(`${name}: description differs between Figma and code`);
}
for (const name of tokens.keys()) if (!seen.has(name)) drift.push(`only in code: ${name}`);

if (drift.length) {
  console.error(`figma-diff: ${drift.length} difference(s) between Figma and tokens/`);
  for (const d of drift) console.error(`  ${d}`);
  process.exit(1);
}
console.log(`figma-diff: OK, ${snapshot.variables.length} Figma variables match tokens/ (values, modes, types, code syntax, descriptions)`);
