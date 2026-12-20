import { defineContract } from '../lib/contract';
import { CitationChip, citationChipSchema } from './citation-chip';

export const citationChipContract = defineContract({
  name: 'citation-chip',
  title: 'Citation chip',
  kind: 'pattern',
  description: 'Says where a claim came from and how far to trust it: grounded, inferred or unverified.',
  files: ['patterns/citation-chip.tsx'],
  component: CitationChip,
  props: citationChipSchema,
  className: true,
  requiredStates: ['grounded', 'inferred', 'unverified', 'hover', 'focus-visible'],
  tokens: ['surface.subtle', 'surface.raised', 'border.subtle', 'border.focus', 'text.primary', 'text.secondary', 'trust.grounded', 'trust.inferred', 'trust.unverified', 'radius.pill'],
  surface: 'none',
  a11y: { role: 'link', keyboard: ['With a link, Tab reaches it and Enter opens the source.'], announcements: ['The trust level is written in words after the title.'] },
  usage: {
    use: ['Use one chip per source behind a model claim.', 'Use inferred when the model reasoned to a conclusion without a quote.'],
    never: ['Never use for untrusted content; that is QuarantinedContent.', 'Never use status colours for trust.', 'Never drop the trust word and rely on the dot.'],
  },
  dependencies: ['zod'],
  fixtures: {
    grounded: () => <CitationChip index={1} title="Master services agreement, clause 7.2" trust="grounded" />,
    inferred: () => <CitationChip index={2} title="Usage anomaly on 14 November" trust="inferred" />,
    unverified: () => <CitationChip index={3} title="Customer email, 2 December" trust="unverified" />,
    hover: () => <CitationChip index={1} title="Master services agreement, clause 7.2" trust="grounded" href="#source-1" />,
    'focus-visible': () => <CitationChip index={1} title="Master services agreement, clause 7.2" trust="grounded" href="#source-1" />,
  },
});
