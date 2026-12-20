import { defineContract } from '../lib/contract';
import { Tabs, tabsSchema } from './tabs';

const example = (disabled = false) => (
  <Tabs
    label="Policy sections"
    tabs={[
      { value: 'permissions', label: 'Permissions' },
      { value: 'members', label: 'Members' },
      { value: 'history', label: 'History', disabled },
    ]}
    panels={{ permissions: <p>12 permissions</p>, members: <p>4 members</p>, history: <p>No changes yet</p> }}
  />
);

export const tabsContract = defineContract({
  name: 'tabs',
  title: 'Tabs',
  kind: 'component',
  description: 'Switches between views of the same subject without leaving the page.',
  files: ['components/tabs.tsx'],
  component: Tabs,
  props: tabsSchema,
  slots: { panels: 'An object with one panel per tab value.' },
  callbacks: { onValueChange: '(value: string) => void. Called with the tab value when the person selects another tab. Needed when `value` is controlled.' },
  className: true,
  requiredStates: ['default', 'selected', 'hover', 'focus-visible', 'disabled'],
  stateSelectors: { default: '[role="tab"][data-state="inactive"]', selected: '[role="tab"][data-state="active"]', disabled: '[role="tab"][data-disabled]' },
  tokens: ['surface.glass', 'surface.raised', 'border.glass', 'border.focus', 'blur.glass', 'text.primary', 'text.secondary', 'radius.glass', 'radius.control'],
  surface: 'glass',
  a11y: {
    role: 'tablist',
    keyboard: ['Left and Right arrows move between tabs.', 'Home and End jump to the first and last tab.', 'Tab moves into the selected panel.'],
    announcements: ['The selected tab is exposed with aria-selected.'],
  },
  usage: {
    use: ['Use for 2 to 6 peer views of one object.'],
    never: ['Never use tabs for steps in a sequence.', 'Never use text.muted on the glass tab list; a disabled tab is struck through instead.'],
  },
  dependencies: ['@radix-ui/react-tabs', 'zod'],
  fixtures: {
    default: () => example(),
    selected: () => example(),
    hover: () => example(),
    'focus-visible': () => example(),
    disabled: () => example(true),
  },
});
