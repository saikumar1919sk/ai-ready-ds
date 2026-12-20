import { defineContract } from '../lib/contract';
import { Textarea, textareaSchema } from './textarea';

export const textareaContract = defineContract({
  name: 'textarea',
  title: 'Textarea',
  kind: 'component',
  description: 'A multi-line text field for notes and comments. Always labelled, normally through FormField.',
  files: ['components/textarea.tsx'],
  component: Textarea,
  props: textareaSchema,
  native: { element: 'textarea' },
  requiredStates: ['default', 'hover', 'focus-visible', 'disabled', 'read-only', 'invalid'],
  tokens: ['surface.raised', 'surface.subtle', 'text.primary', 'text.muted', 'border.control', 'border.strong', 'border.focus', 'status.danger', 'radius.control'],
  surface: 'solid',
  a11y: {
    role: 'textbox (multi-line)',
    keyboard: ['Standard text editing keys. Enter adds a line; it does not submit.'],
    announcements: ['Invalid sets aria-invalid. The error text is linked by FormField through aria-describedby.'],
  },
  usage: {
    use: ['Use for free text that can run to several lines: a reviewer note, a comment, a reason.', 'Wrap in FormField so it has a label, hint and error.', 'Set the height with rows (default 3). The user can resize it vertically.', 'Use readOnly when the text matters but the user may not change it.'],
    never: ['Never use placeholder text as the label.', 'Never mark a field invalid by colour alone; give an error message.', 'Never use it for a single-line value; use Input.'],
  },
  dependencies: ['zod'],
  fixtures: {
    default: () => <Textarea aria-label="Reviewer note" defaultValue="Clause 7.2 applies. Approving the partial credit." />,
    hover: () => <Textarea aria-label="Reviewer note" placeholder="for example why you approve or reject" />,
    'focus-visible': () => <Textarea aria-label="Reviewer note" />,
    disabled: () => <Textarea aria-label="Reviewer note" disabled defaultValue="Clause 7.2 applies." />,
    'read-only': () => <Textarea aria-label="Reviewer note" readOnly defaultValue="Clause 7.2 applies. Approved the partial credit." />,
    invalid: () => <Textarea aria-label="Reviewer note" invalid defaultValue="" />,
  },
});
