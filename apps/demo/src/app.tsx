// The reference app. Everything here is composed from registry components and semantic tokens;
// lint rule P1 fails the build if a raw <button>, <input>, <select> or <table> appears.
// This file is the shell: it owns the page background, the glow layers, the padding, the one <h1> and the one <main>.
// A screen is a tab panel inside <main>. The rules for screens are in CLAUDE.md under "Screens".
import { useEffect, useState } from 'react';
import { Button, Tabs, Tooltip } from '@ai-ready-ds/ui';
import { FinopsAgentTestScreen } from './screens/finops-agent-test';
import { FinopsApproval } from './screens/finops-approval';
import { IamUsers } from './screens/iam-users';

type Theme = 'light' | 'dark';
type Density = 'comfortable' | 'compact';

export function App() {
  const [theme, setTheme] = useState<Theme>('light');
  const [density, setDensity] = useState<Density>('comfortable');
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.density = density;
  }, [theme, density]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-surface-base font-sans text-body text-text-primary antialiased">
      <div aria-hidden="true" className="pointer-events-none absolute -right-1/4 -top-1/2 h-full w-2/3 rounded-pill bg-glow-primary/60 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-1/2 -left-1/4 h-full w-1/2 rounded-pill bg-glow-secondary/80 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-1/4 -right-1/4 h-1/2 w-1/3 rounded-pill bg-glow-tertiary/25 blur-3xl" />
      <div className="relative mx-auto flex w-full max-w-screen flex-col gap-xl p-xl">
        <header className="flex flex-wrap items-center gap-md rounded-glass border border-border-glass bg-surface-glass px-lg py-md shadow-glass backdrop-blur-glass">
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="font-medium text-text-primary">AI-Ready DS</h1>
            <p className="text-label text-text-secondary">Reference screens built only from the registry</p>
          </div>
          <Tooltip content="Switches the data-theme attribute. No component re-renders with new values.">
            <Button size="sm" aria-pressed={theme === 'dark'} onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
              Theme: {theme}
            </Button>
          </Tooltip>
          <Tooltip content="Switches the data-density attribute. Colours do not change.">
            <Button size="sm" aria-pressed={density === 'compact'} onClick={() => setDensity(density === 'comfortable' ? 'compact' : 'comfortable')}>
              Density: {density}
            </Button>
          </Tooltip>
        </header>
        <main>
          <Tabs
            label="Reference screens"
            tabs={[
              { value: 'finops', label: 'FinOps approval' },
              { value: 'iam', label: 'IAM users' },
              { value: 'finops-agent-test', label: 'FinOps fresh-agent test' },
            ]}
            panels={{ finops: <FinopsApproval />, iam: <IamUsers />, 'finops-agent-test': <FinopsAgentTestScreen /> }}
          />
        </main>
      </div>
    </div>
  );
}
