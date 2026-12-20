import * as React from 'react';
import { z } from 'zod';
import { cx } from '../lib/cx';

export const inputSchema = z.object({
  size: z.enum(['sm', 'md']).default('md'),
  invalid: z.boolean().default(false).describe('Sets aria-invalid and the danger border. Pair with an error message through FormField.'),
  disabled: z.boolean().default(false),
  readOnly: z.boolean().default(false).describe('The value can be read and copied but not changed.'),
});

export type InputProps = z.input<typeof inputSchema> &
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'disabled' | 'readOnly'>;

const SIZE = { sm: 'h-control-sm px-sm text-label', md: 'h-control px-md text-body' } as const;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { size = 'md', invalid = false, disabled = false, readOnly = false, className, ...rest },
  ref,
) {
  const state = disabled ? 'disabled' : readOnly ? 'read-only' : invalid ? 'invalid' : 'default';
  return (
    <input
      ref={ref}
      data-ds="input"
      data-state={state}
      disabled={disabled}
      readOnly={readOnly}
      aria-invalid={invalid || undefined}
      className={cx(
        'w-full rounded-control border text-text-primary placeholder:text-text-muted transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus',
        SIZE[size],
        disabled || readOnly ? 'bg-surface-subtle' : 'bg-surface-raised hover:border-border-strong',
        disabled && 'cursor-not-allowed text-text-muted',
        invalid ? 'border-status-danger' : 'border-border-control',
        className,
      )}
      {...rest}
    />
  );
});
