import { defineContract } from '../lib/contract';
import { FormField, formFieldSchema } from './form-field';
import { Input } from './input';

export const formFieldContract = defineContract({
  name: 'form-field',
  title: 'Form field',
  kind: 'component',
  description: 'Wraps one control with its label, hint and error message, and links them for assistive technology.',
  files: ['components/form-field.tsx'],
  component: FormField,
  props: formFieldSchema,
  slots: { children: 'A function that receives the control props (id, aria-describedby, invalid, required, disabled) and returns the control.' },
  className: true,
  requiredStates: ['default', 'required', 'invalid', 'disabled'],
  tokens: ['text.primary', 'text.secondary', 'text.muted', 'status.danger'],
  surface: 'solid',
  a11y: {
    role: 'group',
    keyboard: [],
    announcements: ['The label names the control.', 'Hint and error are linked with aria-describedby.', 'A new error is announced through role="alert".'],
  },
  usage: {
    use: ['Use around every Input, Select and standalone Checkbox.', 'Say how to fix the problem in the error message.'],
    never: ['Never mark required with an asterisk alone; the word is written out.', 'Never show an error without text.'],
  },
  dependencies: ['zod'],
  registryDependencies: ['input'],
  fixtures: {
    default: () => (
      <FormField label="Role name" hint="Shown to users when they request access.">
        {({ invalid, ...c }) => <Input {...c} invalid={invalid} defaultValue="Billing admin" />}
      </FormField>
    ),
    required: () => (
      <FormField label="Role name" required>
        {({ invalid, ...c }) => <Input {...c} invalid={invalid} />}
      </FormField>
    ),
    invalid: () => (
      <FormField label="Role name" required error="Enter a role name of at least 3 characters.">
        {({ invalid, ...c }) => <Input {...c} invalid={invalid} defaultValue="ab" />}
      </FormField>
    ),
    disabled: () => (
      <FormField label="Role name" disabled>
        {({ invalid, ...c }) => <Input {...c} invalid={invalid} defaultValue="Billing admin" />}
      </FormField>
    ),
  },
});
