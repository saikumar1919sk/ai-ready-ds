import { defineContract } from '../lib/contract';
import { StreamingText, streamingTextSchema } from './streaming-text';

const full = 'The contract guarantees 99.9% uptime. November reached 99.4%, so clause 7.2 allows a credit of 10% of the monthly fee: $1,240.00.';

export const streamingTextContract = defineContract({
  name: 'streaming-text',
  title: 'Streaming text',
  kind: 'pattern',
  description: 'Model output that arrives over time, announced to screen readers once it settles.',
  files: ['patterns/streaming-text.tsx'],
  component: StreamingText,
  props: streamingTextSchema,
  className: true,
  requiredStates: ['streaming', 'complete', 'interrupted'],
  tokens: ['text.primary', 'interactive.accent', 'status.warning', 'radius.pill'],
  surface: 'none',
  a11y: {
    role: 'group',
    keyboard: [],
    announcements: ['While streaming, aria-busy holds announcements; the full text is read once at the end.', 'An interrupted stream is announced as incomplete.'],
  },
  usage: {
    use: ['Use for any model text that appears progressively.', 'Mark an interrupted response as incomplete.'],
    never: ['Never announce each token.', 'Never let a person act on streaming text before it completes.', 'Never animate the caret when reduced motion is requested.'],
  },
  dependencies: ['zod'],
  fixtures: {
    streaming: () => <StreamingText status="streaming" text={full.slice(0, 62)} />,
    complete: () => <StreamingText text={full} />,
    interrupted: () => <StreamingText status="interrupted" text={full.slice(0, 80)} />,
  },
});
