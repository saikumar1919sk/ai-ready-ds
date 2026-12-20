import { defineContract } from '../lib/contract';
import { Badge, badgeSchema } from './badge';

export const badgeContract = defineContract({
  name: 'badge',
  title: 'Badge',
  kind: 'component',
  description: 'A short status label with a coloured dot. For system status only; trust, confidence and integrity have their own patterns.',
  files: ['components/badge.tsx'],
  component: Badge,
  props: badgeSchema,
  native: { element: 'span' },
  slots: { children: 'The status in words. Required.' },
  requiredStates: ['default'],
  tokens: ['surface.subtle', 'text.primary', 'border.subtle', 'border.control', 'interactive.accent', 'status.info', 'status.success', 'status.warning', 'status.danger', 'radius.pill'],
  surface: 'none',
  a11y: { role: 'none', keyboard: [], announcements: ['The dot is hidden from assistive technology; the label text is read.'] },
  usage: {
    use: ['Use for deterministic system status: active, pending, failed.'],
    never: ['Never use without text.', 'Never use a status tone for AI confidence or content trust; use ConfidenceBadge or CitationChip.'],
  },
  dependencies: ['zod'],
  fixtures: {
    default: () => <Badge tone="success">Active</Badge>,
  },
});
