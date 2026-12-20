import { defineContract } from '../lib/contract';
import { Button, buttonSchema } from './button';

export const buttonContract = defineContract({
  name: 'button',
  title: 'Button',
  kind: 'component',
  description: 'Triggers an action. One primary button per view; everything else is secondary or ghost.',
  files: ['components/button.tsx'],
  component: Button,
  props: buttonSchema,
  native: { element: 'button' },
  slots: { children: 'The label. Required: an icon-only button needs aria-label.' },
  requiredStates: ['default', 'hover', 'focus-visible', 'active', 'disabled', 'loading', 'permission-denied'],
  tokens: [
    'interactive.primary', 'interactive.primary-hover', 'text.on-primary',
    'surface.raised', 'surface.subtle', 'surface.tint',
    'text.primary', 'text.muted', 'border.subtle', 'border.focus', 'radius.control',
  ],
  surface: 'none',
  a11y: {
    role: 'button',
    keyboard: ['Enter and Space activate it.', 'Loading and permission-denied buttons stay focusable so their state can be read.'],
    announcements: ['Loading sets aria-busy.', 'Permission denied sets aria-disabled and describes the reason: its own permissionReason, or the element aria-describedby points at when one is passed.'],
  },
  usage: {
    use: ['Use primary for the single most important action in a view.', 'Use permission="denied" when the user can see an action but may not perform it.', 'When the reason is already visible next to a denied button, pass its id as aria-describedby and leave permissionReason out, so the reason is said once.'],
    never: ['Never place two primary buttons in one view.', 'Never hide an action the user lacks permission for; show it as denied with a reason.', 'Never use the accent colour as a button fill.'],
  },
  dependencies: ['lucide-react', 'zod'],
  fixtures: {
    default: () => <Button variant="primary">Approve</Button>,
    hover: () => <Button variant="secondary">Reject</Button>,
    'focus-visible': () => <Button variant="ghost">Request review</Button>,
    active: () => <Button>Reject</Button>,
    disabled: () => <Button disabled>Approve</Button>,
    loading: () => <Button variant="primary" loading>Approving</Button>,
    'permission-denied': () => (
      <Button variant="primary" permission="denied" permissionReason="Only billing admins can approve credits.">
        Approve
      </Button>
    ),
  },
});
