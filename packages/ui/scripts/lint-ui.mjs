// lint-ui: the token and rules gate for component and app code. Exits 1 on any error.
//
//   T1  no raw values: hex, rgb(), hsl(), inline style, arbitrary Tailwind values
//   T2  colour, spacing, radius and blur utilities must resolve to a token
//   T3  a component uses exactly the tokens its contract declares
//   G1  solid-surface components never use glass
//   G2  text.muted is never used on glass
//   G3  glow tokens only on decorative, aria-hidden layers
//   A1  trust.untrusted only appears inside QuarantinedContent
//   A2  confidence colours only appear inside ConfidenceBadge (never colour alone)
//   A3  quarantine code never uses status colours (containment is not failure)
//   A4  the accent colour never appears next to a warning meaning
//   P1  app code builds from registry components: no raw interactive HTML elements.
//       A raw <textarea> is banned everywhere, design-system source included, except in the Textarea component.
//   H1  <h1>, <h2> and <h3> use the heading token of their level: text-heading-page, -section, -card, with its weight
//
// Directories whose name starts with a dot are skipped (.next, and apps/docs/.lint-example, the deliberately broken
// screen the docs site lints with --dir to show real output). Pass --dir=<path> to lint only the given directories.
//
// Run `pnpm ui:registry` first: the allowed tokens come from registry/*.json.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = join(here, '../../..');
const REGISTRY = join(ROOT, 'registry');
const extraDirs = process.argv.filter((a) => a.startsWith('--dir=')).map((a) => a.slice(6));
const only = extraDirs.length > 0;

const tokenFile = JSON.parse(readFileSync(join(REGISTRY, 'tokens.json'), 'utf8'));
const usable = tokenFile.tokens.filter((t) => t.usable);
const dash = (n) => n.replace(/\./g, '-');
const colourKeys = new Map(usable.filter((t) => t.type === 'color').map((t) => [dash(t.name), t.name]));
const radiusKeys = new Map(usable.filter((t) => t.name.startsWith('radius.')).map((t) => [t.name.slice(7), t.name]));
const spacingKeys = new Set(usable.filter((t) => t.tier === 'density' && !t.name.startsWith('font-size.')).map((t) => t.name.split('.')[1]));
const textSizeKeys = new Set(usable.filter((t) => t.name.startsWith('font-size.')).map((t) => t.name.slice(10)));

const contracts = new Map(); // source path -> registry item
if (existsSync(join(REGISTRY, 'registry.json'))) {
  for (const entry of JSON.parse(readFileSync(join(REGISTRY, 'registry.json'), 'utf8')).items) {
    if (entry.kind === 'lib') continue;
    const item = JSON.parse(readFileSync(join(REGISTRY, `${entry.name}.json`), 'utf8'));
    contracts.set(item.meta.source[0], item);
  }
}

const COLOUR_PREFIX = ['bg', 'text', 'border', 'outline', 'ring', 'fill', 'stroke', 'divide', 'decoration', 'caret', 'accent', 'from', 'via', 'to'];
const PLAIN = {
  bg: ['transparent', 'current', 'none'],
  text: [...textSizeKeys, 'xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', 'left', 'right', 'center', 'start', 'end', 'wrap', 'nowrap', 'balance', 'pretty', 'ellipsis', 'clip', 'transparent', 'current'],
  border: ['0', '2', 'x', 'y', 't', 'b', 'l', 'r', 'dashed', 'solid', 'dotted', 'none', 'collapse', 'separate', 'transparent', 'current'],
  outline: ['0', '1', '2', 'none', 'hidden', 'dashed', 'offset-0', 'offset-1', 'offset-2'],
  ring: ['0', '1', '2', 'inset'],
  fill: ['current', 'none'],
  stroke: ['current', 'none', '1', '2'],
  divide: ['x', 'y'],
  decoration: [], caret: [], accent: [], from: [], via: [], to: [],
};
const SPACING_PREFIX = ['p', 'px', 'py', 'pt', 'pb', 'pl', 'pr', 'ps', 'pe', 'm', 'mx', 'my', 'mt', 'mb', 'ml', 'mr', 'ms', 'me', 'gap', 'gap-x', 'gap-y', 'space-x', 'space-y', 'size', 'h', 'w', 'min-h', 'min-w', 'max-h', 'max-w', 'inset', 'inset-x', 'inset-y', 'top', 'right', 'bottom', 'left', 'translate-x', 'translate-y', 'basis'];
const SPACING_PLAIN = new Set(['0', 'px', 'auto', 'full', 'screen', 'fit', 'min', 'max', 'dvh', 'svh', 'prose']);
const CONTAINER = new Set(['3xs', '2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl', '7xl']);
const WIDTH_PREFIX = new Set(['w', 'min-w', 'max-w', 'basis']);
const RAW_HTML = new Set(['button', 'input', 'select', 'textarea', 'table', 'dialog']);
// Elements with exactly one home: outside that file they fail P1 in design-system source as well as in app code.
const SOLE_OWNER = { textarea: 'packages/ui/src/components/textarea.tsx' };

