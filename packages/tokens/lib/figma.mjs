// Mapping between a Figma variables snapshot and DTCG tokens.
// Used by the seed script (Figma -> tokens/) and by figma-diff (drift check).
import { toHex } from './color.mjs';

export const tokenName = (figmaName) => figmaName.split('/').join('.');

const PX_GROUPS = new Set(['space', 'radius', 'size', 'font-size', 'blur']);

export function dtcgType(variable) {
  if (variable.type === 'COLOR') return 'color';
  if (variable.type === 'STRING' && variable.name.startsWith('font-family/')) return 'fontFamily';
  if (variable.type === 'FLOAT' && PX_GROUPS.has(variable.name.split('/')[0])) return 'dimension';
  if (variable.type === 'FLOAT') return 'number';
  return 'string';
}

/** Convert one Figma mode value into the DTCG $value we expect in tokens/. */
export function dtcgValue(variable, figmaValue) {
  if (figmaValue && typeof figmaValue === 'object' && 'alias' in figmaValue) return `{${tokenName(figmaValue.alias)}}`;
  const type = dtcgType(variable);
  if (type === 'color') return toHex(figmaValue);
  if (type === 'dimension') return `${figmaValue}px`;
  return figmaValue;
}

/** Where a Figma collection + mode lands in tokens/. */
export const MODE_MAP = {
  Primitives: { Value: 'value' },
  Semantic: { Light: 'light', Dark: 'dark' },
  Density: { Comfortable: 'comfortable', Compact: 'compact' },
};
