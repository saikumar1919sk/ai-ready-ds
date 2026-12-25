import * as React from 'react';
import { z } from 'zod';
import { Button } from '../components/button';
import { FormField } from '../components/form-field';
import { Textarea } from '../components/textarea';
import { cx } from '../lib/cx';
import { AuditLogRow, auditLogRowSchema } from './audit-log-row';
import { CitationChip, citationChipSchema } from './citation-chip';
import { ConfidenceBadge } from './confidence-badge';
import { ExecutionTrace, traceStepSchema } from './execution-trace';
import { QuarantinedContent, quarantinedContentSchema } from './quarantined-content';

export const approvalWorkbenchSchema = z.object({
  itemId: z.string().describe('The id of the thing being decided, for example a dispute number. Rendered with title as the workbench\'s own <h2>.'),
  title: z.string().describe('What the agent proposes, including the amount. Rendered with itemId as the <h2>; do not repeat it above the workbench.'),
  subtitle: z.string().optional().describe('One line under the heading.'),
  confidence: z.number().min(0).max(1).describe('The raw model score. Rendered as a ConfidenceBadge in the header; do not add another.'),
  citations: z.array(citationChipSchema).default([]).describe('Rendered as a list of CitationChip, labelled "Sources".'),
  quarantined: z.array(quarantinedContentSchema).default([]).describe('Untrusted content the agent set aside while working. Each item is rendered as a QuarantinedContent block, collapsed.'),
  steps: z.array(traceStepSchema).describe('Rendered as an ExecutionTrace. When the decision is made, change the step that was pending to done or failed.'),
  audit: auditLogRowSchema.optional().describe('The audit entry for this decision, once one exists. Rendered as an AuditLogRow under the reviewer note. This is where the entry is shown: do not also put it in another list on the same screen.'),
  decision: z.enum(['pending', 'approved', 'rejected']).default('pending').describe('approved or rejected: the decision bar shows the outcome in a role="status" message in place of the buttons, and the reviewer note becomes read-only (an empty note is not shown).'),
  permission: z.enum(['allowed', 'denied']).default('allowed').describe('denied: the reviewer may not approve. Only the approve button is disabled; Reject and Request review stay available.'),
  permissionReason: z.string().optional().describe('Why the reviewer may not approve. Shown once, in the decision bar, and linked to the approve button. Do not repeat it on the screen.'),
  approveLabel: z.string().default('Approve'),
  note: z.string().optional().describe('The reviewer note, when the screen controls it. The workbench renders the field itself, a Textarea labelled "Reviewer note". Pass it together with onNoteChange. Leave it out and the workbench keeps the note itself.'),
  defaultNote: z.string().default('').describe('The starting text of the reviewer note when the workbench keeps it itself. Ignored when note is passed.'),
});

export type ApprovalWorkbenchProps = z.input<typeof approvalWorkbenchSchema> & {
  onApprove?: (note: string) => void;
  onReject?: (note: string) => void;
  onRequestReview?: (note: string) => void | Promise<void>;
  onNoteChange?: (note: string) => void;
  className?: string;
};

const OUTCOME = { approved: 'Approved. The decision is recorded in the audit log.', rejected: 'Rejected. The decision is recorded in the audit log.' } as const;
const REVIEW_REQUESTED = 'Review requested. Change the note to request another.';
const NO_REASON = 'You do not have permission to approve this.';

/**
 * Where a person decides on one agent proposal. Evidence and the reviewer note sit on a solid card;
 * the decision bar is a frosted glass toolbar below that card. It scrolls with the card and never floats over it:
 * a bar pinned to the window would hide the evidence, the note or the focused control on any window shorter than the card.
 */
