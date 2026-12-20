// One-off (re-runnable) seed: figma/variables.snapshot.json -> tokens/**/*.tokens.json
// After seeding, tokens/ is the source of truth and is edited by hand in pull requests.
// figma-diff.mjs then guards against the two drifting apart.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { ROOT, TOKENS_DIR } from '../lib/tokens.mjs';
import { dtcgType, dtcgValue, tokenName } from '../lib/figma.mjs';

const snapshot = JSON.parse(readFileSync(join(ROOT, 'figma/variables.snapshot.json'), 'utf8'));
const files = {};

const put = (file, variable, value, withMeta) => {
  const tree = (files[file] ??= {});
  const segments = tokenName(variable.name).split('.');
  let node = tree;
  for (const s of segments.slice(0, -1)) node = node[s] ??= {};
  const token = { $type: dtcgType(variable), $value: dtcgValue(variable, value) };
  if (withMeta && variable.description) token.$description = variable.description;
  if (withMeta && variable.scopes.length) token.$extensions = { 'com.figma': { scopes: variable.scopes } };
  node[segments.at(-1)] = token;
};

const primitiveFile = (v) => {
  if (v.type === 'COLOR') return 'primitives/color.tokens.json';
  if (v.type === 'STRING') return 'primitives/typography.tokens.json';
  return 'primitives/dimension.tokens.json';
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

for (const v of snapshot.variables) {
  if (v.collection === 'Primitives') {
    put(primitiveFile(v), v, v.values.Value, true);
  } else if (v.collection === 'Semantic') {
    put(v.type === 'COLOR' ? 'semantic/color.tokens.json' : 'semantic/shape.tokens.json', v, v.values.Light, true);
    // Every colour gets an explicit dark value. Non-colour roles only when they really differ.
    if (v.type === 'COLOR' || !same(v.values.Light, v.values.Dark)) put('themes/dark.tokens.json', v, v.values.Dark, false);
  } else if (v.collection === 'Density') {
    put('density/comfortable.tokens.json', v, v.values.Comfortable, true);
    put('density/compact.tokens.json', v, v.values.Compact, false);
  } else {
    throw new Error(`Unknown Figma collection "${v.collection}"`);
  }
}

for (const [file, tree] of Object.entries(files)) {
  const path = join(TOKENS_DIR, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(tree, null, 2) + '\n');
  console.log(`wrote tokens/${file}`);
}
