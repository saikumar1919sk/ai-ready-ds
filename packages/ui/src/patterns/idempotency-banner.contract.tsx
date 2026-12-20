import { Button } from '../components/button';
import { defineContract } from '../lib/contract';
import { IdempotencyBanner, idempotencyBannerSchema } from './idempotency-banner';

const base = { idempotencyKey: 'dsp-48213-v3', attempts: 2 };

export const idempotencyBannerContract = defineContract({
  name: 'idempotency-banner',
  title: 'Idempotency banner',
  kind: 'pattern',
  description: 'Tells the reviewer that a retried operation was, or was not, applied exactly once.',
  files: ['patterns/idempotency-banner.tsx'],
  props: idempotencyBannerSchema,
  slots: { action: 'One action. Required when status is conflict.' },
  requiredStates: ['duplicate-detected', 'reconciling', 'reconciled', 'conflict'],
  tokens: ['surface.raised', 'border.subtle', 'text.primary', 'text.secondary', 'status.info', 'status.success', 'status.danger', 'integrity.pending', 'radius.surface'],
  surface: 'solid',
  a11y: {
    role: 'status',
    keyboard: [],
    announcements: ['Announced politely, except conflict, which interrupts through role="alert".', 'The title states the outcome in words.'],
  },
  usage: {
    use: ['Use when an agent or a network retry may have sent the same money-moving request twice.', 'Always show the idempotency key and the number of attempts.'],
    never: ['Never dismiss a conflict automatically.', 'Never say "duplicate" without saying whether anything was applied twice.'],
  },
  dependencies: ['lucide-react', 'zod'],
  fixtures: {
    'duplicate-detected': () => <IdempotencyBanner {...base} status="duplicate-detected" />,
    reconciling: () => <IdempotencyBanner {...base} status="reconciling" />,
    reconciled: () => <IdempotencyBanner {...base} status="reconciled" />,
    conflict: () => <IdempotencyBanner {...base} attempts={3} status="conflict" detail="One attempt proposed $1,240.00 and another $12,480.00." action={<Button size="sm">Compare outcomes</Button>} />,
  },
});
