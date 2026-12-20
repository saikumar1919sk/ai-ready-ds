// The site's sections, in navigation order. The slug is the route; the summary is shown on the section's page.
export const sections = [
  { slug: 'get-started', label: 'Get started', summary: 'Install the tokens and a first component, then run the gate.' },
  { slug: 'tokens', label: 'Tokens', summary: 'Every semantic token, in light, dark and compact, with the pairings it may be used in.' },
  { slug: 'components', label: 'Components', summary: 'Each component with its props, required states and accessibility contract.' },
  { slug: 'ai-patterns', label: 'AI patterns', summary: 'Patterns for uncertain output, mixed provenance, agent actions and records that must not change.' },
  { slug: 'for-agents', label: 'For agents', summary: 'The files a coding agent reads, and the rules its output is checked against.' },
  { slug: 'proof', label: 'Proof', summary: 'Screens built by a fresh agent from the registry alone, and what the gate found.' },
] as const;

export type Section = (typeof sections)[number];
