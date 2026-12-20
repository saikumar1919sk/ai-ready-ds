import { defineContract } from '../lib/contract';
import { Input, inputSchema } from './input';

export const inputContract = defineContract({
  name: 'input',
  title: 'Input',
  kind: 'component',
  description: 'A single-line text field. Always labelled, normally through FormField.',
  files: ['components/input.tsx'],
  component: Input,
  props: inputSchema,
  native: { element: 'input' },
  requiredStates: ['default', 'hover', 'focus-visible', 'disabled', 'read-only', 'invalid'],
  tokens: ['surface.raised', 'surface.subtle', 'text.primary', 'text.muted', 'border.control', 'border.strong', 'border.focus', 'status.danger', 'radius.control'],
  surface: 'solid',
  a11y: {
    role: 'textbox',
    keyboard: ['Standard text editing keys.'],
    announcements: ['Invalid sets aria-invalid. The error text is linked by FormField through aria-describedby.'],
  },
  usage: {
    use: ['Wrap in FormField so it has a label, hint and error.', 'Use readOnly when the value matters but the user may not change it.'],
    never: ['Never use placeholder text as the label.', 'Never mark a field invalid by colour alone; give an error message.'],
  },
  dependencies: ['zod'],
  fixtures: {
    default: () => <Input aria-label="Role name" defaultValue="Billing admin" />,
    hover: () => <Input aria-label="Role name" placeholder="for example Billing admin" />,
    'focus-visible': () => <Input aria-label="Role name" />,
    disabled: () => <Input aria-label="Role name" disabled defaultValue="Billing admin" />,
    'read-only': () => <Input aria-label="Policy id" readOnly defaultValue="pol_7f3a9c2e" />,
    invalid: () => <Input aria-label="Role name" invalid defaultValue="" />,
  },
});
