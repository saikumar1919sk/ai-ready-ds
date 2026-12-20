'use client';

// The token explorer: one tab per tier, one search box across all three, one table per tier.
// The tables are solid; only the tab list and the toast are glass.
import { useEffect, useMemo, useState } from 'react';
import { Copy } from 'lucide-react';
import { Button, DataTable, FormField, Input, Tabs, Toast } from '@ai-ready-ds/ui';
import type { Tier, TokenRow } from '../lib/tokens';

const TIERS: { value: Tier; label: string; note: string }[] = [
  { value: 'primitive', label: 'Primitive', note: 'Primitives are build inputs. UI code may not use them.' },
  { value: 'semantic', label: 'Semantic', note: 'Semantic tokens name a role. Each one aliases a primitive in every theme.' },
  { value: 'density', label: 'Density', note: 'Density tokens change with data-density. Colours do not.' },
];

type Copied = { variable: string; ok: boolean; at: number };

/** A colour drawn from the token's own CSS variable, so it is never a value typed here. */
function Swatch({ variable }: { variable: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-icon shrink-0 rounded-mark border border-border-subtle bg-surface-raised">
      <rect width="16" height="16" fill={`var(${variable})`} />
    </svg>
  );
}

/** A small drawing of a token that is not a colour: a corner for a radius, a bar for a length, letters for a font. */
function Preview({ token }: { token: TokenRow }) {
  const value = token.modes[0]?.value ?? '';
  if (token.type === 'color') return <Swatch variable={token.cssVariable} />;
  if (token.type === 'fontFamily') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 16" className="h-icon w-xl shrink-0 fill-current text-text-secondary">
        <text x="0" y="13" fontSize="13" fontFamily={value}>
          Aa
        </text>
      </svg>
    );
  }
  if (token.type !== 'dimension') return null;
  const px = Number.parseFloat(value);
  if (token.name.startsWith('radius.')) {
    return (
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-icon shrink-0 fill-none stroke-current text-text-secondary">
        <rect x="1" y="1" width="14" height="14" rx={Math.min(px, 7)} />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 16" className="h-icon w-xl shrink-0 fill-current text-text-secondary">
      <rect y="6" width={Math.max(1, Math.min(px, 24))} height="4" rx="1" />
    </svg>
  );
}

function aliasLines(token: TokenRow): string[] {
  if (token.tier === 'primitive') return token.aliasedBy.length ? token.aliasedBy : ['Not aliased by any token'];
  // The token's own name is in the first column, so when the modes differ each line starts at the mode.
  const chains = token.modes.map((mode) => ({ mode: mode.mode, text: mode.chain.join(' → ') }));
  const same = chains.every((chain) => chain.text === chains[0]?.text);
  return same ? [`${token.name} → ${chains[0]?.text ?? ''}`] : chains.map((chain) => `${chain.mode} → ${chain.text}`);
}

function matches(token: TokenRow, query: string) {
  if (!query) return true;
  const haystack = [token.name, token.cssVariable, token.type, token.description, ...token.modes.flatMap((mode) => [mode.value, ...mode.chain]), ...token.aliasedBy];
  return haystack.join(' ').toLowerCase().includes(query);
}

const modeLabel = (mode: string) => mode.charAt(0).toUpperCase() + mode.slice(1);

export function TokenExplorer({ tokens }: { tokens: TokenRow[] }) {
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState<Copied | null>(null);
  const byName = useMemo(() => new Map(tokens.map((token) => [token.name, token])), [tokens]);
  const query = search.trim().toLowerCase();

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 4000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async (variable: string) => {
    try {
      await navigator.clipboard.writeText(variable);
      setCopied({ variable, ok: true, at: Date.now() });
    } catch {
      setCopied({ variable, ok: false, at: Date.now() });
    }
  };

  const panel = (tier: (typeof TIERS)[number]) => {
    const all = tokens.filter((token) => token.tier === tier.value);
    const shown = all.filter((token) => matches(token, query));
    const modes = all[0]?.modes.map((mode) => mode.mode) ?? [];
    const columns = [
      { key: 'name', header: 'Token', sortable: true, mono: true },
      { key: 'cssVariable', header: 'CSS variable', mono: true },
      ...modes.map((mode) => ({ key: mode, header: modeLabel(mode), mono: true })),
      { key: 'alias', header: tier.value === 'primitive' ? 'Aliased by' : 'Alias chain', mono: true },
    ];
    const rows = shown.map((token) => ({
      name: token.name,
      cssVariable: token.cssVariable,
      alias: aliasLines(token).join(', '),
      ...Object.fromEntries(token.modes.map((mode) => [mode.mode, mode.value])),
    }));
    return (
      <div className="flex flex-col gap-md">
        <DataTable
          caption={`${tier.label} tokens`}
          columns={columns}
          rows={rows}
          rowKey="name"
          defaultSort={{ key: 'name', direction: 'ascending' }}
          emptyTitle={`No ${tier.label.toLowerCase()} token matches “${search.trim()}”`}
          emptyDescription="Search looks at names, CSS variables, values and aliases. Try a shorter word, or another tab."
          renderCell={(row, key) => {
            const token = byName.get(String(row.name));
            if (!token) return row[key];
            if (key === 'name') {
              return (
                <span className="flex items-center gap-sm whitespace-nowrap">
                  <span className="flex w-xl shrink-0">
                    <Preview token={token} />
                  </span>
                  <span className="text-text-primary">{token.name}</span>
                </span>
              );
            }
            if (key === 'cssVariable') {
              return (
                <span className="flex items-center gap-xs whitespace-nowrap">
                  {token.cssVariable}
                  <Button size="sm" variant="ghost" aria-label={`Copy ${token.cssVariable}`} onClick={() => copy(token.cssVariable)}>
                    <Copy aria-hidden="true" className="size-icon" />
                  </Button>
                </span>
              );
            }
            if (key === 'alias') {
              return (
                <span className="flex flex-col whitespace-nowrap">
                  {aliasLines(token).map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </span>
              );
            }
            const mode = token.modes.find((candidate) => candidate.mode === key);
            if (!mode) return row[key];
            return (
              <span className="flex items-center gap-sm whitespace-nowrap">
                {token.type === 'color' && mode.primitiveVariable ? <Swatch variable={mode.primitiveVariable} /> : null}
                {mode.value}
              </span>
            );
          }}
        />
        <p className="text-label text-text-muted">
          {shown.length} of {all.length} {tier.label.toLowerCase()} tokens. {tier.note}
        </p>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-lg">
      <FormField label="Search tokens" hint="Matches names, CSS variables, values and aliases, in every tab." className="md:w-1/2">
        {(control) => <Input {...control} type="search" value={search} onChange={(event) => setSearch(event.target.value)} />}
      </FormField>
      <Tabs
        label="Token tier"
        defaultValue="semantic"
        tabs={TIERS.map((tier) => ({ value: tier.value, label: tier.label }))}
        panels={Object.fromEntries(TIERS.map((tier) => [tier.value, panel(tier)]))}
      />
      {copied ? (
        <Toast
          key={copied.at}
          className="fixed bottom-xl right-xl z-50"
          tone={copied.ok ? 'success' : 'danger'}
          title={copied.ok ? 'Copied' : 'Could not copy'}
          description={copied.ok ? copied.variable : `Select ${copied.variable} in the table and copy it by hand.`}
          onDismiss={() => setCopied(null)}
        />
      ) : null}
    </div>
  );
}
