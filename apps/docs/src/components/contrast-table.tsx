'use client';

// Every declared pairing with its measured ratio in each theme. A solid table: evidence never sits on glass.
import { Badge, DataTable } from '@ai-ready-ds/ui';
import type { ContrastRow } from '../lib/tokens';

const ratio = (value: string | number | undefined) => `${Number(value).toFixed(2)} to 1`;

export function ContrastTable({ rows, tightestKey }: { rows: ContrastRow[]; tightestKey: string }) {
  return (
    <DataTable
      caption="Declared contrast pairings"
      rowKey="key"
      columns={[
        { key: 'pairing', header: 'Pairing', sortable: true, mono: true },
        { key: 'group', header: 'Declared in', sortable: true },
        { key: 'light', header: 'Light', align: 'right', sortable: true, mono: true },
        { key: 'dark', header: 'Dark', align: 'right', sortable: true, mono: true },
        { key: 'min', header: 'Required', align: 'right', mono: true },
        { key: 'result', header: 'Result', sortable: true },
      ]}
      rows={rows}
      renderCell={(row, key) => {
        if (key === 'pairing' && row.key === tightestKey) {
          return (
            <span className="flex flex-wrap items-center gap-sm">
              <span className="text-text-primary">{row.pairing}</span>
              <Badge>Tightest</Badge>
            </span>
          );
        }
        if (key === 'light' || key === 'dark' || key === 'min') return <span className="whitespace-nowrap">{ratio(row[key])}</span>;
        if (key === 'result') return <Badge tone={row.result === 'Pass' ? 'success' : 'danger'}>{row.result}</Badge>;
        return row[key];
      }}
    />
  );
}
