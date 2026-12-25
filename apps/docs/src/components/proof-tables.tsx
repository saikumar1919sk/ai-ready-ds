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

export type ComparisonRow = { measure: string; system: string; baseline: string; verdict: string };

export function ComparisonTable({ caption, rows }: { caption: string; rows: ComparisonRow[] }) {
  return (
    <DataTable
      caption={caption}
      rowKey="measure"
      columns={[
        { key: 'measure', header: 'Measure' },
        { key: 'system', header: 'With the system', mono: true },
        { key: 'baseline', header: 'Without it', mono: true },
        { key: 'verdict', header: 'Result' },
      ]}
      rows={rows}
    />
  );
}

export function CriteriaTable({ rows }: { rows: { criterion: string; outcome: string; detail: string }[] }) {
  return (
    <DataTable
      caption="Success criteria, fixed before the first trial"
      rowKey="criterion"
      columns={[
        { key: 'criterion', header: 'Criterion' },
        { key: 'outcome', header: 'Outcome' },
        { key: 'detail', header: 'Figures' },
      ]}
      rows={rows}
      renderCell={(row, key) =>
        key === 'outcome' ? <Badge tone={row.outcome === 'Met' ? 'success' : row.outcome === 'Tied' ? 'info' : 'danger'}>{row.outcome}</Badge> : row[key]
      }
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

export function DocumentationLinksTable({ rows }: { rows: { name: string; nodeId: string; href: string; page: string }[] }) {
  return (
    <DataTable
      caption="Documentation links on the Figma component sets"
      rowKey="nodeId"
      columns={[
        { key: 'name', header: 'Component set' },
        { key: 'nodeId', header: 'Figma node', mono: true },
        { key: 'page', header: 'Docs page' },
      ]}
      rows={rows}
      renderCell={(row, key) =>
        key === 'page' ? (
          <a href={String(row.href)} className={`break-all rounded-control font-mono text-data text-text-accent underline ${FOCUS}`}>
            {row.page}
          </a>
        ) : (
          row[key]
        )
      }
    />
  );
}
