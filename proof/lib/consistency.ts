// Raw values in what the agent wrote. Descriptive only: our own lint forbids exactly these, so the system arm is expected
// to have fewer, and the number says nothing about which screen is better.
import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const COLOUR = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b(?![\w-])|\b(?:rgba?|hsla?|oklch|oklab|lch|lab|hwb)\([^)]*\)/gi;
const PIXELS = /(?<![\w.#-])-?\d*\.?\d+px\b/g;
/** p-[13px], bg-[#fff], w-[calc(100%-1rem)]. Not a variant such as data-[state=open]: or [&>svg]:, which sets no value. */
const ARBITRARY = /(?<![\w[-])(?:[\w-]+:|[\w-]*\[[^\]\s]+\]:)*-?[a-z][\w-]*-\[[^\]\s'"`]+\](?![:\w])/g;
/** Setting a named value once, as in --brand: #1d4ed8, is how a page without tokens stays consistent. Counted apart. */
const DEFINITION = /(--[\w-]+)\s*:\s*([^;}]+)/g;

export type RawValues = { files: string[]; colours: number; pixels: number; arbitraryTailwind: number; definedOnce: number; examples: string[] };

export function rawValuesIn(source: string): Omit<RawValues, 'files'> {
  let definedOnce = 0;
  const text = source
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|\s)\/\/.*$/gm, ' ')
    .replace(DEFINITION, (_all, name: string, value: string) => {
      definedOnce += (value.match(COLOUR) ?? []).length + (value.match(PIXELS) ?? []).length;
      return `${name}:`;
    });
  const arbitrary = text.match(ARBITRARY) ?? [];
  // A value inside an arbitrary class is that class, not a second finding.
  const rest = text.replace(ARBITRARY, ' ');
  const colours = rest.match(COLOUR) ?? [];
  const pixels = rest.match(PIXELS) ?? [];
  return { colours: colours.length, pixels: pixels.length, arbitraryTailwind: arbitrary.length, definedOnce, examples: [...new Set([...colours, ...pixels, ...arbitrary])].slice(0, 12) };
}

/** Counts over the files the agent changed or added. The starter's own files are the same in both arms and are left out. */
export function countRawValues(folder: string, files: string[]): RawValues {
  const mine = files.filter((file) => /^(src|shell)\//.test(file) && ['.ts', '.tsx', '.css'].includes(extname(file)));
  const sum: RawValues = { files: mine, colours: 0, pixels: 0, arbitraryTailwind: 0, definedOnce: 0, examples: [] };
  for (const file of mine) {
    const found = rawValuesIn(readFileSync(join(folder, file), 'utf8'));
    sum.colours += found.colours;
    sum.pixels += found.pixels;
    sum.arbitraryTailwind += found.arbitraryTailwind;
    sum.definedOnce += found.definedOnce;
    sum.examples = [...new Set([...sum.examples, ...found.examples])].slice(0, 12);
  }
  return sum;
}
