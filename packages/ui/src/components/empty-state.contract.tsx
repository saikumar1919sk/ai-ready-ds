import { defineContract } from '../lib/contract';
import { Button } from './button';
import { EmptyState, emptyStateSchema } from './empty-state';

export const emptyStateContract = defineContract({
  name: 'empty-state',
  title: 'Empty state',
  kind: 'component',
  description: 'Fills the place where content would be. Says what is missing and offers the next step.',
  files: ['components/empty-state.tsx'],
  component: EmptyState,
  props: emptyStateSchema,
  slots: { action: 'One Button that resolves the empty state.' },
  className: true,
  requiredStates: ['default', 'with-action'],
  tokens: ['surface.raised', 'text.primary', 'text.secondary', 'border.control', 'radius.surface'],
  surface: 'solid',
  a11y: { role: 'none', keyboard: [], announcements: [] },
  usage: {
    use: ['Use when a list, table or panel has nothing to show yet.', 'Name the thing that is empty and the action that fills it.'],
    never: ['Never use for errors or missing permission; DataTable has states for those.', 'Never leave a blank area with no explanation.'],
  },
  dependencies: ['zod'],
  fixtures: {
    default: () => <EmptyState title="No disputes waiting" description="New disputes appear here when the agent needs a decision." />,
    'with-action': () => <EmptyState title="No roles yet" description="Roles group permissions so you can grant them together." action={<Button variant="primary">Create a role</Button>} />,
  },
});
