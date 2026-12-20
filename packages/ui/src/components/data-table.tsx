import * as React from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { z } from 'zod';
import { cx } from '../lib/cx';

const cell = z.union([z.string(), z.number()]);

export const dataTableSchema = z.object({
  caption: z.string().describe('Names the table for assistive technology. Always required.'),
  columns: z.array(
    z.object({
      key: z.string(),
      header: z.string(),
      align: z.enum(['left', 'right']).optional(),
      sortable: z.boolean().optional(),
      mono: z.boolean().optional().describe('Identifiers, amounts and timestamps use the monospace data style.'),
    }),
  ),
  rows: z.array(z.record(z.string(), cell)),
  rowKey: z.string().describe('The column key that uniquely identifies a row.'),
  status: z.enum(['ready', 'loading', 'error', 'permission-denied']).default('ready'),
  errorMessage: z.string().optional().describe('What went wrong and what the user can do. Shown when status is error.'),
  emptyTitle: z.string().default('Nothing to show'),
  emptyDescription: z.string().optional(),
  defaultSort: z.object({ key: z.string(), direction: z.enum(['ascending', 'descending']) }).optional(),
});

export type DataTableProps = z.input<typeof dataTableSchema> & {
  /** Optional custom cell content. Return undefined to fall back to the raw value. */
  renderCell?: (row: Record<string, string | number>, columnKey: string) => React.ReactNode;
  className?: string;
};

type Sort = { key: string; direction: 'ascending' | 'descending' } | undefined;

/**
 * A dense, keyboard-navigable table. Rows use a roving tab stop: Tab enters the table once,
 * then the arrow keys, Home, End, Page Up and Page Down move between rows.
 */
export function DataTable({ caption, columns, rows, rowKey, status = 'ready', errorMessage, emptyTitle = 'Nothing to show', emptyDescription, defaultSort, renderCell, className }: DataTableProps) {
  const [sort, setSort] = React.useState<Sort>(defaultSort);
  const [focused, setFocused] = React.useState(0);
  const body = React.useRef<HTMLTableSectionElement>(null);

  const sorted = React.useMemo(() => {
    if (!sort) return rows;
    const dir = sort.direction === 'ascending' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = a[sort.key];
      const y = b[sort.key];
      if (typeof x === 'number' && typeof y === 'number') return (x - y) * dir;
      return String(x ?? '').localeCompare(String(y ?? ''), undefined, { numeric: true }) * dir;
    });
  }, [rows, sort]);

  const move = (to: number) => {
    const next = Math.max(0, Math.min(sorted.length - 1, to));
    setFocused(next);
    body.current?.querySelector<HTMLTableRowElement>(`tr[data-index="${next}"]`)?.focus();
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const keys: Record<string, number> = { ArrowDown: focused + 1, ArrowUp: focused - 1, Home: 0, End: sorted.length - 1, PageDown: focused + 10, PageUp: focused - 10 };
    const target = keys[e.key];
    if (target === undefined) return;
    e.preventDefault();
    move(target);
  };
  const toggleSort = (key: string) =>
    setSort((s) => (s?.key !== key ? { key, direction: 'ascending' } : s.direction === 'ascending' ? { key, direction: 'descending' } : undefined));

  const empty = status === 'ready' && sorted.length === 0;
  const state = [status === 'ready' ? (empty ? 'empty' : 'default') : status, sort && 'sorted'].filter(Boolean).join(' ');
  const message = (title: string, description?: string, alert = false) => (
    <tr>
      <td colSpan={columns.length} className="p-xl">
        <div role={alert ? 'alert' : undefined} className="flex flex-col gap-xs">
          <p className="text-body font-medium text-text-primary">{title}</p>
          {description && <p className="text-body text-text-secondary">{description}</p>}
        </div>
      </td>
    </tr>
  );

  return (
    <div data-ds="data-table" data-state={state} className={cx('overflow-auto rounded-surface border border-border-subtle bg-surface-raised', className)}>
      <table aria-busy={status === 'loading' || undefined} className="w-full border-collapse text-left">
        <caption className="sr-only">{caption}</caption>
        <thead className="sticky top-0 bg-surface-subtle">
          <tr>
            {columns.map((c) => {
              const active = sort?.key === c.key;
              const Icon = !active ? ChevronsUpDown : sort?.direction === 'ascending' ? ArrowUp : ArrowDown;
              return (
                <th key={c.key} scope="col" aria-sort={c.sortable ? (active ? sort?.direction : 'none') : undefined} className={cx('h-row px-lg text-label font-medium text-text-secondary', c.align === 'right' && 'text-right')}>
                  {c.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(c.key)}
                      className="inline-flex items-center gap-xs rounded-control hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus"
                    >
                      {c.header}
                      <Icon aria-hidden="true" className="size-icon" />
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody ref={body} onKeyDown={status === 'ready' ? onKeyDown : undefined}>
          {status === 'loading' &&
            Array.from({ length: 5 }, (_, r) => (
              <tr key={r} className="border-t border-border-subtle">
                {columns.map((c) => (
                  <td key={c.key} className="h-row px-lg">
                    <span className="block h-sm w-2/3 animate-pulse rounded-pill bg-surface-subtle motion-reduce:animate-none" />
                  </td>
                ))}
              </tr>
            ))}
          {status === 'error' && message('The table could not be loaded', errorMessage ?? 'Try again. If it keeps failing, contact your administrator.', true)}
          {status === 'permission-denied' && message('You do not have access to these records', 'Ask an administrator for the role that grants it.')}
          {empty && message(emptyTitle, emptyDescription)}
          {status === 'ready' &&
            sorted.map((row, i) => (
              <tr
                key={String(row[rowKey])}
                data-index={i}
                tabIndex={i === focused ? 0 : -1}
                onFocus={() => setFocused(i)}
                className="h-row border-t border-border-subtle hover:bg-surface-subtle focus-visible:bg-surface-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-border-focus"
              >
                {columns.map((c) => (
                  <td key={c.key} className={cx('px-lg text-text-primary', c.mono ? 'font-mono text-data' : 'text-body', c.align === 'right' && 'text-right')}>
                    {renderCell?.(row, c.key) ?? row[c.key]}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
