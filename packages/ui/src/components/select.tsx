import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { z } from 'zod';
import { cx } from '../lib/cx';

export const selectSchema = z.object({
  size: z.enum(['sm', 'md']).default('md'),
  invalid: z.boolean().default(false),
  disabled: z.boolean().default(false),
  placeholder: z.string().optional().describe('Shown as a disabled first option when nothing is chosen.'),
  options: z.array(z.object({ value: z.string(), label: z.string(), disabled: z.boolean().optional() })).describe('The choices, in display order.'),
});

export type SelectProps = z.input<typeof selectSchema> &
  Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size' | 'disabled' | 'children'>;

const SIZE = { sm: 'h-control-sm pl-sm pr-xl text-label', md: 'h-control pl-md pr-2xl text-body' } as const;

/** A native select, so it works with every keyboard, screen reader and mobile picker. */
export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { size = 'md', invalid = false, disabled = false, placeholder, options, className, ...rest },
  ref,
) {
  const state = disabled ? 'disabled' : invalid ? 'invalid' : 'default';
  return (
    <span className="relative inline-flex w-full items-center">
      <select
        ref={ref}
        data-ds="select"
        data-state={state}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        className={cx(
          'w-full appearance-none rounded-control border text-text-primary transition-colors',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus',
          SIZE[size],
          disabled ? 'cursor-not-allowed bg-surface-subtle text-text-muted' : 'bg-surface-raised hover:border-border-strong',
          invalid ? 'border-status-danger' : 'border-border-control',
          className,
        )}
        {...rest}
      >
        {placeholder !== undefined && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-sm size-icon text-text-secondary" />
    </span>
  );
});
