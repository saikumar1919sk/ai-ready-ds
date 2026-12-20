import * as React from 'react';
import { Check, Minus } from 'lucide-react';
import { z } from 'zod';
import { cx } from '../lib/cx';

export const checkboxSchema = z.object({
  checked: z.boolean().optional().describe('Controlled value. Omit to let the checkbox manage itself.'),
  defaultChecked: z.boolean().optional(),
  indeterminate: z.boolean().default(false).describe('Some, but not all, of the items it controls are selected.'),
  disabled: z.boolean().default(false),
  invalid: z.boolean().default(false),
});

export type CheckboxProps = z.input<typeof checkboxSchema> &
  Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'checked' | 'defaultChecked' | 'disabled'>;

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { checked, defaultChecked, indeterminate = false, disabled = false, invalid = false, className, onChange, ...rest },
  ref,
) {
  const inner = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(ref, () => inner.current as HTMLInputElement);
  const [on, setOn] = React.useState(checked ?? defaultChecked ?? false);
  React.useEffect(() => {
    if (checked !== undefined) setOn(checked);
  }, [checked]);
  React.useEffect(() => {
    if (inner.current) inner.current.indeterminate = indeterminate;
  }, [indeterminate]);

  const state = [indeterminate ? 'indeterminate' : on ? 'checked' : 'unchecked', disabled && 'disabled', invalid && 'invalid'].filter(Boolean).join(' ');
  const filled = on || indeterminate;
  return (
    <span data-ds="checkbox" data-state={state} className="relative inline-flex size-icon shrink-0 items-center justify-center">
      <input
        ref={inner}
        type="checkbox"
        checked={checked}
        defaultChecked={checked === undefined ? defaultChecked : undefined}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        onChange={(e) => {
          setOn(e.target.checked);
          onChange?.(e);
        }}
        className={cx(
          'peer size-icon appearance-none rounded-mark border transition-colors',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus',
          disabled ? 'cursor-not-allowed bg-surface-subtle' : 'hover:border-border-strong',
          filled && !disabled ? 'border-interactive-primary bg-interactive-primary' : invalid ? 'border-status-danger' : 'border-border-control',
          !filled && !disabled && 'bg-surface-raised',
          className,
        )}
        {...rest}
      />
      {indeterminate ? (
        <Minus aria-hidden="true" strokeWidth={3} className={cx('pointer-events-none absolute size-sm', disabled ? 'text-text-muted' : 'text-text-on-primary')} />
      ) : on ? (
        <Check aria-hidden="true" strokeWidth={3} className={cx('pointer-events-none absolute size-sm', disabled ? 'text-text-muted' : 'text-text-on-primary')} />
      ) : null}
    </span>
  );
});
