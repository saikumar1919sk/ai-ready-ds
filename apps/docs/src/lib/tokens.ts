// Token facts for the explorer. Everything here is read at build time from the token build output
// (registry/tokens.json) and tokens/contrast-pairs.json; no value is typed into the site.
// Contrast is computed with the same colour maths the token gate uses (packages/tokens/lib/color.mjs).
import manifest from '../../../../registry/tokens.json';
import contrastPairs from '../../../../tokens/contrast-pairs.json';
import { composite, contrast, parseHex } from '../../../../packages/tokens/lib/color.mjs';

export type Tier = 'primitive' | 'semantic' | 'density';

type RegistryToken = {
  name: string;
  tier: Tier;
  type: string;
  cssVariable: string;
  description?: string;
  value: Record<string, string | number>;
  alias?: Record<string, string | null>;
};

export type TokenMode = {
  mode: string;
  value: string;
  /** The tokens this one resolves through in this mode, ending at a primitive. Empty for a primitive. */
  chain: string[];
  /** The CSS variable of the primitive at the end of the chain. It does not change with the theme. */
  primitiveVariable: string | null;
};

export type TokenRow = {
  name: string;
  tier: Tier;
  type: string;
  cssVariable: string;
  description: string;
  modes: TokenMode[];
  /** For a primitive: the semantic and density tokens that alias it. */
  aliasedBy: string[];
};

const registryTokens = manifest.tokens as unknown as RegistryToken[];
const byName = new Map(registryTokens.map((token) => [token.name, token]));

function chainOf(token: RegistryToken, mode: string): string[] {
  const chain: string[] = [];
  let target = token.alias?.[mode] ?? null;
  while (target && !chain.includes(target)) {
    chain.push(target);
    const next = byName.get(target);
    target = next?.alias ? (Object.values(next.alias)[0] ?? null) : null;
  }
  return chain;
}

const aliasedBy = new Map<string, Set<string>>();
for (const token of registryTokens) {
  for (const mode of Object.keys(token.alias ?? {})) {
    for (const target of chainOf(token, mode)) {
      if (!aliasedBy.has(target)) aliasedBy.set(target, new Set());
      aliasedBy.get(target)?.add(token.name);
    }
  }
}

export const tokenRows: TokenRow[] = registryTokens.map((token) => ({
  name: token.name,
  tier: token.tier,
  type: token.type,
  cssVariable: token.cssVariable,
  description: token.description ?? '',
  modes: Object.entries(token.value).map(([mode, value]) => {
    const chain = chainOf(token, mode);
    const last = chain.at(-1);
    return { mode, value: String(value), chain, primitiveVariable: last ? (byName.get(last)?.cssVariable ?? null) : null };
  }),
  aliasedBy: [...(aliasedBy.get(token.name) ?? [])].sort(),
}));

export type ContrastRow = {
  key: string;
  pairing: string;
  group: string;
  light: number;
  dark: number;
  min: number;
  result: 'Pass' | 'Fail';
};

export type Tightest = { key: string; pairing: string; mode: string; ratio: number; min: number };

const THEMES = manifest.modes.theme.values;

function colour(name: string, mode: string) {
  const token = byName.get(name);
  if (!token) throw new Error(`contrast-pairs.json references unknown token "${name}"`);
  if (token.type !== 'color') throw new Error(`contrast-pairs.json: "${name}" is not a colour`);
  return parseHex(String(token.value[mode]));
}

/** The ratio of one declared pairing in one theme, measured the way validate-tokens measures it. */
function ratioOf(fgName: string, bgName: string, overName: string | null, mode: string) {
  const bg = colour(bgName, mode);
  const flatBg = overName ? composite(bg, colour(overName, mode)) : bg;
  return contrast(composite(colour(fgName, mode), flatBg), flatBg);
}

function buildContrast() {
  const rows: ContrastRow[] = [];
  let tightest: Tightest | null = null;
  const measurements = new Set<string>();
  for (const pair of contrastPairs.pairs as { id: string; min: number; fg: string[]; bg: string[]; over?: string[] }[]) {
    for (const fg of pair.fg) {
      for (const bg of pair.bg) {
        // A translucent background is measured over each surface it may sit on.
        const translucent = THEMES.some((mode) => colour(bg, mode).a < 1);
        const backdrops: (string | null)[] = translucent ? (pair.over ?? []) : [null];
        if (translucent && backdrops.length === 0) throw new Error(`"${bg}" is translucent; pair "${pair.id}" must list "over" surfaces`);
        for (const over of backdrops) {
          const pairing = `${fg} on ${bg}${over ? ` over ${over}` : ''}`;
          const key = `${pair.id}: ${pairing}`;
          const ratios = Object.fromEntries(THEMES.map((mode) => [mode, ratioOf(fg, bg, over, mode)]));
          // Where the background is opaque in a theme the backdrop changes nothing, so the gate measures it once.
          for (const mode of THEMES) measurements.add(`${mode}: ${fg} on ${bg}${colour(bg, mode).a < 1 ? ` over ${over}` : ''}`);
          for (const mode of THEMES) {
            const ratio = ratios[mode] ?? 0;
            if (!tightest || ratio - pair.min < tightest.ratio - tightest.min) tightest = { key, pairing, mode, ratio, min: pair.min };
          }
          rows.push({
            key,
            pairing,
            group: pair.id,
            light: ratios.light ?? 0,
            dark: ratios.dark ?? 0,
            min: pair.min,
            result: THEMES.every((mode) => (ratios[mode] ?? 0) >= pair.min) ? 'Pass' : 'Fail',
          });
        }
      }
    }
  }
  if (!tightest) throw new Error('contrast-pairs.json declares no pairings');
  return { rows, tightest: tightest as Tightest, measured: measurements.size, failed: rows.filter((row) => row.result === 'Fail').length };
}

export const contrastReport = buildContrast();
