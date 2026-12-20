// The screen-level test. Component fixtures are checked one at a time in packages/ui; this checks the composed pages.
// A page is the app shell with one screen selected. Every screen in the navigation is rendered in light and in dark,
// run through axe, and held to the Screens rules in CLAUDE.md. The FinOps screens are also taken to a decided state,
// because some faults only show after Approve is clicked: the audit entry shown twice, a step still waiting.
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { beforeAll, describe, expect, it } from 'vitest';
import indexHtml from '../index.html?raw';
import { App } from './app';

const screenFiles = Object.keys(import.meta.glob('./screens/*.tsx'));
const THEMES = ['light', 'dark'] as const;
const ROWS_CHECKED = 20;

/** Tab labels, read from the rendered navigation, so a new screen is covered without editing this file. */
const tabLabels = (() => {
  const { unmount } = render(<App />);
  const labels = screen.getAllByRole('tab').map((t) => t.textContent ?? '');
  unmount();
  return labels;
})();

// jsdom starts with an empty document. Give it the language and title of the real index.html.
beforeAll(() => {
  document.documentElement.lang = /<html[^>]*\blang="([^"]+)"/.exec(indexHtml)?.[1] ?? '';
  document.title = /<title>([^<]*)<\/title>/.exec(indexHtml)?.[1] ?? '';
});

async function open(label: string, theme: (typeof THEMES)[number]) {
  render(<App />);
  if (theme === 'dark') await userEvent.click(screen.getByRole('button', { name: 'Theme: light' }));
  await userEvent.click(screen.getByRole('tab', { name: label }));
  expect(document.documentElement.dataset.theme).toBe(theme);
  return screen.getByRole('tabpanel', { name: label });
}

