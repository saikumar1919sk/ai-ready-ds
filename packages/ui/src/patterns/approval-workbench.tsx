import * as React from 'react';
import { z } from 'zod';
import { Button } from '../components/button';
import { cx } from '../lib/cx';
import { AuditLogRow, auditLogRowSchema } from './audit-log-row';
import { CitationChip, citationChipSchema } from './citation-chip';
import { ConfidenceBadge } from './confidence-badge';
import { ExecutionTrace, traceStepSchema } from './execution-trace';
import { QuarantinedContent, quarantinedContentSchema } from './quarantined-content';

export const approvalWorkbenchSchema = z.object({
  itemId: z.string().describe('The id of the thing being decided, for example a dispute number.'),
  title: z.string().describe('What the agent proposes, including the amount.'),
  subtitle: z.string().optional(),
  confidence: z.number().min(0).max(1),
  citations: z.array(citationChipSchema).default([]),
  quarantined: z.array(quarantinedContentSchema).default([]).describe('Untrusted content the agent set aside while working.'),
  steps: z.array(traceStepSchema),
  audit: auditLogRowSchema.optional().describe('The audit entry for this decision, once one exists.'),
  decision: z.enum(['pending', 'approved', 'rejected']).default('pending'),
  permission: z.enum(['allowed', 'denied']).default('allowed'),
  permissionReason: z.string().optional(),
  approveLabel: z.string().default('Approve'),
});

export type ApprovalWorkbenchProps = z.input<typeof approvalWorkbenchSchema> & {
  onApprove?: () => void;
  onReject?: () => void;
  onRequestReview?: () => void;
  className?: string;
};

const OUTCOME = { approved: 'Approved. The decision is recorded in the audit log.', rejected: 'Rejected. The decision is recorded in the audit log.' } as const;

/**
 * Where a person decides on one agent proposal. Evidence sits on a solid card;
 * the decision bar is frosted glass because it floats above the evidence.
 */
export function ApprovalWorkbench({ itemId, title, subtitle, confidence, citations = [], quarantined = [], steps, audit, decision = 'pending', permission = 'allowed', permissionReason, approveLabel = 'Approve', onApprove, onReject, onRequestReview, className }: ApprovalWorkbenchProps) {
  const headingId = React.useId();
  const state = [decision, permission === 'denied' && 'permission-denied'].filter(Boolean).join(' ');
  return (
    <article data-ds="approval-workbench" data-state={state} aria-labelledby={headingId} className={cx('flex flex-col gap-lg', className)}>
      <div className="flex flex-col gap-lg rounded-surface border border-border-subtle bg-surface-raised p-xl">
        <header className="flex flex-wrap items-start gap-md">
          <div className="flex min-w-0 flex-1 flex-col gap-xs">
            <h2 id={headingId} className="text-lg font-medium text-text-primary">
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
        {audit && <AuditLogRow {...audit} />}
      </div>
      <footer className="sticky bottom-lg flex flex-wrap items-center gap-sm rounded-glass border border-border-glass bg-surface-glass px-lg py-md shadow-glass backdrop-blur-glass">
        {decision === 'pending' ? (
          <>
            <p className="min-w-0 flex-1 text-label text-text-secondary">Your decision is recorded in the audit log.</p>
            <Button variant="ghost" onClick={onRequestReview}>
              Request review
            </Button>
            <Button permission={permission} permissionReason={permissionReason} onClick={onReject}>
              Reject
            </Button>
            <Button variant="primary" permission={permission} permissionReason={permissionReason} onClick={onApprove}>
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
