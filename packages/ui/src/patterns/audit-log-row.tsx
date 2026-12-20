import * as React from 'react';
import { Clock, History, Lock, Pencil } from 'lucide-react';
import { z } from 'zod';
import { cx } from '../lib/cx';

export const auditLogRowSchema = z.object({
  entryId: z.string().describe('The audit entry id.'),
  action: z.string().describe('What was done, in the past tense.'),
  actor: z.string().describe('Who did it.'),
  agency: z.enum(['human', 'agent', 'system']),
  at: z.string().describe('When, as an ISO 8601 timestamp.'),
  integrity: z.enum(['mutable', 'pending', 'sealed', 'superseded']).describe('mutable: can still change. pending: waiting to be sealed. sealed: immutable. superseded: replaced by a later entry, kept for the record.'),
  hash: z.string().optional().describe('Content hash of a sealed entry.'),
});

export type AuditLogRowProps = z.input<typeof auditLogRowSchema> & { className?: string };

const ICON = { mutable: Pencil, pending: Clock, sealed: Lock, superseded: History } as const;
const TONE = { mutable: 'text-integrity-mutable', pending: 'text-integrity-pending', sealed: 'text-integrity-sealed', superseded: 'text-integrity-superseded' } as const;
const WORD = { mutable: 'Editable', pending: 'Sealing', sealed: 'Sealed', superseded: 'Superseded' } as const;
const AGENCY = { human: 'bg-agency-human', agent: 'bg-agency-agent', system: 'bg-agency-system' } as const;
const AGENCY_WORD = { human: 'Human', agent: 'Agent', system: 'System' } as const;

/** One line of an audit log. Whether the record can still change is always stated in words. */
export function AuditLogRow({ entryId, action, actor, agency, at, integrity, hash, className }: AuditLogRowProps) {
  const Icon = ICON[integrity];
  const superseded = integrity === 'superseded';
  return (
    <div
      data-ds="audit-log-row"
      data-state={integrity}
      className={cx('flex min-h-row flex-wrap items-center gap-x-md gap-y-xs rounded-inset border border-border-subtle px-md py-xs', integrity === 'sealed' ? 'bg-surface-subtle' : 'bg-surface-raised', className)}
    >
      <span className="inline-flex items-center gap-xs text-label font-medium text-text-primary">
        <Icon aria-hidden="true" className={cx('size-icon', TONE[integrity])} />
        {WORD[integrity]}
      </span>
      <span className="font-mono text-data text-text-secondary">{entryId}</span>
      <span className={cx('text-body', superseded ? 'text-text-muted line-through' : 'text-text-primary')}>{action}</span>
      <span className="inline-flex items-center gap-xs text-label text-text-secondary">
        <span aria-hidden="true" className={cx('size-sm rounded-pill', AGENCY[agency])} />
        {AGENCY_WORD[agency]}: {actor}
      </span>
      <time dateTime={at} className="font-mono text-data text-text-secondary">
        {at}
      </time>
      {hash && <span className="font-mono text-data text-text-muted">hash {hash}</span>}
      {integrity === 'sealed' && <span className="sr-only">This entry cannot be edited.</span>}
    </div>
  );
}
