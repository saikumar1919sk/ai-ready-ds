// Home: says what the system is, shows one real registry entry, then gives three ways in by role.
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Badge } from '@ai-ready-ds/ui';
import { RegistryInspector } from '../components/registry-inspector';
import { counts, quarantinedEntry } from '../lib/registry';

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus';
const CTA = 'inline-flex h-control items-center rounded-control px-lg text-label font-medium';

const audiences = [
  {
    who: 'Designers',
    what: 'See every token and component in light, dark and compact, checked against the Figma variables.',
    href: '/tokens',
    link: 'Tokens and components',
  },
  {
    who: 'Engineers',
    what: 'Take a component from the registry. It arrives with its tokens, states and accessibility wired in.',
    href: '/components',
    link: 'Component pages',
  },
  {
    who: 'AI agents',
    what: 'Read CLAUDE.md, fetch the registry files and follow the rules. Output is checked against the same files.',
    href: '/for-agents',
    link: 'Agent guide',
  },
];

export default function Home() {
  const summary = `${counts.tokens} tokens, ${counts.components} components and ${counts.patterns} AI patterns`;
  return (
    <div className="flex flex-col gap-2xl">
      <section aria-labelledby="home-title" className="grid items-center gap-2xl lg:grid-cols-2">
        <div className="flex flex-col items-start gap-lg">
          <Badge tone="success">{summary} passed every check</Badge>
          <h1 id="home-title" className="text-heading-page font-semibold text-text-primary">
            Design system rules that agents can read and builds can enforce.
          </h1>
          <p className="max-w-prose text-text-secondary">
            Tokens, components and usage rules are published as plain files. People browse them here. AI coding agents fetch the same files,
            and a gate checks whatever they build.
          </p>
          <div className="flex flex-wrap gap-sm">
            <Link href="/components" className={`${CTA} ${FOCUS} bg-interactive-primary text-text-on-primary hover:bg-interactive-primary-hover`}>
              Browse components
            </Link>
            <Link href="/for-agents" className={`${CTA} ${FOCUS} bg-surface-tint text-text-primary hover:bg-surface-subtle`}>
              Read the agent guide
            </Link>
          </div>
        </div>
        <RegistryInspector entry={quarantinedEntry} />
      </section>

      <section aria-labelledby="audiences-title" className="flex flex-col gap-md">
        <h2 id="audiences-title" className="text-heading-section font-semibold text-text-primary">
          Who it is for
        </h2>
        <div className="flex flex-col border-b border-border-subtle">
          {audiences.map((audience) => (
            <div key={audience.who} className="flex flex-wrap items-center gap-x-2xl gap-y-sm border-t border-border-subtle py-lg">
              <h3 className="w-full text-heading-card font-medium text-text-primary md:w-1/5">{audience.who}</h3>
              <p className="min-w-0 flex-1 text-text-secondary">{audience.what}</p>
              <Link href={audience.href} className={`flex items-center gap-xs rounded-control text-label font-medium text-text-accent ${FOCUS}`}>
                {audience.link}
                <ArrowUpRight aria-hidden="true" className="size-icon" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section
        aria-label="Status"
        className="flex flex-wrap items-center gap-x-md gap-y-xs rounded-glass border border-border-glass bg-surface-glass px-lg py-md text-label shadow-glass backdrop-blur-glass"
      >
        <p className="text-text-primary">Published now</p>
        <p className="flex-1 text-text-secondary">{summary}, each with a contract.</p>
        <p className="text-text-secondary">Next: the section pages, then the proof test.</p>
      </section>
    </div>
  );
}
