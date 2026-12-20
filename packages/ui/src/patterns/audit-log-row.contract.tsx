import { defineContract } from '../lib/contract';
import { AuditLogRow, auditLogRowSchema } from './audit-log-row';

const base = { entryId: 'A-991203', action: 'Approved partial credit of $1,240.00', actor: 'a.khan@acme.io', agency: 'human' as const, at: '2026-12-20T14:06:41Z' };

export const auditLogRowContract = defineContract({
  name: 'audit-log-row',
  title: 'Audit log row',
  kind: 'pattern',
  description: 'One line of an audit log. Shows who acted and whether the record can still change.',
  files: ['patterns/audit-log-row.tsx'],
  component: AuditLogRow,
  props: auditLogRowSchema,
  className: true,
  requiredStates: ['mutable', 'pending', 'sealed', 'superseded'],
  tokens: ['surface.raised', 'surface.subtle', 'border.subtle', 'text.primary', 'text.secondary', 'text.muted', 'integrity.mutable', 'integrity.pending', 'integrity.sealed', 'integrity.superseded', 'agency.human', 'agency.agent', 'agency.system', 'radius.inset', 'radius.pill'],
  surface: 'solid',
  a11y: { role: 'none', keyboard: [], announcements: ['The integrity state is read first, as a word.', 'The time is read as formatted, in UTC; the <time> element keeps the raw timestamp in dateTime.', 'A note is read after the entry, introduced by the word "Note".', 'A sealed entry adds "This entry cannot be edited."'] },
  usage: {
    use: ['Use for every recorded decision by a human, an agent or the system.', 'Keep superseded entries visible, struck through.', 'Pass the reviewer note from the decision callback as note.', 'Pass at as the raw ISO 8601 timestamp; the row formats it.', 'In a "recent" list, show the newest entries and link to the full log.'],
    never: ['Never offer edit controls on a sealed or superseded row.', 'Never append the reviewer note to action.', 'Never format at yourself before passing it.', 'Never leave sealed or superseded entries out of the full log.', 'Never show integrity with an icon alone.', 'Never place audit rows on glass.'],
  },
  dependencies: ['lucide-react', 'zod'],
  fixtures: {
    mutable: () => <AuditLogRow {...base} entryId="A-991204" action="Drafted rejection note" integrity="mutable" />,
    pending: () => <AuditLogRow {...base} integrity="pending" note="Clause 7.2 applies. Checked against the November uptime report." />,
    sealed: () => <AuditLogRow {...base} integrity="sealed" hash="9c2e…b4f1" />,
    superseded: () => <AuditLogRow {...base} entryId="A-991198" action="Proposed full refund of $12,480.00" actor="svc-finops-agent" agency="agent" integrity="superseded" />,
  },
});
