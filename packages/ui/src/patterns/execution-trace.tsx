import * as React from 'react';
import { z } from 'zod';
import { cx } from '../lib/cx';

export const traceStepSchema = z.object({
  id: z.string(),
  time: z.string().describe('Clock time of the step, for example 14:02:03.'),
  name: z.string().describe('The tool or action name.'),
  actor: z.enum(['human', 'agent', 'system']),
  outcome: z.enum(['grounded', 'inferred', 'quarantined', 'pending', 'done', 'failed']),
  detail: z.string().optional(),
  retry: z.number().int().min(1).optional().describe('Which retry this is. Retries are idempotent.'),
});

export const executionTraceSchema = z.object({
  label: z.string().describe('Names the trace for assistive technology.'),
  status: z.enum(['complete', 'running']).default('complete'),
  steps: z.array(traceStepSchema),
});

export type TraceStep = z.input<typeof traceStepSchema>;
export type ExecutionTraceProps = z.input<typeof executionTraceSchema> & { className?: string };

const ACTOR = { human: 'bg-agency-human', agent: 'bg-agency-agent', system: 'bg-agency-system' } as const;
const ACTOR_WORD = { human: 'Human', agent: 'Agent', system: 'System' } as const;
const OUTCOME = {
  grounded: 'bg-trust-grounded',
  inferred: 'bg-trust-inferred',
  // Quarantined is shown in words and a dashed mark. The untrusted colour belongs to QuarantinedContent alone.
  quarantined: 'border border-dashed border-border-control',
  pending: 'bg-integrity-pending',
  done: 'bg-status-success',
  failed: 'bg-status-danger',
} as const;
const OUTCOME_WORD = { grounded: 'Grounded', inferred: 'Inferred', quarantined: 'Quarantined', pending: 'Waiting for approval', done: 'Done', failed: 'Failed' } as const;

/** The ordered steps an agent took, with who acted and how each step ended. */
export function ExecutionTrace({ label, status = 'complete', steps, className }: ExecutionTraceProps) {
  const state = [status, steps.some((s) => s.retry) && 'with-retry', steps.some((s) => s.outcome === 'failed') && 'failed'].filter(Boolean).join(' ');
  return (
    <ol data-ds="execution-trace" data-state={state} aria-label={label} aria-busy={status === 'running' || undefined} className={cx('flex flex-col gap-sm rounded-inset bg-surface-subtle p-md', className)}>
      {steps.map((s) => (
        <li key={s.id} className="flex flex-wrap items-center gap-x-md gap-y-xs">
          <time className="font-mono text-data text-text-muted">{s.time}</time>
          <span className="inline-flex items-center gap-xs text-label text-text-secondary">
            <span aria-hidden="true" className={cx('size-sm rounded-pill', ACTOR[s.actor])} />
            {ACTOR_WORD[s.actor]}
          </span>
          <span className="font-mono text-data text-text-primary">{s.name}</span>
          {s.retry && <span className="text-label text-text-secondary">Retry {s.retry}, idempotent</span>}
          <span className="inline-flex items-center gap-xs text-label text-text-secondary">
            <span aria-hidden="true" className={cx('size-sm rounded-pill', OUTCOME[s.outcome])} />
            {OUTCOME_WORD[s.outcome]}
          </span>
          {s.detail && <span className="basis-full text-label text-text-secondary">{s.detail}</span>}
        </li>
      ))}
      {status === 'running' && (
        <li className="text-label text-text-secondary">
          <span role="status">The agent is still working.</span>
        </li>
      )}
    </ol>
  );
}
