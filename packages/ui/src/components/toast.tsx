import * as React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { z } from 'zod';
import { cx } from '../lib/cx';

export const toastSchema = z.object({
  tone: z.enum(['info', 'success', 'warning', 'danger']).default('info'),
  title: z.string().describe('What happened, using the same verb as the action that caused it.'),
  description: z.string().optional(),
  dismissible: z.boolean().default(true),
});

export type ToastProps = z.input<typeof toastSchema> & {
  onDismiss?: () => void;
  /** One follow-up action, such as Undo. */
  action?: React.ReactNode;
  className?: string;
};

const ICON = { info: Info, success: CheckCircle2, warning: AlertTriangle, danger: XCircle } as const;
const TONE = { info: 'text-status-info', success: 'text-status-success', warning: 'text-status-warning', danger: 'text-status-danger' } as const;

/** A brief message about something that just happened. Frosted glass, because it floats above the page. */
export function Toast({ tone = 'info', title, description, dismissible = true, onDismiss, action, className }: ToastProps) {
  const Icon = ICON[tone];
  const urgent = tone === 'warning' || tone === 'danger';
  return (
    <div
      data-ds="toast"
      data-state={dismissible ? 'default dismissible' : 'default'}
      data-tone={tone}
      role={urgent ? 'alert' : 'status'}
      className={cx('flex w-full max-w-prose items-start gap-md rounded-glass border border-border-glass bg-surface-glass p-lg shadow-glass backdrop-blur-glass', className)}
    >
      <Icon aria-hidden="true" className={cx('size-icon shrink-0', TONE[tone])} />
      <div className="flex min-w-0 flex-1 flex-col gap-xs">
        <p className="text-body font-medium text-text-primary">{title}</p>
        {description && <p className="text-label text-text-secondary">{description}</p>}
        {action && <div className="pt-xs">{action}</div>}
      </div>
      {dismissible && (
        <button
          type="button"
          aria-label="Dismiss"
          onClick={onDismiss}
          className="inline-flex size-control-sm shrink-0 items-center justify-center rounded-control text-text-secondary hover:bg-surface-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus"
        >
          <X aria-hidden="true" className="size-icon" />
        </button>
      )}
    </div>
  );
}
