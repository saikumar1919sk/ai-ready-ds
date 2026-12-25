'use client';

// The site shell. It owns the white base, the three glow layers, the padding, the glass top bar and the one <main>.
// A page is a plain <div> inside <main> and supplies its own <h1>; it adds no background, padding or glow of its own.
import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Moon, Sun } from 'lucide-react';
import { Button, Tooltip, cx } from '@ai-ready-ds/ui';
import { githubUrl } from '../lib/github';
import { sections } from '../lib/nav';

type Theme = 'light' | 'dark';
type Density = 'comfortable' | 'compact';

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus';
const NAV_LINK = 'rounded-control px-md py-xs text-label font-medium hover:bg-surface-tint hover:text-text-primary';

export function Shell({ version, children }: { version: string; children: ReactNode }) {
  const pathname = usePathname();
  const [theme, setTheme] = useState<Theme>('light');
  const [density, setDensity] = useState<Density>('comfortable');
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.density = density;
  }, [theme, density]);

  const nextTheme = theme === 'light' ? 'dark' : 'light';

  return (
    <div className="relative min-h-screen overflow-hidden bg-surface-base font-sans text-body text-text-primary antialiased">
      <div aria-hidden="true" className="pointer-events-none absolute -right-1/4 -top-1/2 h-full w-2/3 rounded-pill bg-glow-primary/60 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-1/2 -left-1/4 h-full w-1/2 rounded-pill bg-glow-secondary/80 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-1/4 -right-1/4 h-1/2 w-1/3 rounded-pill bg-glow-tertiary/25 blur-3xl" />
      <div className="relative mx-auto flex w-full max-w-screen flex-col gap-2xl p-xl">
        <header className="flex flex-wrap items-center gap-sm rounded-glass border border-border-glass bg-surface-glass px-lg py-sm shadow-glass backdrop-blur-glass">
          <Link href="/" className={cx('flex items-center gap-sm rounded-control font-medium text-text-primary', FOCUS)}>
            <span aria-hidden="true" className="flex size-icon items-center justify-center rounded-mark bg-interactive-primary">
              <span className="size-xs rounded-pill bg-interactive-accent" />
            </span>
            AI-Ready DS
          </Link>
          <span className="font-mono text-data text-text-secondary">v{version}</span>
          <nav aria-label="Sections" className="flex flex-1 flex-wrap items-center gap-xs px-md">
            {sections.map((section) => {
              const current = pathname === `/${section.slug}` || pathname.startsWith(`/${section.slug}/`);
              return (
                <Link
                  key={section.slug}
                  href={`/${section.slug}`}
                  aria-current={current ? 'page' : undefined}
                  className={cx(NAV_LINK, FOCUS, current ? 'bg-surface-tint text-text-primary' : 'text-text-secondary')}
                >
                  {section.label}
                </Link>
              );
            })}
          </nav>
          <Tooltip content={`Switch to the ${nextTheme} theme.`} side="bottom">
            <Button size="sm" aria-label="Dark theme" aria-pressed={theme === 'dark'} onClick={() => setTheme(nextTheme)}>
              {theme === 'light' ? <Sun aria-hidden="true" className="size-icon" /> : <Moon aria-hidden="true" className="size-icon" />}
            </Button>
          </Tooltip>
          <Tooltip content="Compact tightens spacing and type. Colours do not change." side="bottom">
            <Button size="sm" aria-pressed={density === 'compact'} onClick={() => setDensity(density === 'comfortable' ? 'compact' : 'comfortable')}>
              Density: {density}
            </Button>
          </Tooltip>
          <a
            href={githubUrl}
            className={cx('flex items-center gap-xs text-text-secondary', NAV_LINK, FOCUS)}
          >
            GitHub
            <ArrowUpRight aria-hidden="true" className="size-icon" />
          </a>
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
