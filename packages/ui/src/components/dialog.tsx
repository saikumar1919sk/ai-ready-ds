import * as React from 'react';
import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { z } from 'zod';

export const dialogSchema = z.object({
  title: z.string().describe('Names the task. Read out when the dialog opens.'),
  description: z.string().optional().describe('One or two sentences on what will happen.'),
  open: z.boolean().optional().describe('Controlled open state. Omit to let the trigger manage it.'),
  defaultOpen: z.boolean().default(false),
});

export type DialogProps = z.input<typeof dialogSchema> & {
  onOpenChange?: (open: boolean) => void;
  /** The element that opens the dialog, normally a Button. */
  trigger?: React.ReactElement;
  /** The body. Keep data on a solid surface inside it. */
  children?: React.ReactNode;
  /** Actions, primary last. */
  footer?: React.ReactNode;
};

/** A modal sheet for one focused task. Frosted glass over a dimmed, blurred page. */
export function Dialog({ title, description, open, defaultOpen = false, onOpenChange, trigger, children, footer }: DialogProps) {
  return (
    <RadixDialog.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {trigger && (
        <RadixDialog.Trigger asChild data-ds="dialog-trigger">
          {trigger}
        </RadixDialog.Trigger>
      )}
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 bg-surface-tint backdrop-blur-glass" />
        <RadixDialog.Content
          data-ds="dialog"
          className="fixed left-1/2 top-1/2 flex w-full max-w-prose -translate-x-1/2 -translate-y-1/2 flex-col gap-lg rounded-glass border border-border-glass bg-surface-glass p-xl shadow-glass backdrop-blur-glass focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus"
        >
          <div className="flex items-start gap-md">
            <div className="flex min-w-0 flex-1 flex-col gap-xs">
              {/* Radix renders an <h2> by default. A dialog heading is an <h3>, like a card or panel heading. */}
              <RadixDialog.Title asChild>
                <h3 className="text-heading-card font-medium text-text-primary">{title}</h3>
              </RadixDialog.Title>
              {description && <RadixDialog.Description className="text-body text-text-secondary">{description}</RadixDialog.Description>}
            </div>
            <RadixDialog.Close
              aria-label="Close"
              className="inline-flex size-control-sm shrink-0 items-center justify-center rounded-control text-text-secondary hover:bg-surface-tint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus"
            >
              <X aria-hidden="true" className="size-icon" />
            </RadixDialog.Close>
          </div>
          {children}
          {footer && <div className="flex justify-end gap-sm">{footer}</div>}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
