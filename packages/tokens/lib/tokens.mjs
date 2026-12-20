// Shared token loader. Every script (validate, build, figma-diff) reads tokens through this
// file so they all agree on what a token is.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
export const TOKENS_DIR = join(ROOT, 'tokens');
export const PREFIX = 'ds';

/** Which tier and mode a token file contributes to, decided by its folder. */
export function layerOf(rel) {
  if (rel.startsWith('primitives/')) return { tier: 'primitive', mode: 'value' };
  if (rel.startsWith('semantic/')) return { tier: 'semantic', mode: 'light' };
  if (rel.startsWith('themes/dark')) return { tier: 'semantic', mode: 'dark' };
  if (rel.startsWith('density/comfortable')) return { tier: 'density', mode: 'comfortable' };
  if (rel.startsWith('density/compact')) return { tier: 'density', mode: 'compact' };
  return null;
}

export const DEFAULT_MODE = { primitive: 'value', semantic: 'light', density: 'comfortable' };
export const MODES = { semantic: ['light', 'dark'], density: ['comfortable', 'compact'] };

const walk = (dir) =>
  readdirSync(dir)
    .sort()
    .flatMap((f) => {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) return walk(p);
      return p.endsWith('.tokens.json') ? [p] : [];
    });

function flatten(obj, path, out, inheritedType) {
  const type = obj.$type ?? inheritedType;
  if ('$value' in obj) {
    out.push({
      name: path.join('.'),
      segments: path,
      type,
      value: obj.$value,
      description: obj.$description ?? '',
      extensions: obj.$extensions ?? {},
    });
    return;
  }
  for (const [key, child] of Object.entries(obj)) {
    if (key.startsWith('$')) continue;
    if (child && typeof child === 'object') flatten(child, [...path, key], out, type);
  }
}

/** Load every *.tokens.json file into one map: name -> { tier, type, modes: { mode: rawValue } }. */
export function loadTokens(dir = TOKENS_DIR) {
  const tokens = new Map();
  const problems = [];
  for (const file of walk(dir)) {
    const rel = relative(dir, file).split('\\').join('/');
    const layer = layerOf(rel);
    if (!layer) {
      problems.push(`${rel}: file is not inside a known layer folder`);
      continue;
    }
    let json;
    try {
      json = JSON.parse(readFileSync(file, 'utf8'));
    } catch (e) {
      problems.push(`${rel}: invalid JSON (${e.message})`);
      continue;
    }
    const flat = [];
    flatten(json, [], flat);
    for (const t of flat) {
      let entry = tokens.get(t.name);
      if (!entry) {
        entry = { name: t.name, segments: t.segments, tier: layer.tier, type: t.type, description: '', extensions: {}, modes: {}, files: {} };
        tokens.set(t.name, entry);
      }
      if (entry.tier !== layer.tier) problems.push(`${t.name}: defined in two tiers (${entry.tier} and ${layer.tier})`);
      if (layer.mode in entry.modes) problems.push(`${t.name}: defined twice for mode "${layer.mode}"`);
      if (t.type && entry.type && t.type !== entry.type) problems.push(`${t.name}: $type differs between modes`);
      entry.modes[layer.mode] = t.value;
      entry.files[layer.mode] = rel;
      if (!entry.type) entry.type = t.type;
      if (t.description) entry.description = t.description;
      if (Object.keys(t.extensions).length) entry.extensions = t.extensions;
    }
  }
  return { tokens, problems };
}

/** "{color.zinc.100}" -> "color.zinc.100", anything else -> null. */
export const aliasOf = (value) => {
  const m = typeof value === 'string' && value.match(/^\{([^}]+)\}$/);
  return m ? m[1] : null;
};

/** The raw value a token has in a mode. Tokens that do not vary by mode fall back to their default mode. */
export const rawValue = (token, mode) => (mode in token.modes ? token.modes[mode] : token.modes[DEFAULT_MODE[token.tier]]);

/** Follow aliases to a literal value. Returns { value, chain } or throws on a missing target or a cycle. */
export function resolve(tokens, name, mode, chain = []) {
  if (chain.includes(name)) throw new Error(`alias cycle: ${[...chain, name].join(' -> ')}`);
  const token = tokens.get(name);
  if (!token) throw new Error(`unknown token "${name}"${chain.length ? ` (referenced by ${chain.at(-1)})` : ''}`);
  const raw = rawValue(token, mode);
  const target = aliasOf(raw);
  if (!target) return { value: raw, chain: [...chain, name] };
  return resolve(tokens, target, DEFAULT_MODE[tokens.get(target)?.tier] ?? 'value', [...chain, name]);
}

export const cssVar = (name) => `--${PREFIX}-${name.replace(/\./g, '-')}`;
export const sortedNames = (tokens) => [...tokens.keys()].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
