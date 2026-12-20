import * as React from 'react';
import * as RadixTabs from '@radix-ui/react-tabs';
import { z } from 'zod';
import { cx } from '../lib/cx';

export const tabsSchema = z.object({
  label: z.string().describe('Names the set of tabs for assistive technology.'),
  tabs: z.array(z.object({ value: z.string(), label: z.string(), disabled: z.boolean().optional() })),
  value: z.string().optional().describe('Controlled selected tab.'),
  defaultValue: z.string().optional().describe('Initially selected tab. Defaults to the first.'),
});

export type TabsProps = z.input<typeof tabsSchema> & {
  onValueChange?: (value: string) => void;
  /** One panel per tab value. */
  panels: Record<string, React.ReactNode>;
  className?: string;
};

/** Switches between views of the same subject. The tab list is a frosted glass capsule. */
export function Tabs({ label, tabs, value, defaultValue, onValueChange, panels, className }: TabsProps) {
  return (
    <RadixTabs.Root data-ds="tabs" value={value} defaultValue={defaultValue ?? tabs[0]?.value} onValueChange={onValueChange} className={cx('flex flex-col gap-lg', className)}>
      <RadixTabs.List aria-label={label} className="inline-flex w-fit gap-xs rounded-glass border border-border-glass bg-surface-glass p-xs backdrop-blur-glass">
        {tabs.map((t) => (
          <RadixTabs.Trigger
            key={t.value}
            value={t.value}
            disabled={t.disabled}
            className={cx(
              'inline-flex h-control-sm items-center rounded-control px-md text-label text-text-secondary transition-colors hover:text-text-primary',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus',
              'data-[state=active]:bg-surface-raised data-[state=active]:font-medium data-[state=active]:text-text-primary',
              'data-[disabled]:cursor-not-allowed data-[disabled]:line-through',
            )}
          >
            {t.label}
          </RadixTabs.Trigger>
        ))}
      </RadixTabs.List>
      {tabs.map((t) => (
        <RadixTabs.Content key={t.value} value={t.value} className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus">
          {panels[t.value]}
        </RadixTabs.Content>
      ))}
    </RadixTabs.Root>
  );
}
