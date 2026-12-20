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
  component: IdempotencyBanner,
  props: idempotencyBannerSchema,
  slots: { action: 'One action. Required when status is conflict.' },
  className: true,
  requiredStates: ['duplicate-detected', 'reconciling', 'reconciled', 'conflict'],
  tokens: ['surface.raised', 'border.subtle', 'text.primary', 'text.secondary', 'status.info', 'status.success', 'status.danger', 'integrity.pending', 'radius.surface'],
  surface: 'solid',
  a11y: {
    role: 'status',
    keyboard: [],
    announcements: ['Announced politely, except conflict, which interrupts through role="alert".', 'The title states the outcome in words.'],
  },
  usage: {
    use: [
      'Use when an agent or a network retry may have sent the same money-moving request twice.',
      'Always show the idempotency key and the number of attempts.',
      'Use status="reconciled" when the operation was already applied, exactly once, and that is confirmed.',
      'Use status="duplicate-detected" when a repeat arrived and was dropped but the first request is not confirmed yet.',
      'Pass operation ("credit", "charge", "refund") so the sentence names what was not applied twice.',
    ],
    never: ['Never dismiss a conflict automatically.', 'Never say "duplicate" without saying whether anything was applied twice.', 'Never describe a credit or a refund as a charge.'],
  },
  dependencies: ['lucide-react', 'zod'],
  fixtures: {
    'duplicate-detected': () => <IdempotencyBanner {...base} status="duplicate-detected" />,
    reconciling: () => <IdempotencyBanner {...base} status="reconciling" />,
    reconciled: () => <IdempotencyBanner {...base} status="reconciled" operation="credit" detail="A $1,240.00 credit was already applied to INV-2026-1147." />,
    conflict: () => <IdempotencyBanner {...base} attempts={3} status="conflict" detail="One attempt proposed $1,240.00 and another $12,480.00." action={<Button size="sm">Compare outcomes</Button>} />,
  },
});