async function violations() {
  const results = await axe.run(
    // Rows of one table are built the same way, and DataTable has its own axe run in packages/ui.
    // Past the first ${ROWS_CHECKED} rows axe only repeats itself, and in jsdom 1,000 rows take over a minute.
    { exclude: [`tbody tr:nth-child(n+${ROWS_CHECKED + 1})`] },
    {
      // jsdom cannot compute colour, so contrast is checked on the tokens instead (pnpm tokens:validate).
      rules: { 'color-contrast': { enabled: false } },
      resultTypes: ['violations'],
    },
  );
  return results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join('; ')})`);
}

/** The text of every status message on the page that says something. An empty live region is not a message. */
const statusMessages = () => screen.queryAllByRole('status').map((s) => s.textContent ?? '').filter((t) => t.trim() !== '');

it('puts every file in src/screens in the navigation', () => {
  expect(tabLabels.length, `src/screens has ${screenFiles.length} files (${screenFiles.join(', ')}) but the navigation has ${tabLabels.length} tabs. Add the screen to tabs and panels in app.tsx.`).toBe(screenFiles.length);
});

describe.each(tabLabels)('%s', (label) => {
  it.each(THEMES)('has one <main>, one <h1> and no accessibility violations in %s', async (theme) => {
    await open(label, theme);
    expect(document.querySelectorAll('main, [role="main"]').length, 'the shell owns <main>; a screen must not render its own').toBe(1);
    expect(document.querySelectorAll('h1').length, 'the shell owns <h1>; a screen starts at <h2>').toBe(1);
    expect(await violations()).toEqual([]);
  });

  it('leaves the page background, padding and glow to the shell', async () => {
    const panel = await open(label, 'light');
    const root = panel.firstElementChild;
    expect(root, 'the screen rendered nothing').not.toBeNull();
    const classes = (root!.getAttribute('class') ?? '').split(/\s+/);
    const pageLevel = classes.filter((c) => /^(bg-|p[xytrbl]?-|min-h-screen$|h-screen$)/.test(c));
    expect(pageLevel, 'the shell paints the page background and padding; remove these from the screen root').toEqual([]);
    expect(panel.querySelectorAll('[class*="bg-glow-"]').length, 'glow layers belong to the shell').toBe(0);
  });
});

describe('the Scenario select', () => {
  it('is the only one, sits in the header outside the screens, and lists the scenarios of the current screen', async () => {
    render(<App />);
    const selects = screen.getAllByRole('combobox', { name: 'Scenario' });
    expect(selects.length).toBe(1);
    expect(selects[0]!.closest('header'), 'the Scenario select belongs to the shell header').not.toBeNull();
    expect(selects[0]!.closest('main'), 'a screen must not render a Scenario select').toBeNull();
    const options = () => within(selects[0]!).getAllByRole('option').map((o) => o.textContent);
    const first = options();
    await userEvent.click(screen.getByRole('tab', { name: 'FinOps fresh-agent test' }));
    expect(options()).not.toEqual(first);
    expect(options().length).toBeGreaterThan(1);
  });

  it('sets the props of the current screen, so both permission states can be shown', async () => {
    const panel = await open('FinOps fresh-agent test', 'light');
    const approve = () => within(screen.getByRole('tabpanel', { name: 'FinOps fresh-agent test' })).getByRole('button', { name: /^Approve/ });
    // The first scenario is the screen's own fixture: the reviewer may not approve.
    expect(approve().getAttribute('aria-disabled')).toBe('true');
    expect(within(panel).queryByRole('checkbox'), 'a screen has no control that switches its permissions').toBeNull();
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Scenario' }), 'Reviewer may approve');
    expect(approve().getAttribute('aria-disabled')).toBeNull();
  });

  it('shows the idempotency banner only in the scenario where the credit request was sent twice', async () => {
    await open('FinOps fresh-agent test', 'light');
    const scenario = screen.getByRole('combobox', { name: 'Scenario' });
    const banner = () => document.querySelector('[data-ds="idempotency-banner"]');
    await userEvent.selectOptions(scenario, 'Reviewer may approve');
    await userEvent.click(screen.getByRole('button', { name: /^Approve/ }));
    expect(banner()).toBeNull();
    // Changing the scenario starts the screen again: nothing is carried over from the approved state.
    await userEvent.selectOptions(scenario, 'Reviewer may approve, credit request sent twice');
    expect(banner()).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: /^Approve/ }));
    expect(banner()?.textContent).toContain('The credit was not applied twice.');
  });
});

// The FinOps screens after Approve. `scenario` is chosen first where the screen's own fixture does not allow approval.
const FINOPS: { tab: string; scenario?: string }[] = [{ tab: 'FinOps approval' }, { tab: 'FinOps fresh-agent test', scenario: 'Reviewer may approve' }];

describe.each(FINOPS)('$tab, once approved', ({ tab, scenario }) => {
  it('shows the audit entry once, leaves no step waiting, and says so in one status message', async () => {
    await open(tab, 'light');
    if (scenario) await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Scenario' }), scenario);
    const panel = screen.getByRole('tabpanel', { name: tab });
    expect(within(panel).getAllByText('Waiting for approval').length, 'before the decision, one step waits for it').toBe(1);
    const before = statusMessages();

    await userEvent.click(within(panel).getByRole('button', { name: /^Approve/ }));

    const entry = panel.querySelector('[data-ds="approval-workbench"] [data-ds="audit-log-row"]');
    expect(entry, 'the decision produces an audit entry, passed to the workbench as audit').not.toBeNull();
    const id = entry!.getAttribute('data-entry-id');
    expect(document.querySelectorAll(`[data-ds="audit-log-row"][data-entry-id="${id}"]`).length, `audit entry ${id} is shown more than once; the workbench already renders it`).toBe(1);

    expect(within(panel).queryByText('Waiting for approval'), 'the step that waited for the decision must change to done or failed').toBeNull();

    const added = statusMessages().filter((t) => !before.includes(t));
    expect(added, 'the decision is announced by one status message').toHaveLength(1);
    expect(added[0]).toContain('Approved');

    expect(await violations()).toEqual([]);
  });
});
