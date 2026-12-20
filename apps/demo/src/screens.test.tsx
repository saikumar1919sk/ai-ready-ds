// The screen-level test. Component fixtures are checked one at a time in packages/ui; this checks the composed pages.
// A page is the app shell with one screen selected. Every screen in the navigation is rendered in light and in dark,
// run through axe, and held to the Screens rules in CLAUDE.md.
import { render, screen } from '@testing-library/react';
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

it('puts every file in src/screens in the navigation', () => {
  expect(tabLabels.length, `src/screens has ${screenFiles.length} files (${screenFiles.join(', ')}) but the navigation has ${tabLabels.length} tabs. Add the screen to tabs and panels in app.tsx.`).toBe(screenFiles.length);
});

describe.each(tabLabels)('%s', (label) => {
  it.each(THEMES)('has one <main>, one <h1> and no accessibility violations in %s', async (theme) => {
    await open(label, theme);
    expect(document.querySelectorAll('main, [role="main"]').length, 'the shell owns <main>; a screen must not render its own').toBe(1);
    expect(document.querySelectorAll('h1').length, 'the shell owns <h1>; a screen starts at <h2>').toBe(1);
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
    expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).join('; ')})`)).toEqual([]);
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
