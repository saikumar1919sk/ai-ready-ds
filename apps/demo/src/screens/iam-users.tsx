import { useMemo, useState } from 'react';
import { Badge, Button, Checkbox, DataTable, EmptyState, FormField, Input, Select } from '@ai-ready-ds/ui';

const ROLES = ['Billing admin', 'Dispute agent', 'Auditor', 'IAM owner', 'Viewer'];
const STATUS = ['Active', 'Pending', 'Suspended'] as const;
const TONE = { Active: 'success', Pending: 'warning', Suspended: 'danger' } as const;

// 1,000 deterministic rows, enough to prove dense keyboard navigation.
const USERS = Array.from({ length: 1000 }, (_, i) => {
  const service = i % 9 === 0;
  return {
    user: service ? `svc-agent-${String(i).padStart(4, '0')}` : `user${String(i).padStart(4, '0')}@acme.io`,
    kind: service ? 'Service account' : 'Person',
    role: ROLES[i % ROLES.length]!,
    policies: (i * 7) % 23,
    status: STATUS[i % 11 === 0 ? 2 : i % 5 === 0 ? 1 : 0]!,
    lastActive: `2026-12-${String(1 + (i % 20)).padStart(2, '0')}T${String(8 + (i % 10)).padStart(2, '0')}:15:00Z`,
  };
});

type View = 'ready' | 'loading' | 'error' | 'permission-denied';

export function IamUsers() {
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('all');
  const [services, setServices] = useState(true);
  const [view, setView] = useState<View>('ready');

  const rows = useMemo(
    () => USERS.filter((u) => (role === 'all' || u.role === role) && (services || u.kind === 'Person') && u.user.includes(query.trim().toLowerCase())),
    [query, role, services],
  );

  return (
    <div className="flex flex-col gap-lg">
      <section aria-label="Filters" className="flex flex-wrap items-end gap-lg rounded-surface border border-border-subtle bg-surface-raised p-xl">
        <FormField label="Find a user" hint="Matches any part of the name." className="min-w-0 flex-1">
          {(c) => <Input {...c} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="for example svc-agent" />}
        </FormField>
        <FormField label="Role">
          {(c) => <Select {...c} value={role} onChange={(e) => setRole(e.target.value)} options={[{ value: 'all', label: 'All roles' }, ...ROLES.map((r) => ({ value: r, label: r }))]} />}
        </FormField>
        <label className="flex h-control items-center gap-sm text-body text-text-primary">
          <Checkbox checked={services} onChange={(e) => setServices(e.target.checked)} />
          Include service accounts
        </label>
        <div className="flex gap-sm">
          {(['ready', 'loading', 'error', 'permission-denied'] as const).map((v) => (
            <Button key={v} size="sm" variant={view === v ? 'primary' : 'secondary'} aria-pressed={view === v} onClick={() => setView(v)}>
              {v === 'ready' ? 'Data' : v === 'loading' ? 'Loading' : v === 'error' ? 'Error' : 'No access'}
            </Button>
          ))}
        </div>
      </section>

      <p role="status" className="text-label text-text-secondary">
        {view === 'ready' ? `${rows.length} of ${USERS.length} users` : 'Showing a table state'}
      </p>

      {view === 'ready' && rows.length === 0 ? (
        <EmptyState
          title="No users match these filters"
          description="Clear the search or choose a different role."
          action={
            <Button
              onClick={() => {
                setQuery('');
                setRole('all');
                setServices(true);
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <DataTable
          className="max-h-screen"
          caption="Users, their roles and status"
          rowKey="user"
          status={view}
          errorMessage="The directory did not respond. Try again in a minute."
          defaultSort={{ key: 'user', direction: 'ascending' }}
          columns={[
            { key: 'user', header: 'User', sortable: true, mono: true },
            { key: 'kind', header: 'Type', sortable: true },
            { key: 'role', header: 'Role', sortable: true },
            { key: 'policies', header: 'Policies', sortable: true, mono: true, align: 'right' },
            { key: 'status', header: 'Status', sortable: true },
            { key: 'lastActive', header: 'Last active', sortable: true, mono: true },
          ]}
          rows={view === 'ready' ? rows : []}
          renderCell={(row, key) => (key === 'status' ? <Badge tone={TONE[row.status as keyof typeof TONE]}>{row.status}</Badge> : undefined)}
        />
      )}
    </div>
  );
}
