import { defineContract } from '../lib/contract';
import { Select, selectSchema } from './select';

const roles = [
  { value: 'viewer', label: 'Viewer' },
  { value: 'editor', label: 'Editor' },
  { value: 'admin', label: 'Admin' },
];

export const selectContract = defineContract({
  name: 'select',
  title: 'Select',
  kind: 'component',
  description: 'Choose one option from a short list. Built on the native select element.',
  files: ['components/select.tsx'],
  component: Select,
  props: selectSchema,
  native: { element: 'select', omitted: ['children'] },
  requiredStates: ['default', 'hover', 'focus-visible', 'disabled', 'invalid'],
  tokens: ['surface.raised', 'surface.subtle', 'text.primary', 'text.secondary', 'text.muted', 'border.control', 'border.strong', 'border.focus', 'status.danger', 'radius.control'],
  surface: 'solid',
  a11y: {
    role: 'combobox',
    keyboard: ['Arrow keys change the value.', 'Typing jumps to a matching option.'],
    announcements: ['Invalid sets aria-invalid.'],
  },
  usage: {
    use: ['Use for 3 to 15 mutually exclusive options.', 'Wrap in FormField for the label and error.'],
    never: ['Never use for two options; use a checkbox or two buttons.', 'Never use for long searchable lists.'],
  },
  dependencies: ['lucide-react', 'zod'],
  fixtures: {
    default: () => <Select aria-label="Role" options={roles} defaultValue="editor" />,
    hover: () => <Select aria-label="Role" options={roles} placeholder="Choose a role" defaultValue="" />,
    'focus-visible': () => <Select aria-label="Role" options={roles} />,
    disabled: () => <Select aria-label="Role" options={roles} disabled />,
    invalid: () => <Select aria-label="Role" options={roles} invalid placeholder="Choose a role" defaultValue="" />,
  },
});
