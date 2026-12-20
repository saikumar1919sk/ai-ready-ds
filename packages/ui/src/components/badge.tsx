import * as React from 'react';
import { z } from 'zod';
import { cx } from '../lib/cx';

export const badgeSchema = z.object({
  tone: z.enum(['neutral', 'accent', 'info', 'success', 'warning', 'danger']).default('neutral').describe('The meaning of the dot. The label carries the same meaning in words.'),
});

export type BadgeProps = z.input<typeof badgeSchema> & React.HTMLAttributes<HTMLSpanElement>;

const DOT = {
  neutral: 'bg-border-control',
  accent: 'bg-interactive-accent',
  info: 'bg-status-info',
  success: 'bg-status-success',
  warning: 'bg-status-warning',
  danger: 'bg-status-danger',
} as const;

/** A short status label. The dot is decoration; the text is the meaning. */
export function Badge({ tone = 'neutral', className, children, ...rest }: BadgeProps) {
  return (
    <span
      data-ds="badge"
      data-state="default"
      data-tone={tone}
      className={cx('inline-flex h-control-sm items-center gap-sm whitespace-nowrap rounded-pill border border-border-subtle bg-surface-subtle px-md text-label text-text-primary', className)}
      {...rest}
    >
      <span aria-hidden="true" className={cx('size-sm rounded-pill', DOT[tone])} />
      {children}
    </span>
  );
}
