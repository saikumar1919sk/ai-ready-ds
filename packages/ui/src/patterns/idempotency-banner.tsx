import * as React from 'react';
import { AlertOctagon, CheckCircle2, Copy, RefreshCw } from 'lucide-react';
import { z } from 'zod';
import { cx } from '../lib/cx';

export const idempotencyBannerSchema = z.object({
  status: z
    .enum(['duplicate-detected', 'reconciling', 'reconciled', 'conflict'])
    .describe(
      'duplicate-detected: the same request arrived again and was not repeated; it does not yet say the first one went through. reconciling: the outcome is being confirmed. reconciled: confirmed, applied exactly once. Use this one for "already applied". conflict: two different outcomes exist and a person must decide.',
    ),
  idempotencyKey: z.string(),
  attempts: z.number().int().min(1).describe('How many times the request was received.'),
  operation: z.string().optional().describe('What the request does, as a lower-case noun: "credit", "charge", "refund", "payout". The banner then says "The credit was not applied twice." Without it: "Nothing was applied twice."'),
  detail: z.string().optional(),
});

export type IdempotencyBannerProps = z.input<typeof idempotencyBannerSchema> & {
  /** One action, for example a Button that opens the two outcomes. Required for conflict. */
  action?: React.ReactNode;
  className?: string;
};

const ICON = { 'duplicate-detected': Copy, reconciling: RefreshCw, reconciled: CheckCircle2, conflict: AlertOctagon } as const;
const TONE = { 'duplicate-detected': 'text-status-info', reconciling: 'text-integrity-pending', reconciled: 'text-status-success', conflict: 'text-status-danger' } as const;
const TITLE = {
  'duplicate-detected': 'This request was already received',
  reconciling: 'Confirming that it was applied once',
  reconciled: 'Applied once',
  conflict: 'Two different outcomes need a decision',
} as const;

/** Tells the reviewer that a retried operation was, or was not, applied exactly once. */
export function IdempotencyBanner({ status, idempotencyKey, attempts, operation, detail, action, className }: IdempotencyBannerProps) {
  const Icon = ICON[status];
  return (
    <div
      data-ds="idempotency-banner"
      data-state={status}
      role={status === 'conflict' ? 'alert' : 'status'}
      className={cx('flex items-start gap-md rounded-surface border border-border-subtle bg-surface-raised p-lg', className)}
    >
      <Icon aria-hidden="true" className={cx('size-icon shrink-0', TONE[status], status === 'reconciling' && 'animate-spin motion-reduce:animate-none')} />
      <div className="flex min-w-0 flex-1 flex-col gap-xs">
        <p className="text-body font-medium text-text-primary">{TITLE[status]}</p>
        <p className="text-label text-text-secondary">
          Received {attempts} {attempts === 1 ? 'time' : 'times'} with key <span className="font-mono text-data text-text-primary">{idempotencyKey}</span>. {operation ? `The ${operation} was not applied twice.` : 'Nothing was applied twice.'}
        </p>
        {detail && <p className="text-label text-text-secondary">{detail}</p>}
        {action && <div className="pt-xs">{action}</div>}
      </div>
    </div>
  );
}
