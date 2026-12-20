// Proves the meta drift check (M1) in defineContract still fires. Nothing here runs or is exported to the registry.
// `tsc` fails on an unused @ts-expect-error, so if the check ever stops rejecting these contracts, the gate says so.
import type { ReactElement } from 'react';
import { z } from 'zod';
import { defineContract } from './contract';

declare function Sample(props: { label: string; onPick?: (value: string) => void; className?: string }): ReactElement;
declare function NativeSample(props: { tone?: 'a' | 'b' } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'>): ReactElement;

const base = {
  name: 'sample',
  title: 'Sample',
  kind: 'component',
  description: 'Not a real component.',
  files: [],
  requiredStates: [],
  tokens: [],
  surface: 'none',
  a11y: { role: 'none', keyboard: [], announcements: [] },
  usage: { use: [], never: [] },
  fixtures: {},
} as const;
const props = z.object({ label: z.string() });
const nativeProps = z.object({ tone: z.enum(['a', 'b']).optional() });

// Complete contracts pass.
defineContract({ ...base, component: Sample, props, callbacks: { onPick: '(value: string) => void.' }, className: true });
defineContract({ ...base, component: NativeSample, props: nativeProps, native: { element: 'input', omitted: ['type'] } });

// @ts-expect-error M1: onPick is accepted by the component but not listed.
defineContract({ ...base, component: Sample, props, className: true });
// @ts-expect-error M1: className is accepted by the component but not listed.
defineContract({ ...base, component: Sample, props, callbacks: { onPick: '(value: string) => void.' } });
// @ts-expect-error M1: onGone is listed but the component does not accept it.
defineContract({ ...base, component: Sample, props, callbacks: { onPick: '(value: string) => void.', onGone: '() => void.' }, className: true });
// @ts-expect-error M1: a schema prop the component does not accept.
defineContract({ ...base, component: Sample, props: props.extend({ extra: z.string() }), callbacks: { onPick: '(value: string) => void.' }, className: true });
// @ts-expect-error M1: the component does not accept `type`, so native must omit it.
defineContract({ ...base, component: NativeSample, props: nativeProps, native: { element: 'input' } });
// @ts-expect-error M1: native.omitted names something that is not an input attribute.
defineContract({ ...base, component: NativeSample, props: nativeProps, native: { element: 'input', omitted: ['type', 'colour'] } });
// @ts-expect-error M1: the native attributes are accepted but the contract does not say so.
defineContract({ ...base, component: NativeSample, props: nativeProps });
