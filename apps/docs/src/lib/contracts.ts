// Page facts for components and AI patterns. They are read from the contracts themselves
// (packages/ui/src/contracts.ts), so a new contract gets a page, a nav entry and an index row with no edit here.
import { z } from 'zod';
import { contracts } from '@ai-ready-ds/ui/contracts';
import { tokenRows } from './tokens';

export type Contract = (typeof contracts)[number];
export type Kind = Contract['kind'];

/** The route segment and the words for each kind of contract. */
export const KINDS = {
  component: { route: 'components', label: 'Components', one: 'component' },
  pattern: { route: 'patterns', label: 'AI patterns', one: 'pattern' },
} as const satisfies Record<Kind, { route: string; label: string; one: string }>;

export const contractsOf = (kind: Kind) => contracts.filter((contract) => contract.kind === kind);
export const findContract = (kind: Kind, slug: string) => contractsOf(kind).find((contract) => contract.name === slug);
export const hrefOf = (contract: Contract) => `/${KINDS[contract.kind].route}/${contract.name}`;

/** quarantined-content -> QuarantinedContent, the name the component is imported by. */
export const importName = (contract: Contract) =>
  contract.name
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

type JsonSchema = {
  type?: string | string[];
  enum?: unknown[];
  const?: unknown;
  anyOf?: JsonSchema[];
  items?: JsonSchema;
  properties?: Record<string, JsonSchema>;
  required?: string[];
  additionalProperties?: JsonSchema | boolean;
  format?: string;
  default?: unknown;
  description?: string;
};

const literal = (value: unknown) => (typeof value === 'string' ? `'${value}'` : JSON.stringify(value));

/** A JSON Schema node written the way the prop is typed in code. */
function typeOf(schema: JsonSchema | undefined): string {
  if (!schema) return 'unknown';
  if (schema.enum) return schema.enum.map(literal).join(' | ');
  if (schema.const !== undefined) return literal(schema.const);
  if (schema.anyOf) return schema.anyOf.map(typeOf).join(' | ');
  if (Array.isArray(schema.type)) return schema.type.join(' | ');
  if (schema.type === 'array') {
    const item = typeOf(schema.items);
    return item.includes(' | ') ? `(${item})[]` : `${item}[]`;
  }
  if (schema.type === 'object') {
    if (schema.properties) {
      const required = new Set(schema.required ?? []);
      const fields = Object.entries(schema.properties).map(([key, value]) => `${key}${required.has(key) ? '' : '?'}: ${typeOf(value)}`);
      return `{ ${fields.join('; ')} }`;
    }
    if (typeof schema.additionalProperties === 'object') return `Record<string, ${typeOf(schema.additionalProperties)}>`;
    return 'object';
  }
  if (schema.type === 'string' && schema.format) return `string (${schema.format})`;
  return schema.type ?? 'unknown';
}

export type PropRow = { prop: string; kind: 'Value' | 'Slot' | 'Callback'; type: string; fallback: string; required: 'Yes' | 'No'; description: string };

/** The props table: value props from the Zod schema, then the slots and callbacks the contract lists. */
export function propRows(contract: Contract): PropRow[] {
  const schema = z.toJSONSchema(contract.props, { io: 'input' }) as JsonSchema;
  const required = new Set(schema.required ?? []);
  const values = Object.entries(schema.properties ?? {}).map(
    ([prop, value]): PropRow => ({
      prop,
      kind: 'Value',
      type: typeOf(value),
      fallback: value.default === undefined ? '' : literal(value.default),
      required: required.has(prop) ? 'Yes' : 'No',
      description: value.description ?? '',
    }),
  );
  const slots = Object.entries(contract.slots ?? {}).map(([prop, description]): PropRow => ({ prop, kind: 'Slot', type: 'React node or render function', fallback: '', required: 'No', description }));
  // A callback's description starts with its signature: "(value: string) => void. Called when…".
  const callbacks = Object.entries(contract.callbacks ?? {}).map(([prop, text]): PropRow => {
    const cut = text.indexOf('. ');
    return { prop, kind: 'Callback', type: cut > 0 ? text.slice(0, cut) : 'function', fallback: '', required: 'No', description: cut > 0 ? text.slice(cut + 2) : text };
  });
  return [...values, ...slots, ...callbacks];
}

export const SURFACES: Record<Contract['surface'], { label: string; meaning: string }> = {
  solid: { label: 'Solid', meaning: 'A data surface. It never uses glass and is never placed on glass.' },
  glass: { label: 'Glass', meaning: 'Floating chrome above the page. Text on it is text.primary or text.secondary.' },
  none: { label: 'None', meaning: 'It has no surface of its own and takes the one it is placed on.' },
};

const tokensByName = new Map(tokenRows.map((token) => [token.name, token]));
export const tokensOf = (contract: Contract) => [...contract.tokens].sort().flatMap((name) => tokensByName.get(name) ?? []);

/** A short form of the registry file, for the "What an agent reads" block. */
export function agentSummary(contract: Contract) {
  const rows = propRows(contract);
  const pick = (kind: PropRow['kind']) => Object.fromEntries(rows.filter((row) => row.kind === kind).map((row) => [row.prop, row.type]));
  return {
    name: contract.name,
    props: pick('Value'),
    slots: Object.keys(contract.slots ?? {}),
    callbacks: Object.keys(contract.callbacks ?? {}),
    requiredStates: contract.requiredStates,
    tokens: [...contract.tokens].sort(),
    surface: contract.surface,
    a11y: { role: contract.a11y.role },
  };
}

const site = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
/** Where the registry is published. Without NEXT_PUBLIC_SITE_URL the command keeps the placeholder, never a guessed address. */
export const siteUrl = { value: site || '<SITE_URL>', known: Boolean(site) };
export const installCommand = (contract: Contract) => `npx shadcn@latest add ${siteUrl.value}/r/${contract.name}.json`;
