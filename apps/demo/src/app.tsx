// The reference app. Everything here is composed from registry components and semantic tokens;
// lint rule P1 fails the build if a raw <button>, <input>, <select> or <table> appears.
// This file is the shell: it owns the page background, the glow layers, the padding, the one <h1> and the one <main>.
// A screen is a tab panel inside <main>. The rules for screens are in CLAUDE.md under "Screens".
// The shell also owns the one Scenario select. A screen takes its permissions and scenario state as props;
// the select chooses which props the current screen gets. Screens have no switches of their own.
import { Fragment, useEffect, useId, useState, type ReactNode } from 'react';
import { Button, Select, Tabs, Tooltip } from '@ai-ready-ds/ui';
import { FinopsAgentTest } from './screens/finops-agent-test';
import { FinopsApproval } from './screens/finops-approval';
import { IamUsers } from './screens/iam-users';

type Theme = 'light' | 'dark';
type Density = 'comfortable' | 'compact';
type Scenario = { value: string; label: string; panel: ReactNode };
type ScreenEntry = { value: string; label: string; scenarios: [Scenario, ...Scenario[]] };

// The navigation: one entry per file in screens/. The first scenario of each passes no props,
// so it shows the fixture defaults written at the top of the screen's file.
const screens: [ScreenEntry, ...ScreenEntry[]] = [
  { value: 'finops', label: 'FinOps approval', scenarios: [{ value: 'default', label: 'Default', panel: <FinopsApproval /> }] },
  {
    value: 'iam',
    label: 'IAM users',
    scenarios: [
      { value: 'ready', label: 'Data loaded', panel: <IamUsers /> },
      { value: 'loading', label: 'Loading', panel: <IamUsers view="loading" /> },
      { value: 'error', label: 'Request failed', panel: <IamUsers view="error" /> },
      { value: 'permission-denied', label: 'No access', panel: <IamUsers view="permission-denied" /> },
    ],
  },
  {
    value: 'finops-agent-test',
    label: 'FinOps fresh-agent test',
    scenarios: [
      { value: 'denied', label: 'Reviewer may not approve', panel: <FinopsAgentTest /> },
      { value: 'allowed', label: 'Reviewer may approve', panel: <FinopsAgentTest canApprove /> },
      { value: 'retried', label: 'Reviewer may approve, credit request sent twice', panel: <FinopsAgentTest canApprove creditAttempts={2} /> },
    ],
  },
];

export function App() {
  const [theme, setTheme] = useState<Theme>('light');
  const [density, setDensity] = useState<Density>('comfortable');
  const [tab, setTab] = useState(screens[0].value);
  // The scenario chosen for each screen, by tab value. A screen not listed shows its first scenario.
  const [chosen, setChosen] = useState<Record<string, string>>({});
  const scenarioId = useId();
  const scenarioOf = (entry: ScreenEntry) => entry.scenarios.find((s) => s.value === chosen[entry.value]) ?? entry.scenarios[0];
  const current = screens.find((s) => s.value === tab) ?? screens[0];
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.density = density;
  }, [theme, density]);

  return (
    // overflow-clip, not overflow-hidden: hidden makes this root a scroll container, which the glow layers could scroll
    // sideways, and which stopped the workbench's sticky decision bar from sticking to the viewport. Clip does neither.
    <div className="relative min-h-screen overflow-clip bg-surface-base font-sans text-body text-text-primary antialiased">
      <div aria-hidden="true" className="pointer-events-none absolute -right-1/4 -top-1/2 h-full w-2/3 rounded-pill bg-glow-primary/60 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-1/2 -left-1/4 h-full w-1/2 rounded-pill bg-glow-secondary/80 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-1/4 -right-1/4 h-1/2 w-1/3 rounded-pill bg-glow-tertiary/25 blur-3xl" />
      <div className="relative mx-auto flex w-full max-w-screen flex-col gap-xl p-xl">
        <header className="flex flex-wrap items-center gap-md rounded-glass border border-border-glass bg-surface-glass px-lg py-md shadow-glass backdrop-blur-glass">
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="text-heading-page font-semibold text-text-primary">AI-Ready DS</h1>
            <p className="text-label text-text-secondary">Reference screens built only from the registry</p>
          </div>
          <div className="flex items-center gap-sm">
            <label htmlFor={scenarioId} className="text-label text-text-secondary">
              Scenario
            </label>
            <Select
              id={scenarioId}
              size="sm"
              value={scenarioOf(current).value}
              onChange={(e) => setChosen({ ...chosen, [current.value]: e.target.value })}
              options={current.scenarios.map(({ value, label }) => ({ value, label }))}
            />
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
            value={tab}
            onValueChange={setTab}
            tabs={screens.map(({ value, label }) => ({ value, label }))}
            // The key remounts the screen when its scenario changes, so no state is carried from one scenario into the next.
            panels={Object.fromEntries(screens.map((entry) => [entry.value, <Fragment key={scenarioOf(entry).value}>{scenarioOf(entry).panel}</Fragment>]))}
          />
        </main>
      </div>
    </div>
  );
}
