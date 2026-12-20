import { defineContract } from '../lib/contract';
import { DataTable, dataTableSchema } from './data-table';

const columns = [
  { key: 'user', header: 'User', sortable: true, mono: true },
  { key: 'role', header: 'Role', sortable: true },
  { key: 'policies', header: 'Policies', align: 'right' as const, sortable: true, mono: true },
];
const rows = [
  { user: 'a.khan@acme.io', role: 'Billing admin', policies: 12 },
  { user: 'svc-finops-agent', role: 'Dispute agent', policies: 4 },
  { user: 'm.osei@acme.io', role: 'Auditor', policies: 2 },
];
const base = { caption: 'Users and their roles', columns, rowKey: 'user' };

export const dataTableContract = defineContract({
  name: 'data-table',
  title: 'Data table',
  kind: 'component',
  description: 'A dense, sortable, keyboard-navigable table for records. Density follows the data-density attribute.',
  files: ['components/data-table.tsx'],
  component: DataTable,
  props: dataTableSchema,
  slots: { renderCell: 'A function (row, columnKey) that returns custom cell content, for example a Badge.' },
  className: true,
  requiredStates: ['default', 'hover', 'focus-visible', 'sorted', 'loading', 'empty', 'error', 'permission-denied'],
  tokens: ['surface.raised', 'surface.subtle', 'surface.accent', 'text.primary', 'text.secondary', 'border.subtle', 'border.focus', 'radius.surface', 'radius.control', 'radius.pill'],
  surface: 'solid',
  a11y: {
    role: 'table',
    keyboard: ['Tab enters the rows once.', 'Up and Down arrows move one row.', 'Page Up and Page Down move ten rows.', 'Home and End jump to the first and last row.', 'Sort buttons in the header are reachable by Tab.'],
    announcements: ['The caption names the table.', 'Sorted columns expose aria-sort.', 'Loading sets aria-busy.', 'An error is announced through role="alert".'],
  },
  usage: {
    use: ['Use for records the user scans, sorts and compares.', 'Use mono columns for identifiers, amounts and timestamps.', 'Use status="permission-denied" when the user may not see the rows.'],
    never: ['Never place a table on a glass surface.', 'Never show a blank table: loading, empty, error and permission-denied each have a state.'],
  },
  dependencies: ['lucide-react', 'zod'],
  fixtures: {
    default: () => <DataTable {...base} rows={rows} />,
    hover: () => <DataTable {...base} rows={rows} />,
    'focus-visible': () => <DataTable {...base} rows={rows} />,
    sorted: () => <DataTable {...base} rows={rows} defaultSort={{ key: 'policies', direction: 'descending' }} />,
    loading: () => <DataTable {...base} rows={[]} status="loading" />,
    empty: () => <DataTable {...base} rows={[]} emptyTitle="No users yet" emptyDescription="Invite a user to assign their first role." />,
    error: () => <DataTable {...base} rows={[]} status="error" errorMessage="The directory did not respond. Try again in a minute." />,
    'permission-denied': () => <DataTable {...base} rows={[]} status="permission-denied" />,
  },
});
