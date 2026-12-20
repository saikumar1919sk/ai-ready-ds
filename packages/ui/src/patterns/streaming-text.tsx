import * as React from 'react';
import { z } from 'zod';
import { cx } from '../lib/cx';

export const streamingTextSchema = z.object({
  text: z.string().describe('The text received so far.'),
  status: z.enum(['streaming', 'complete', 'interrupted']).default('complete'),
  label: z.string().default('Agent response').describe('Names the region for assistive technology.'),
});

export type StreamingTextProps = z.input<typeof streamingTextSchema> & { className?: string };

/**
 * Model output that arrives over time. Screen readers hear it once it settles, not token by token,
 * and the caret stops moving when the user prefers reduced motion.
 */
export function StreamingText({ text, status = 'complete', label = 'Agent response', className }: StreamingTextProps) {
  return (
    <div data-ds="streaming-text" data-state={status} role="group" aria-label={label} className={cx('flex flex-col gap-xs', className)}>
      {/* aria-busy holds announcements until the stream ends, then the full text is read once. */}
      <p aria-live="polite" aria-busy={status === 'streaming' || undefined} className="whitespace-pre-wrap text-body text-text-primary">
        {text}
        {status === 'streaming' && <span aria-hidden="true" className="ml-xs inline-block h-md w-xs animate-pulse rounded-pill bg-interactive-accent align-middle motion-reduce:animate-none" />}
      </p>
      {status === 'streaming' && <p className="sr-only">The agent is still writing.</p>}
      {status === 'interrupted' && (
        <p role="status" className="text-label text-status-warning">
          Stopped before finishing. What you see is incomplete.
        </p>
      )}
    </div>
  );
}
