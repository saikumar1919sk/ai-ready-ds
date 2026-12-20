import { defineContract } from '../lib/contract';
import { Toast, toastSchema } from './toast';

export const toastContract = defineContract({
  name: 'toast',
  title: 'Toast',
  kind: 'component',
  description: 'A brief message about something that just happened. It floats above the page and can be dismissed.',
  files: ['components/toast.tsx'],
  component: Toast,
  props: toastSchema,
  slots: { action: 'One follow-up action, such as Undo.' },
  callbacks: { onDismiss: '() => void. Called when the person activates Dismiss. The toast does not remove itself; the caller stops rendering it.' },
  className: true,
  requiredStates: ['default', 'dismissible', 'hover', 'focus-visible'],
  tokens: ['surface.glass', 'shadow.glass', 'shadow.glass-edge', 'surface.tint', 'border.glass', 'border.focus', 'blur.glass', 'text.primary', 'text.secondary', 'status.info', 'status.success', 'status.warning', 'status.danger', 'radius.glass', 'radius.control'],
  surface: 'glass',
  a11y: {
    role: 'status',
    keyboard: ['The dismiss button is reachable by Tab and activated with Enter or Space.'],
    announcements: ['Info and success are announced politely (role="status").', 'Warning and danger interrupt (role="alert").'],
  },
  usage: {
    use: ['Use to confirm an action or report a background result.', 'Use the same verb as the action: Approve becomes Approved.'],
    never: ['Never use for errors the user must fix in place; show those next to the field.', 'Never put the only copy of important information in a toast.'],
  },
  dependencies: ['lucide-react', 'zod'],
  fixtures: {
    default: () => <Toast tone="success" title="Credit approved" description="DSP-48213 was recorded in the audit log." dismissible={false} />,
    dismissible: () => <Toast tone="warning" title="Approval is taking longer than usual" />,
    hover: () => <Toast tone="info" title="Policy saved" />,
    'focus-visible': () => <Toast tone="danger" title="The credit could not be approved" description="The ledger did not respond. Nothing was charged." />,
  },
});
