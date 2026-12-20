'use client';

// The props of one contract. The rows are generated on the server from the contract's Zod schema.
import { Badge, DataTable } from '@ai-ready-ds/ui';
import type { PropRow } from '../lib/contracts';

export function PropsTable({ title, rows }: { title: string; rows: PropRow[] }) {
  return (
    <DataTable
      caption={`Props of ${title}`}
      rowKey="prop"
      columns={[
        { key: 'prop', header: 'Prop', mono: true },
        { key: 'kind', header: 'Kind' },
        { key: 'type', header: 'Type', mono: true },
        { key: 'fallback', header: 'Default', mono: true },
        { key: 'required', header: 'Required' },
        { key: 'description', header: 'What it does' },
      ]}
      rows={rows}
      emptyTitle="No props of its own"
      emptyDescription="This contract lists no value props, slots or callbacks."
      renderCell={(row, key) => {
        if (key === 'prop') return <span className="whitespace-nowrap text-text-primary">{row.prop}</span>;
        if (key === 'required' && row.required === 'Yes') return <Badge>Required</Badge>;
        if (key === 'required') return 'Optional';
        if (key === 'fallback' && row.fallback === '') return <span className="sr-only">No default</span>;
        return row[key];
      }}
    />
  );
}