// The one style of each heading level: [size utility, weight utility]. The same table is in .claude/rules/tokens.md.
const HEADING = { h1: ['text-heading-page', 'font-semibold'], h2: ['text-heading-section', 'font-semibold'], h3: ['text-heading-card', 'font-medium'] };
const TEXT_SIZE = new Set([...textSizeKeys, 'xs', 'sm', 'base', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl', '7xl', '8xl', '9xl'].map((k) => `text-${k}`));
const FONT_WEIGHT = new Set(['thin', 'extralight', 'light', 'normal', 'medium', 'semibold', 'bold', 'extrabold', 'black'].map((k) => `font-${k}`));

const errors = [];
const report = (file, rule, msg) => errors.push(`${file}: [${rule}] ${msg}`);

function splitVariants(cls) {
  const parts = [];
  let depth = 0, cur = '';
  for (const ch of cls) {
    if (ch === '[') depth++;
    if (ch === ']') depth--;
    if (ch === ':' && depth === 0) { parts.push(cur); cur = ''; } else cur += ch;
  }
  parts.push(cur);
  return parts;
}

function checkClass(file, cls, used) {
  let util = splitVariants(cls).at(-1).replace(/^!/, '').replace(/^-/, '');
  if (!util) return;
  if (/\[.*\]/.test(util)) return report(file, 'T1', `arbitrary value "${cls}"`);
  if (util === 'rounded' || util.startsWith('rounded-')) {
    let v = util.slice(8);
    if (!radiusKeys.has(v)) v = v.replace(/^(tl|tr|bl|br|ss|se|es|ee|t|b|l|r|s|e)-/, '');
    if (v === 'none') return;
    if (!radiusKeys.has(v)) return report(file, 'T2', `"${cls}" is not a radius token (use ${[...radiusKeys.keys()].map((k) => 'rounded-' + k).join(', ')})`);
    return used.add(radiusKeys.get(v));
  }
  if (util === 'shadow' || util.startsWith('shadow-')) {
    if (util === 'shadow-none') return;
    if (util !== 'shadow-glass') return report(file, 'T2', `"${cls}": the only shadow is shadow-glass, used on glass layers`);
    used.add('shadow.glass');
    return used.add('shadow.glass-edge');
  }
  if (util.startsWith('backdrop-blur')) {
    if (util !== 'backdrop-blur-glass') return report(file, 'T2', `"${cls}" must be backdrop-blur-glass`);
    return used.add('blur.glass');
  }
  if (util.startsWith('opacity-') && !['opacity-0', 'opacity-100'].includes(util)) return report(file, 'T1', `"${cls}": express emphasis with a text or surface token, not opacity`);
  for (const p of SPACING_PREFIX) {
    if (!util.startsWith(p + '-')) continue;
    const v = util.slice(p.length + 1);
    if (SPACING_PREFIX.includes(`${p}-${v.split('-')[0]}`)) continue; // e.g. gap-x-sm handled by the longer prefix
    if (p !== 'w' && WIDTH_PREFIX.has(p) && CONTAINER.has(v)) return report(file, 'T2', `"${cls}" resolves to a spacing token, not a container width. Use ${p}-prose, ${p}-full or a fraction`);
    if (spacingKeys.has(v) || SPACING_PLAIN.has(v) || /^\d+\/\d+$/.test(v)) return;
    return report(file, 'T2', `"${cls}" is not a spacing token (use ${[...spacingKeys].join(', ')})`);
  }
  for (const p of COLOUR_PREFIX) {
    if (util !== p && !util.startsWith(p + '-')) continue;
    if (util === p) return; // bare "border", "outline", "ring"
    const v = util.slice(p.length + 1).replace(/\/\d+$/, '');
    if (colourKeys.has(v)) return used.add(colourKeys.get(v));
    if (PLAIN[p].includes(v)) return;
    if (p === 'text' || p === 'bg' || p === 'border' || p === 'outline' || p === 'ring' || p === 'fill' || p === 'stroke') return report(file, 'T2', `"${cls}" is not a colour token`);
    return;
  }
}

function lintFile(path) {
  const file = relative(ROOT, path).split('\\').join('/');
  const text = readFileSync(path, 'utf8');
  const sf = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const used = new Set();
  const classStrings = [];
  const isApp = file.startsWith('apps/');

  const inClassContext = (node) => {
    for (let n = node.parent; n; n = n.parent) {
      if (ts.isJsxAttribute(n)) return n.name.getText() === 'className';
      if (ts.isCallExpression(n) && n.expression.getText() === 'cx') return true;
      if (ts.isVariableDeclaration(n) && /^[A-Z][A-Z0-9_]*$/.test(n.name.getText())) return true;
      if (ts.isFunctionLike(n) || ts.isSourceFile(n)) break;
    }
    return false;
  };

  /** Every class name written in the element's className, whether a plain string or pieces inside cx(). */
  const classesOf = (element) => {
    const attr = element.attributes.properties.find((a) => ts.isJsxAttribute(a) && a.name.getText() === 'className');
    const found = [];
    const collect = (n) => {
      if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) found.push(...n.text.split(/\s+/).filter(Boolean).map((c) => splitVariants(c).at(-1)));
      ts.forEachChild(n, collect);
    };
    if (attr) collect(attr);
    return found;
  };

  const visit = (node) => {
    if (ts.isJsxAttribute(node) && node.name.getText() === 'style') report(file, 'T1', 'inline style attribute');
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && HEADING[node.tagName.getText()]) {
      const tag = node.tagName.getText();
      const [size, weight] = HEADING[tag];
      const classes = classesOf(node);
      const wrong = classes.filter((c) => (TEXT_SIZE.has(c) && c !== size) || (FONT_WEIGHT.has(c) && c !== weight));
      if (!classes.includes(size) || !classes.includes(weight) || wrong.length) {
        report(file, 'H1', `<${tag}> must use "${size} ${weight}"${wrong.length ? ` and not "${wrong.join(' ')}"` : ''}. If the heading should look smaller or larger, it is the wrong level: change the element, not the size`);
      }
    }
    if (isApp && (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node))) {
      const tag = node.tagName.getText();
      if (RAW_HTML.has(tag)) report(file, 'P1', `raw <${tag}>: use the registry component instead`);
    }
    if (!isApp && (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node))) {
      const tag = node.tagName.getText();
      if (SOLE_OWNER[tag] && file !== SOLE_OWNER[tag]) report(file, 'P1', `raw <${tag}>: only ${SOLE_OWNER[tag]} may render it. Use the registry component instead`);
    }
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      const value = node.text;
      const isImport = ts.isImportDeclaration(node.parent) || ts.isExportDeclaration(node.parent);
      if (!isImport) {
        if (/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![0-9a-zA-Z-])/.test(value) && inClassContext(node)) report(file, 'T1', `raw hex colour in "${value.slice(0, 40)}"`);
        if (/\b(rgb|rgba|hsl|hsla|oklch)\(/.test(value)) report(file, 'T1', `raw colour function in "${value.slice(0, 40)}"`);
      }
      if (inClassContext(node)) {
        classStrings.push(value);
        for (const cls of value.split(/\s+/).filter(Boolean)) checkClass(file, cls, used);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);

  const has = (name) => used.has(name);
  const item = contracts.get(file);
  const base = file.split('/').pop();

  if (item) {
    const declared = new Set(item.meta.tokens);
    for (const t of used) if (!declared.has(t)) report(file, 'T3', `uses ${t} but the contract does not declare it`);
    for (const t of declared) if (!used.has(t)) report(file, 'T3', `contract declares ${t} but the source never uses it`);
    if (item.meta.surface === 'solid' && (has('surface.glass') || has('blur.glass'))) report(file, 'G1', 'a solid-surface component may not use glass');
  }
  for (const s of classStrings) if (/\bbg-glow-/.test(s) && !/pointer-events-none/.test(s)) report(file, 'G3', 'glow colours are decorative: use them only on a pointer-events-none, aria-hidden layer');
  if (has('surface.glass') && has('text.muted')) report(file, 'G2', 'text.muted is not allowed in a file that renders on glass; use text.secondary');
  for (const s of classStrings) if (/surface-glass/.test(s) && /text-text-muted/.test(s)) report(file, 'G2', 'text.muted on surface.glass');

  if (has('trust.untrusted') && base !== 'quarantined-content.tsx') report(file, 'A1', 'trust.untrusted may only be used by QuarantinedContent; render untrusted text with that component');
  const confidence = [...used].filter((t) => /^confidence\.(high|medium|low)$/.test(t));
  if (confidence.length && base !== 'confidence-badge.tsx') report(file, 'A2', 'confidence colours may only be used by ConfidenceBadge, which always shows the level in words');
  if (base === 'quarantined-content.tsx' && [...used].some((t) => t.startsWith('status.'))) report(file, 'A3', 'quarantined content may not use status colours: containment is not failure');
  for (const s of classStrings) if (/interactive-accent/.test(s) && /status-warning/.test(s)) report(file, 'A4', 'the accent colour may not be combined with a warning meaning');
}

const walk = (dir) =>
  existsSync(dir)
    ? readdirSync(dir).flatMap((f) => {
        const p = join(dir, f);
        if (statSync(p).isDirectory()) return f === 'node_modules' || f === 'dist' || f.startsWith('.') ? [] : walk(p);
        return /\.tsx$/.test(f) && !/\.(test|contract)\.tsx$/.test(f) ? [p] : [];
      })
    : [];

const dirs = only ? extraDirs : [join(ROOT, 'packages/ui/src'), join(ROOT, 'apps')];
const files = dirs.flatMap(walk);
for (const f of files) lintFile(f);

if (errors.length) {
  console.error(`lint-ui: ${errors.length} error(s) in ${files.length} files`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
console.log(`lint-ui: OK, ${files.length} files, ${contracts.size} contracts checked against their declared tokens`);
