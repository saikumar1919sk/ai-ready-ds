// The state-matrix test. It is generated from the contracts, so adding a required state
// to a contract without implementing it makes this file fail.
import { render } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { contracts } from './contracts';
import { PSEUDO_STATES } from './lib/contract';

const isPseudo = (s: string): s is (typeof PSEUDO_STATES)[number] => (PSEUDO_STATES as readonly string[]).includes(s);

describe.each(contracts.map((c) => [c.name, c] as const))('%s', (_name, contract) => {
  it('has a fixture for every required state and no extras', () => {
    expect(Object.keys(contract.fixtures).sort()).toEqual([...contract.requiredStates].sort());
  });

  it.each([...contract.requiredStates])('implements the "%s" state', (state) => {
    const fixture = (contract.fixtures as Record<string, () => React.ReactElement>)[state];
    expect(fixture, `missing fixture for ${state}`).toBeTypeOf('function');
    render(fixture!());
    if (isPseudo(state)) {
      // Pseudo-class states cannot be forced in jsdom; require the matching variant class to exist.
      const classes = [...document.body.querySelectorAll('[class]')].map((el) => el.getAttribute('class') ?? '').join(' ');
      expect(classes, `no ${state}: styles found`).toContain(`${state}:`);
    } else {
      const selector = (contract.stateSelectors as Record<string, string> | undefined)?.[state] ?? `[data-state~="${state}"]`;
      expect(document.body.querySelector(selector), `nothing matches ${selector}`).not.toBeNull();
    }
  });

  it.each([...contract.requiredStates])('has no accessibility violations in the "%s" state', async (state) => {
    render((contract.fixtures as Record<string, () => React.ReactElement>)[state]!());
    const results = await axe.run(document.body, {
      // Colour contrast is checked on the tokens themselves; jsdom cannot compute it. Region is a page-level rule.
      rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
    });
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  it('describes every prop', () => {
    for (const [key, schema] of Object.entries(contract.props.shape)) {
      expect(schema, `${contract.name}.${key}`).toBeDefined();
    }
    expect(contract.usage.use.length).toBeGreaterThan(0);
    expect(contract.usage.never.length).toBeGreaterThan(0);
  });
});
