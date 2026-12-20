import { defineContract } from '../lib/contract';
import { Checkbox, checkboxSchema } from './checkbox';

export const checkboxContract = defineContract({
  name: 'checkbox',
  title: 'Checkbox',
  kind: 'component',
  description: 'Turns one option on or off, or selects rows in a table.',
  files: ['components/checkbox.tsx'],
  component: Checkbox,
  props: checkboxSchema,
  native: { element: 'input', omitted: ['type'] },
  requiredStates: ['default', 'checked', 'indeterminate', 'hover', 'focus-visible', 'disabled', 'invalid'],
  stateSelectors: { default: '[data-state~="unchecked"]' },
  tokens: ['surface.raised', 'surface.subtle', 'interactive.primary', 'text.on-primary', 'text.muted', 'border.control', 'border.strong', 'border.focus', 'status.danger', 'radius.mark'],
  surface: 'solid',
  a11y: {
    role: 'checkbox',
    keyboard: ['Space toggles it.'],
    announcements: ['Indeterminate is exposed as the mixed state.'],
  },
  usage: {
    use: ['Use for independent on or off choices.', 'Use indeterminate on a parent when only some children are selected.'],
    never: ['Never use without a visible label or aria-label.', 'Never use for mutually exclusive choices.'],
  },
  dependencies: ['lucide-react', 'zod'],
  fixtures: {
    default: () => <Checkbox aria-label="Require approval" />,
    checked: () => <Checkbox aria-label="Require approval" defaultChecked />,
    indeterminate: () => <Checkbox aria-label="Select all rows" indeterminate />,
    hover: () => <Checkbox aria-label="Require approval" />,
    'focus-visible': () => <Checkbox aria-label="Require approval" />,
    disabled: () => <Checkbox aria-label="Require approval" disabled defaultChecked />,
    invalid: () => <Checkbox aria-label="Accept the policy" invalid />,
  },
});
