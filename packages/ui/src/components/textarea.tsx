import * as React from 'react';
import { z } from 'zod';
import { cx } from '../lib/cx';

export const textareaSchema = z.object({
  size: z.enum(['sm', 'md']).default('md'),
  invalid: z.boolean().default(false).describe('Sets aria-invalid and the danger border. Pair with an error message through FormField.'),
  disabled: z.boolean().default(false),
  readOnly: z.boolean().default(false).describe('The value can be read and copied but not changed.'),
});

export type TextareaProps = z.input<typeof textareaSchema> &
  Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'disabled' | 'readOnly'>;

const SIZE = { sm: 'min-h-control-sm px-sm py-xs text-label', md: 'min-h-control px-md py-sm text-body' } as const;

/** A multi-line text field for notes and comments. Three rows tall unless `rows` says otherwise. */
export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { size = 'md', invalid = false, disabled = false, readOnly = false, className, rows = 3, ...rest },
  ref,
) {
  const state = disabled ? 'disabled' : readOnly ? 'read-only' : invalid ? 'invalid' : 'default';
  return (
    <textarea
      ref={ref}
      rows={rows}
      data-ds="textarea"
      data-state={state}
      disabled={disabled}
      readOnly={readOnly}
      aria-invalid={invalid || undefined}
      className={cx(
        'block w-full resize-y rounded-control border text-text-primary placeholder:text-text-muted transition-colors',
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
