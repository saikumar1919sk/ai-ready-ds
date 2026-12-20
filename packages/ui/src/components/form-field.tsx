import * as React from 'react';
import { z } from 'zod';
import { cx } from '../lib/cx';

export const formFieldSchema = z.object({
  label: z.string().describe('The visible label. Always required.'),
  hint: z.string().optional().describe('Help text shown under the label.'),
  error: z.string().optional().describe('When set, the field is invalid and this message is announced.'),
  required: z.boolean().default(false),
  disabled: z.boolean().default(false),
});

/** Props to spread onto the control so it is wired to the label, hint and error. */
export interface FieldControlProps {
  id: string;
  'aria-describedby': string | undefined;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
}

export type FormFieldProps = z.input<typeof formFieldSchema> & {
  className?: string;
  children: (control: FieldControlProps) => React.ReactNode;
};

/** Gives one control its label, hint and error, and links them for assistive technology. */
export function FormField({ label, hint, error, required = false, disabled = false, className, children }: FormFieldProps) {
  const id = React.useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const state = [error ? 'invalid' : 'default', required && 'required', disabled && 'disabled'].filter(Boolean).join(' ');
  return (
    <div data-ds="form-field" data-state={state} className={cx('flex flex-col gap-xs', className)}>
      <label htmlFor={id} className={cx('text-label font-medium', disabled ? 'text-text-muted' : 'text-text-primary')}>
        {label}
        {required && <span className="text-text-secondary"> (required)</span>}
      </label>
      {hint && (
        <p id={hintId} className="text-label text-text-secondary">
          {hint}
        </p>
      )}
      {children({ id, 'aria-describedby': [hintId, errorId].filter(Boolean).join(' ') || undefined, invalid: Boolean(error), required, disabled })}
      {error && (
        <p id={errorId} role="alert" className="text-label text-status-danger">
          {error}
        </p>
      )}
    </div>
  );
}
