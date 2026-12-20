import * as React from 'react';
import { z } from 'zod';
import { cx } from '../lib/cx';

export const emptyStateSchema = z.object({
  title: z.string().describe('What is empty, in plain words.'),
  description: z.string().optional().describe('Why it is empty and what to do next.'),
});

export type EmptyStateProps = z.input<typeof emptyStateSchema> & {
  /** One action that fills the empty space, normally a Button. */
  action?: React.ReactNode;
  className?: string;
};

/** Shown where content would be. Says what is missing and offers the next step. */
export function EmptyState({ title, description, action, className }: EmptyStateProps) {
  return (
    <div data-ds="empty-state" data-state={action ? 'with-action' : 'default'} className={cx('flex flex-col items-start gap-sm rounded-surface border border-dashed border-border-control bg-surface-raised p-xl', className)}>
      <p className="text-body font-medium text-text-primary">{title}</p>
      {description && <p className="max-w-prose text-body text-text-secondary">{description}</p>}
      {action && <div className="pt-sm">{action}</div>}
    </div>
  );
}
