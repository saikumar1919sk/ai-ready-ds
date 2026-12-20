// Tokens: every token from the build output, by tier, then the contrast pairings the gate measures.
import type { Metadata } from 'next';
import { Badge } from '@ai-ready-ds/ui';
import { ContrastTable } from '../../components/contrast-table';
import { TokenExplorer } from '../../components/token-explorer';
import { contrastReport, tokenRows } from '../../lib/tokens';

export const metadata: Metadata = { title: 'Tokens' };

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus';
const ON_THIS_PAGE = [
  { href: '#explorer', label: 'All tokens' },
  { href: '#contrast', label: 'Contrast pairs' },
];

export default function TokensPage() {
  const { rows, tightest, measured, failed } = contrastReport;
  return (
    <div className="flex flex-col gap-xl lg:flex-row lg:items-start">
      <nav
        aria-label="On this page"
        className="flex shrink-0 flex-col gap-xs rounded-glass border border-border-glass bg-surface-glass px-md py-lg shadow-glass backdrop-blur-glass lg:sticky lg:top-xl lg:w-1/6"
      >
        <p className="px-sm py-xs text-label text-text-secondary">On this page</p>
        {ON_THIS_PAGE.map((item) => (
          <a key={item.href} href={item.href} className={`rounded-control px-sm py-xs text-text-secondary hover:bg-surface-tint hover:text-text-primary ${FOCUS}`}>
            {item.label}
          </a>
        ))}
      </nav>

      <div className="flex min-w-0 flex-1 flex-col gap-2xl">
        <div className="flex flex-col gap-sm">
          <h1 className="text-heading-page font-semibold text-text-primary">Tokens</h1>
          <p className="max-w-prose text-text-secondary">
            Roles, not paint. Each row is one name shared by Figma, CSS and Tailwind, read from the token build output when this site is built.
          </p>
        </div>

        <section id="explorer" aria-labelledby="explorer-title" className="flex flex-col gap-md">
          <h2 id="explorer-title" className="text-heading-section font-semibold text-text-primary">
            All tokens
          </h2>
          <TokenExplorer tokens={tokenRows} />
        </section>

        <section id="contrast" aria-labelledby="contrast-title" className="flex flex-col gap-md">
          <div className="flex flex-wrap items-center gap-md">
            <h2 id="contrast-title" className="text-heading-section font-semibold text-text-primary">
              Contrast pairs
            </h2>
            <Badge tone={failed === 0 ? 'success' : 'danger'}>
              {failed === 0 ? `${measured} measurements passed` : `${failed} of ${rows.length} pairings failed`}
            </Badge>
          </div>
          <p className="max-w-prose text-text-secondary">
            Only the pairings declared in <span className="font-mono text-data">tokens/contrast-pairs.json</span> may be used. Each one is measured in light and
            in dark; a translucent surface is measured over every backdrop it may sit on.
          </p>
          <div className="flex flex-col gap-xs rounded-inset bg-surface-accent px-lg py-md">
            <h3 className="text-heading-card font-medium text-text-primary">Tightest pairing</h3>
            <p className="text-text-primary">
              <span className="font-mono text-data">{tightest.pairing}</span> in {tightest.mode}: {tightest.ratio.toFixed(2)} to 1. It needs{' '}
              {tightest.min.toFixed(2)} to 1, so it passes with {(tightest.ratio - tightest.min).toFixed(2)} to spare.
            </p>
          </div>
          <ContrastTable rows={rows} tightestKey={tightest.key} />
        </section>
      </div>
    </div>
  );
}
