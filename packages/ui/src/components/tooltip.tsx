import * as React from 'react';
import * as RadixTooltip from '@radix-ui/react-tooltip';
import { z } from 'zod';

export const tooltipSchema = z.object({
  content: z.string().describe('One short sentence. Extra help only; never the only place a fact appears.'),
  side: z.enum(['top', 'right', 'bottom', 'left']).default('top'),
  defaultOpen: z.boolean().default(false),
  delayMs: z.number().default(300).describe('Hover delay before it opens. Keyboard focus opens it immediately.'),
});

export type TooltipProps = z.input<typeof tooltipSchema> & {
  /** The element the tooltip describes. It must be focusable. */
  children: React.ReactElement;
};

/** A short description that appears on hover and on keyboard focus. Frosted glass, because it floats. */
export function Tooltip({ content, side = 'top', defaultOpen = false, delayMs = 300, children }: TooltipProps) {
  return (
    <RadixTooltip.Provider delayDuration={delayMs}>
      <RadixTooltip.Root defaultOpen={defaultOpen}>
        <RadixTooltip.Trigger asChild data-ds="tooltip-trigger">
          {children}
        </RadixTooltip.Trigger>
        <RadixTooltip.Portal>
          <RadixTooltip.Content
            side={side}
            sideOffset={6}
            data-ds="tooltip"
            className="max-w-prose rounded-control border border-border-glass bg-surface-glass px-md py-xs text-label text-text-primary shadow-glass backdrop-blur-glass"
          >
            {content}
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  );
}
