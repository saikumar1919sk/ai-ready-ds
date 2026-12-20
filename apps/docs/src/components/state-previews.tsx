'use client';

// Live previews of one contract: every required state, rendered from the contract's own fixtures,
// in light and in dark side by side. The themes are nested data-theme attributes, so both show whatever the page theme is.
import { useState, type ReactElement } from 'react';
import { Button } from '@ai-ready-ds/ui';
import { contracts } from '@ai-ready-ds/ui/contracts';

const THEMES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const;

const HOW_TO_SEE: Record<string, string> = {
  hover: 'Point at it to see this state.',
  'focus-visible': 'Press Tab until focus is on it to see this state.',
  active: 'Press and hold it to see this state.',
};

const FRAME = 'flex min-w-0 flex-col gap-md overflow-auto rounded-surface border border-border-subtle bg-surface-base p-lg text-text-primary';

/** A fixture that starts open renders above the page (a dialog, a tooltip), outside any frame it is placed in. */
const opensAbovePage = (element: ReactElement) => {
  const props = element.props as { open?: unknown; defaultOpen?: unknown };
  return props.open === true || props.defaultOpen === true;
};

function Overlay({ state, fixture }: { state: string; fixture: () => ReactElement }) {
  const [shown, setShown] = useState(false);
  return (
    <div className={FRAME}>
      <p className="text-label text-text-muted">
        This state opens above the page, so it follows the page theme. Use the theme switch in the top bar to see the other one.
      </p>
      <div className="flex flex-wrap items-center gap-md">
        <Button onClick={() => setShown(true)} disabled={shown}>
          Show the {state} state
        </Button>
        {shown ? fixture() : null}
      </div>
    </div>
  );
}

export function StatePreviews({ name }: { name: string }) {
  const contract = contracts.find((candidate) => candidate.name === name);
  if (!contract) return null;
  const fixtures = contract.fixtures as Record<string, () => ReactElement>;
  return (
    <ul className="flex flex-col gap-xl">
      {contract.requiredStates.map((state) => {
        const fixture = fixtures[state];
        if (!fixture) return null;
        return (
          <li key={state} className="flex flex-col gap-sm">
            <p className="flex flex-wrap items-baseline gap-x-md gap-y-xs">
              <span className="font-mono text-label font-medium text-text-primary">{state}</span>
              {HOW_TO_SEE[state] ? <span className="text-label text-text-muted">{HOW_TO_SEE[state]}</span> : null}
            </p>
            {opensAbovePage(fixture()) ? (
              <Overlay state={state} fixture={fixture} />
            ) : (
              <div className="grid gap-md md:grid-cols-2">
                {THEMES.map((theme) => (
                  <div key={theme.value} data-theme={theme.value} className={FRAME}>
                    <p className="text-label text-text-muted">{theme.label}</p>
                    <div className="min-w-0">{fixture()}</div>
                  </div>
                ))}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
