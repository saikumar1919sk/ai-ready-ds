import { defineContract } from '../lib/contract';
import { ConfidenceBadge, confidenceBadgeSchema, confidenceLevel } from './confidence-badge';

// The spoken example takes its level from the token thresholds, so it cannot disagree with them.
const EXAMPLE = 0.82;
const EXAMPLE_WORD = { high: 'High', medium: 'Medium', low: 'Low' }[confidenceLevel(EXAMPLE)];

export const confidenceBadgeContract = defineContract({
  name: 'confidence-badge',
  title: 'Confidence badge',
  kind: 'pattern',
  description: 'Shows how certain the model is about one output, as a word, a three-step meter and the number.',
  files: ['patterns/confidence-badge.tsx'],
  component: ConfidenceBadge,
  props: confidenceBadgeSchema,
  native: { element: 'span' },
  requiredStates: ['high', 'medium', 'low'],
  tokens: ['surface.subtle', 'border.subtle', 'text.primary', 'text.secondary', 'confidence.high', 'confidence.medium', 'confidence.low', 'radius.pill'],
  surface: 'none',
  a11y: { role: 'none', keyboard: [], announcements: [`Read as "${EXAMPLE_WORD} confidence ${EXAMPLE.toFixed(2)}". The meter is decorative and hidden.`] },
  usage: {
    use: ['Use next to any model output a person will act on.', 'Let the thresholds in tokens decide the level; pass the raw score.'],
    never: ['Never show confidence with colour alone.', 'Never use green and red: confidence is not success or failure.', 'Never round a score up to reach a higher level.'],
  },
  dependencies: ['zod'],
  fixtures: {
    high: () => <ConfidenceBadge value={0.91} />,
    medium: () => <ConfidenceBadge value={0.72} />,
    low: () => <ConfidenceBadge value={0.31} />,
  },
});