export function ApprovalWorkbench({ itemId, title, subtitle, confidence, citations = [], quarantined = [], steps, audit, decision = 'pending', permission = 'allowed', permissionReason, approveLabel = 'Approve', note, defaultNote = '', onApprove, onReject, onRequestReview, onNoteChange, className }: ApprovalWorkbenchProps) {
  const headingId = React.useId();
  const reasonId = React.useId();
  const [ownNote, setOwnNote] = React.useState(defaultNote);
  const noteText = note ?? ownNote;
  // The item a review was requested for. Held by item, so the next proposal shown in the same workbench starts clean.
  // It is cleared when the reviewer edits the note: the same request cannot be sent twice, and a changed note is a new one.
  const [requestedFor, setRequestedFor] = React.useState<string | null>(null);
  const [requesting, setRequesting] = React.useState(false);
  const reviewRequested = requestedFor === itemId;
  const noteRef = React.useRef<HTMLTextAreaElement>(null);
  const reviewRef = React.useRef<HTMLButtonElement>(null);

  const confirmReview = () => {
    // The button is about to be disabled. If focus is on it, move it to the note, so a keyboard user keeps their place.
    if (document.activeElement === reviewRef.current) noteRef.current?.focus();
    setRequestedFor(itemId);
  };
  const requestReview = () => {
    if (!onRequestReview || requesting) return;
    const result = onRequestReview(noteText);
    if (!(result instanceof Promise)) return confirmReview();
    // The screen is saving the request. Confirm only once it has; if it fails, say nothing and let the reviewer try again.
    setRequesting(true);
    result.then(confirmReview, () => undefined).finally(() => setRequesting(false));
  };
  const pending = decision === 'pending';
  const denied = permission === 'denied';
  const state = [decision, denied && 'permission-denied'].filter(Boolean).join(' ');
  return (
    <article data-ds="approval-workbench" data-state={state} aria-labelledby={headingId} className={cx('flex flex-col gap-lg', className)}>
      <div className="flex flex-col gap-lg rounded-surface border border-border-subtle bg-surface-raised p-xl">
        <header className="flex flex-wrap items-start gap-md">
          <div className="flex min-w-0 flex-1 flex-col gap-xs">
            <h2 id={headingId} className="text-heading-section font-semibold text-text-primary">
              <span className="font-mono text-data text-text-secondary">{itemId}</span> {title}
            </h2>
            {subtitle && <p className="text-label text-text-secondary">{subtitle}</p>}
          </div>
          <ConfidenceBadge value={confidence} />
        </header>
        {citations.length > 0 && (
          <ul aria-label="Sources" className="flex flex-wrap gap-sm">
            {citations.map((c) => (
              <li key={c.index} className="max-w-full">
                <CitationChip {...c} />
              </li>
            ))}
          </ul>
        )}
        {quarantined.map((q) => (
          <QuarantinedContent key={q.detectedAt + q.source} {...q} />
        ))}
        <ExecutionTrace label="How the agent reached this proposal" steps={steps} />
        {/* Once decided, the note is part of the record: it stays readable but can no longer change. An empty one is not shown. */}
        {(pending || noteText !== '') && (
          <FormField label="Reviewer note" hint="Saved with your decision in the audit log.">
            {(control) => (
              <Textarea
                {...control}
                ref={noteRef}
                readOnly={!pending}
                value={noteText}
                onChange={(e) => {
                  setRequestedFor(null);
                  if (note === undefined) setOwnNote(e.target.value);
                  onNoteChange?.(e.target.value);
                }}
              />
            )}
          </FormField>
        )}
        {audit && <AuditLogRow {...audit} />}
      </div>
      <footer className="flex flex-wrap items-center gap-sm rounded-glass border border-border-glass bg-surface-glass px-lg py-md shadow-glass backdrop-blur-glass">
        {pending ? (
          <>
            <div className="flex min-w-0 flex-1 flex-col">
              {denied ? (
                <p id={reasonId} className="text-label text-text-primary">
                  {permissionReason ?? NO_REASON}
                </p>
              ) : (
                <p className="text-label text-text-secondary">Your decision is recorded in the audit log.</p>
              )}
              {/* Always in the DOM, empty until a review is requested, so that the confirmation is announced when it appears. */}
              <p role="status" className="text-label font-medium text-text-primary">
                {reviewRequested ? REVIEW_REQUESTED : ''}
              </p>
            </div>
            {/* Without a handler there is nothing to request, so the action is not offered. */}
            {onRequestReview && (
              <Button ref={reviewRef} variant="ghost" loading={requesting} disabled={reviewRequested} onClick={requestReview}>
                Request review
              </Button>
            )}
            <Button onClick={() => onReject?.(noteText)}>Reject</Button>
            <Button variant="primary" permission={permission} aria-describedby={denied ? reasonId : undefined} onClick={() => onApprove?.(noteText)}>
              {approveLabel}
            </Button>
          </>
        ) : (
          <p role="status" className="text-label font-medium text-text-primary">
            {OUTCOME[decision]}
          </p>
        )}
      </footer>
    </article>
  );
}
