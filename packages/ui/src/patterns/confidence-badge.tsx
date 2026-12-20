import * as React from 'react';
import { z } from 'zod';
import { numberTokens } from '@ai-ready-ds/tokens/values';
import { cx } from '../lib/cx';

export const confidenceBadgeSchema = z.object({
  value: z.number().min(0).max(1).describe('Model confidence from 0 to 1.'),
  showValue: z.boolean().default(true).describe('Show the number next to the word.'),
});

export type ConfidenceBadgeProps = z.input<typeof confidenceBadgeSchema> & React.HTMLAttributes<HTMLSpanElement>;

export type ConfidenceLevel = 'high' | 'medium' | 'low';

/** The thresholds live in tokens so the interface and the approval policy agree. */
export function confidenceLevel(value: number): ConfidenceLevel {
  if (value >= numberTokens['confidence.threshold-high']) return 'high';
  if (value >= numberTokens['confidence.threshold-medium']) return 'medium';
  return 'low';
}

const WORD = { high: 'High confidence', medium: 'Medium confidence', low: 'Low confidence' } as const;
const BAR = { high: 'bg-confidence-high', medium: 'bg-confidence-medium', low: 'bg-confidence-low' } as const;
const FILLED = { high: 3, medium: 2, low: 1 } as const;

/** Shows how certain the model is: a word, a three-step meter and the number. Never colour alone. */
export function ConfidenceBadge({ value, showValue = true, className, ...rest }: ConfidenceBadgeProps) {
  const level = confidenceLevel(value);
  return (
    <span
      data-ds="confidence-badge"
      data-state={level}
      className={cx('inline-flex h-control-sm items-center gap-sm whitespace-nowrap rounded-pill border border-border-subtle bg-surface-subtle px-md text-label text-text-primary', className)}
      {...rest}
    >
      <span aria-hidden="true" className="inline-flex items-end gap-px">
        {[0, 1, 2].map((i) => (
          <span key={i} className={cx('w-xs rounded-pill', i === 0 ? 'h-xs' : i === 1 ? 'h-sm' : 'h-md', i < FILLED[level] ? BAR[level] : 'bg-border-subtle')} />
        ))}
      </span>
      {WORD[level]}
      {showValue && <span className="font-mono text-data text-text-secondary">{value.toFixed(2)}</span>}
    </span>
  );
}
