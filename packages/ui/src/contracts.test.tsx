// The state-matrix test. It is generated from the contracts, so adding a required state
// to a contract without implementing it makes this file fail.
import { render } from '@testing-library/react';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { contracts } from './contracts';
import { Badge, Button, Checkbox, ConfidenceBadge, Input, Select, Textarea } from './index';
import { PSEUDO_STATES } from './lib/contract';

type Probe = { id: string; title: string; 'aria-label': string; 'data-probe': string; className: string };
/** One render per contract that declares `native`, so the pass-through the registry promises is exercised. */
const nativeSamples: Record<string, (probe: Probe) => React.ReactElement> = {
  button: (p) => <Button {...p}>Approve</Button>,
  input: (p) => <Input {...p} />,
  textarea: (p) => <Textarea {...p} />,
  select: (p) => <Select {...p} options={[{ value: 'viewer', label: 'Viewer' }]} />,
  checkbox: (p) => <Checkbox {...p} />,
  badge: (p) => <Badge {...p}>Active</Badge>,
  'confidence-badge': (p) => <ConfidenceBadge {...p} value={0.5} />,
};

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

  // Which props exist is checked by tsc (rule M1 in lib/contract.ts). This checks they are described and listed once.
  it('describes every slot and callback, and lists each prop in one place', () => {
    const slots = Object.entries(contract.slots ?? {});
    const callbacks = Object.entries(contract.callbacks ?? {});
    for (const [key, text] of [...slots, ...callbacks]) expect(text.length, `${contract.name}.${key} has no description`).toBeGreaterThan(0);
    for (const [key, text] of callbacks) {
      expect(key, `${contract.name}.${key}: callbacks are named on<Event>`).toMatch(/^on[A-Z]/);
      expect(text, `${contract.name}.${key}: start with the signature, for example "() => void."`).toMatch(/^\(.*\) => /);
    }
    const names = [...Object.keys(contract.props.shape), ...slots.map(([k]) => k), ...callbacks.map(([k]) => k)];
    expect(names.filter((n, i) => names.indexOf(n) !== i), `${contract.name}: listed twice`).toEqual([]);
  });

  it('passes native attributes to the element its contract names', () => {
    if (!contract.native) return;
    const sample = nativeSamples[contract.name];
    expect(sample, `add ${contract.name} to nativeSamples in contracts.test.tsx`).toBeTypeOf('function');
    render(sample!({ id: 'probe-id', title: 'Probe title', 'aria-label': 'Probe label', 'data-probe': 'yes', className: 'probe-class' }));
    const el = document.body.querySelector(`${contract.native.element}[data-probe="yes"]`);
    expect(el, `${contract.name} did not pass data-probe to its <${contract.native.element}>`).not.toBeNull();
    expect([el!.id, el!.getAttribute('title'), el!.getAttribute('aria-label'), el!.classList.contains('probe-class')]).toEqual(['probe-id', 'Probe title', 'Probe label', true]);
  });
});
