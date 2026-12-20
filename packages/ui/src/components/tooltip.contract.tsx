import { defineContract } from '../lib/contract';
import { Button } from './button';
import { Tooltip, tooltipSchema } from './tooltip';

export const tooltipContract = defineContract({
  name: 'tooltip',
  title: 'Tooltip',
  kind: 'component',
  description: 'A short description of a control, shown on hover and on keyboard focus.',
  files: ['components/tooltip.tsx'],
  component: Tooltip,
  props: tooltipSchema,
  slots: { children: 'One focusable element that the tooltip describes.' },
  requiredStates: ['closed', 'open'],
  stateSelectors: { closed: '[data-ds="tooltip-trigger"][data-state="closed"]', open: '[role="tooltip"]' },
  tokens: ['surface.glass', 'shadow.glass', 'shadow.glass-edge', 'border.glass', 'blur.glass', 'text.primary', 'radius.control'],
  surface: 'glass',
  a11y: {
    role: 'tooltip',
    keyboard: ['Opens when its trigger receives keyboard focus.', 'Escape closes it.'],
    announcements: ['The trigger is described by the tooltip text.'],
  },
  usage: {
    use: ['Use to name an icon-only control or add a short clarification.'],
    never: ['Never put required information, links or buttons in a tooltip.', 'Never attach one to an element that cannot take focus.'],
  },
  dependencies: ['@radix-ui/react-tooltip', 'zod'],
  fixtures: {
    closed: () => (
      <Tooltip content="Copies the token name">
        <Button variant="ghost">Copy</Button>
      </Tooltip>
    ),
    open: () => (
      <Tooltip content="Copies the token name" defaultOpen>
        <Button variant="ghost">Copy</Button>
      </Tooltip>
    ),
  },
});
