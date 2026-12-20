// validate-tokens: the gate in front of the build. Exits 1 on any error.
// Checks: structure, naming grammar, tier rules, alias resolution, mode completeness, contrast.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TOKENS_DIR, MODES, loadTokens, aliasOf, resolve, sortedNames } from '../lib/tokens.mjs';
import { parseHex, composite, contrast } from '../lib/color.mjs';

const dirArg = process.argv.find((a) => a.startsWith('--dir='));
const dir = dirArg ? dirArg.slice(6) : TOKENS_DIR;
const { tokens, problems } = loadTokens(dir);
const errors = [...problems];
const warnings = [];
const err = (rule, msg) => errors.push(`[${rule}] ${msg}`);

const TYPES = new Set(['color', 'dimension', 'number', 'fontFamily', 'string']);
const SEGMENT = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const LITERAL = {
  color: (v) => /^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(v),
  dimension: (v) => /^-?\d+(\.\d+)?px$/.test(v),
  number: (v) => typeof v === 'number',
  fontFamily: (v) => typeof v === 'string' && v.length > 0,
  string: (v) => typeof v === 'string',
};
const SEMANTIC_DOMAINS = new Set(['surface', 'text', 'border', 'interactive', 'status', 'trust', 'confidence', 'agency', 'integrity', 'glow', 'shadow', 'radius', 'blur']);

const referenced = new Set();

for (const name of sortedNames(tokens)) {
  const t = tokens.get(name);

  // 1. structure
  if (!t.type) err('type', `${name}: missing $type`);
  else if (!TYPES.has(t.type)) err('type', `${name}: unsupported $type "${t.type}"`);

  // 2. naming grammar: lowercase kebab segments, domain.role[.property]
  for (const s of t.segments) if (!SEGMENT.test(s)) err('naming', `${name}: segment "${s}" must be lowercase kebab-case`);
  if (t.segments.length < 2) err('naming', `${name}: needs at least domain.role`);
  if (t.tier === 'semantic' && !SEMANTIC_DOMAINS.has(t.segments[0]))
    err('naming', `${name}: "${t.segments[0]}" is not a known semantic domain (${[...SEMANTIC_DOMAINS].join(', ')})`);

  for (const [mode, raw] of Object.entries(t.modes)) {
    const target = aliasOf(raw);
    if (t.tier === 'primitive') {
      // 3a. primitives are literals
      if (target) err('tier', `${name}: primitives must hold a literal value, found alias ${raw}`);
      else if (t.type && LITERAL[t.type] && !LITERAL[t.type](raw)) err('value', `${name}: "${raw}" is not a valid ${t.type}`);
    } else {
      // 3b. semantic and density tokens alias a primitive, exactly one hop
      if (!target) {
        err('tier', `${name} (${mode}): ${t.tier} tokens must alias a primitive, found raw value ${JSON.stringify(raw)}`);
        continue;
      }
      referenced.add(target);
      const targetToken = tokens.get(target);
      if (!targetToken) err('alias', `${name} (${mode}): alias {${target}} does not exist`);
      else {
        if (targetToken.tier !== 'primitive') err('alias', `${name} (${mode}): must alias a primitive, but {${target}} is ${targetToken.tier}`);
        if (targetToken.type !== t.type) err('alias', `${name} (${mode}): is ${t.type} but {${target}} is ${targetToken.type}`);
      }
    }
  }

  // 4. mode completeness
  if (t.tier === 'semantic') {
    if (!('light' in t.modes)) err('modes', `${name}: has a dark value but no light (default) value`);
    if (t.type === 'color' && !('dark' in t.modes)) err('modes', `${name}: colour has no dark value in themes/dark.tokens.json`);
  }
  if (t.tier === 'density') for (const m of MODES.density) if (!(m in t.modes)) err('modes', `${name}: missing density mode "${m}"`);
}

for (const name of sortedNames(tokens)) {
  const t = tokens.get(name);
  if (t.tier === 'primitive' && !referenced.has(name)) warnings.push(`${name}: primitive is not referenced by any semantic or density token`);
}

// 5. contrast
const rows = [];
if (errors.length === 0) {
  const { pairs } = JSON.parse(readFileSync(join(dir, 'contrast-pairs.json'), 'utf8'));
  const colour = (name, mode) => {
    const t = tokens.get(name);
    if (!t) throw new Error(`contrast-pairs.json references unknown token "${name}"`);
    if (t.type !== 'color') throw new Error(`contrast-pairs.json: "${name}" is not a colour`);
    return parseHex(resolve(tokens, name, mode).value);
  };
  for (const pair of pairs) {
    for (const mode of MODES.semantic) {
      for (const fgName of pair.fg) {
        for (const bgName of pair.bg) {
          try {
            const bg = colour(bgName, mode);
            const backdrops = bg.a < 1 ? pair.over ?? [] : [null];
            if (bg.a < 1 && backdrops.length === 0) throw new Error(`"${bgName}" is translucent; pair "${pair.id}" must list "over" surfaces`);
            for (const overName of backdrops) {
              const flatBg = overName ? composite(bg, colour(overName, mode)) : bg;
              const fg = composite(colour(fgName, mode), flatBg);
              const ratio = contrast(fg, flatBg);
              const label = `${fgName} on ${bgName}${overName ? ` over ${overName}` : ''} [${mode}]`;
              rows.push({ label, ratio, min: pair.min });
              if (ratio < pair.min) err('contrast', `${label}: ${ratio.toFixed(2)} is below ${pair.min}`);
            }
          } catch (e) {
            err('contrast', e.message);
          }
        }
      }
    }
  }
}

const counts = { primitive: 0, semantic: 0, density: 0 };
for (const t of tokens.values()) counts[t.tier]++;
console.log(`tokens: ${tokens.size} (${counts.primitive} primitive, ${counts.semantic} semantic, ${counts.density} density)`);
if (rows.length) {
  const worst = rows.reduce((a, b) => (a.ratio - a.min < b.ratio - b.min ? a : b));
  console.log(`contrast: ${rows.length} pairings checked; tightest is ${worst.label} at ${worst.ratio.toFixed(2)} (needs ${worst.min})`);
}
if (process.argv.includes('--verbose')) for (const w of warnings) console.log(`warning: ${w}`);
else if (warnings.length) console.log(`warnings: ${warnings.length} (run with --verbose to list)`);

if (errors.length) {
  console.error(`\nFAILED with ${errors.length} error(s):`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
console.log('validate-tokens: OK');
