'use client';

// The two tables on /for-agents. DataTable keeps its sort and focus in state, so it renders on the client.
import { DataTable } from '@ai-ready-ds/ui';
import { InlineCode } from './inline-code';

export type FailureRow = { key: string; rule: string; message: string; text: string; file: string };
export type AddressRow = { address: string; returns: string };

export function FailureTable({ rows }: { rows: FailureRow[] }) {
  return (
    <DataTable
      caption="Each lint failure with the rule it breaks"
      rowKey="key"
      columns={[
        { key: 'rule', header: 'Rule', mono: true },
        { key: 'message', header: 'Failure' },
        { key: 'text', header: 'The rule' },
        { key: 'file', header: 'Written in', mono: true },
      ]}
      rows={rows}
      renderCell={(row, key) => (key === 'text' ? <InlineCode text={String(row.text)} /> : row[key])}
    />
  );
}

export function AddressTable({ rows }: { rows: AddressRow[] }) {
  return (
    <DataTable
      caption="Every file an agent can fetch from this site"
      rowKey="address"
      columns={[
        { key: 'address', header: 'Address', mono: true },
        { key: 'returns', header: 'Returns' },
      ]}
      rows={rows}
      renderCell={(row, key) => (key === 'returns' ? <InlineCode text={String(row.returns)} /> : row[key])}
    />
  );
}
