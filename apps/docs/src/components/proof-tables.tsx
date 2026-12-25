'use client';

// The tables on /proof. DataTable keeps its sort and focus in state, so it renders on the client.
import { Badge, DataTable } from '@ai-ready-ds/ui';
import { InlineCode } from './inline-code';

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus';

export type RoundRow = { round: string; firstAttempt: string; problemsFound: string; problemsFixed: string; guesses: string };

export function RoundsTable({ rows }: { rows: RoundRow[] }) {
  return (
    <DataTable
      caption="The fresh-agent test, round by round"
      rowKey="round"
      columns={[
        { key: 'round', header: 'Round' },
        { key: 'firstAttempt', header: 'First-attempt pass' },
        { key: 'problemsFound', header: 'Problems found' },
        { key: 'problemsFixed', header: 'Problems fixed' },
        { key: 'guesses', header: 'Guesses', align: 'right', mono: true },
      ]}
      rows={rows}
      renderCell={(row, key) => {
        if (key === 'firstAttempt' && row.firstAttempt === 'Yes') return <Badge tone="success">Passed</Badge>;
        if (key === 'firstAttempt' && row.firstAttempt === 'No') return <Badge tone="danger">Failed</Badge>;
        return row[key];
      }}
    />
  );
}

export function LintRulesTable({ rows }: { rows: { id: string; text: string }[] }) {
  return (
    <DataTable
      caption="Rules lint-ui enforces"
      rowKey="id"
      columns={[
        { key: 'id', header: 'Rule', mono: true },
        { key: 'text', header: 'What it checks' },
      ]}
      rows={rows}
      renderCell={(row, key) => (key === 'text' ? <InlineCode text={String(row.text)} /> : row[key])}
    />
  );
}

export function DocumentationLinksTable({ rows }: { rows: { name: string; nodeId: string; href: string }[] }) {
  return (
    <DataTable
      caption="Documentation links on the Figma component sets"
      rowKey="nodeId"
      columns={[
        { key: 'name', header: 'Component set' },
        { key: 'nodeId', header: 'Figma node', mono: true },
        { key: 'href', header: 'Links to' },
      ]}
      rows={rows}
      renderCell={(row, key) =>
        key === 'href' ? (
          <a href={String(row.href)} className={`break-all rounded-control font-mono text-data text-text-accent underline ${FOCUS}`}>
            {String(row.href).replace(/^.*\/blob\/main\//, '')}
          </a>
        ) : (
          row[key]
        )
      }
    />
  );
}
