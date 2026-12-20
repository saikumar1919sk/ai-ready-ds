import { defineContract } from '../lib/contract';
import { Button } from './button';
import { Dialog, dialogSchema } from './dialog';

const body = (open: boolean) => (
  <Dialog
    title="Reject this credit?"
    description="The customer is told the dispute was declined. This is recorded in the audit log."
    defaultOpen={open}
    trigger={<Button>Reject</Button>}
    footer={
      <>
        <Button variant="ghost">Keep reviewing</Button>
        <Button variant="primary">Reject credit</Button>
      </>
    }
  />
);

export const dialogContract = defineContract({
  name: 'dialog',
  title: 'Dialog',
  kind: 'component',
  description: 'A modal sheet for one focused task or confirmation.',
  files: ['components/dialog.tsx'],
  component: Dialog,
  props: dialogSchema,
  slots: { trigger: 'The element that opens it.', children: 'The body.', footer: 'Actions, primary last.' },
  callbacks: { onOpenChange: '(open: boolean) => void. Called when the dialog asks to open or close: the trigger, Escape, the Close button or a click outside. Needed when `open` is controlled.' },
  requiredStates: ['closed', 'open', 'hover', 'focus-visible'],
  stateSelectors: { closed: '[data-ds="dialog-trigger"][data-state="closed"]', open: '[role="dialog"][data-state="open"]' },
  tokens: ['surface.glass', 'shadow.glass', 'shadow.glass-edge', 'surface.tint', 'border.glass', 'border.focus', 'blur.glass', 'text.primary', 'text.secondary', 'radius.glass', 'radius.control'],
  surface: 'glass',
  a11y: {
    role: 'dialog',
    keyboard: ['Focus moves into the dialog when it opens and returns to the trigger when it closes.', 'Tab stays inside the dialog.', 'Escape closes it.'],
    announcements: ['The title names the dialog and the description describes it.'],
  },
  usage: {
    use: ['Use to confirm a consequential action or collect a few fields.', 'Label the confirm button with the action itself: Reject credit, not OK.'],
    never: ['Never stack a dialog on a dialog.', 'Never put a table, audit rows or quarantined content directly on the glass; place them on a solid surface inside.'],
  },
  dependencies: ['@radix-ui/react-dialog', 'lucide-react', 'zod'],
  registryDependencies: ['button'],
  fixtures: {
    closed: () => body(false),
    open: () => body(true),
    hover: () => body(true),
    'focus-visible': () => body(true),
  },
});
