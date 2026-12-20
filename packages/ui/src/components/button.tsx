import * as React from 'react';
import { Loader2, Lock } from 'lucide-react';
import { z } from 'zod';
import { cx } from '../lib/cx';

export const buttonSchema = z.object({
  variant: z.enum(['primary', 'secondary', 'ghost']).default('secondary').describe('Visual weight. One primary button per view.'),
  size: z.enum(['sm', 'md']).default('md'),
  loading: z.boolean().default(false).describe('Shows a spinner, sets aria-busy and blocks activation. The label stays readable.'),
  disabled: z.boolean().default(false),
  permission: z.enum(['allowed', 'denied']).default('allowed').describe('denied: the user may see the action but not perform it.'),
  permissionReason: z.string().optional().describe('Announced to assistive technology when permission is denied. Not shown on screen. Leave it out when aria-describedby points at a visible reason.'),
});

export type ButtonProps = z.input<typeof buttonSchema> &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'disabled'>;

const VARIANT = {
  primary: 'bg-interactive-primary text-text-on-primary hover:bg-interactive-primary-hover',
  secondary: 'border border-border-subtle bg-surface-raised text-text-primary hover:bg-surface-subtle',
  ghost: 'text-text-primary hover:bg-surface-tint',
} as const;
const SIZE = { sm: 'h-control-sm px-md text-label', md: 'h-control px-lg text-body' } as const;

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', loading = false, disabled = false, permission = 'allowed', permissionReason, className, children, onClick, type = 'button', ...rest },
  ref,
) {
  const denied = permission === 'denied';
  const blocked = disabled || loading || denied;
  const reasonId = React.useId();
  // The reason is said once: when the caller points at a visible reason, the button does not add its own copy.
  const describedBy = rest['aria-describedby'];
  const ownReason = denied && !describedBy;
  const state = denied ? 'permission-denied' : loading ? 'loading' : disabled ? 'disabled' : 'default';
  return (
    <button
      ref={ref}
      type={type}
      data-ds="button"
      data-state={state}
      data-variant={variant}
      // A denied or loading button stays focusable so the reason can be read; a disabled one does not.
      disabled={disabled && !denied && !loading}
      aria-disabled={blocked || undefined}
      aria-busy={loading || undefined}
      onClick={blocked ? (e) => e.preventDefault() : onClick}
      className={cx(
        'inline-flex select-none items-center justify-center gap-sm whitespace-nowrap rounded-control font-medium transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus active:translate-y-px',
        SIZE[size],
        blocked ? 'cursor-not-allowed border border-border-subtle bg-surface-subtle text-text-muted' : VARIANT[variant],
        className,
      )}
      {...rest}
      aria-describedby={ownReason ? reasonId : describedBy}
    >
      {loading && <Loader2 aria-hidden="true" className="size-icon animate-spin motion-reduce:animate-none" />}
      {denied && <Lock aria-hidden="true" className="size-icon" />}
      {children}
      {ownReason && (
        <span id={reasonId} className="sr-only">
          {permissionReason ?? 'You do not have permission to do this.'}
        </span>
      )}
    </button>
  );
});
