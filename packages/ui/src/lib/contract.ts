import type { ComponentProps, JSX, JSXElementConstructor, ReactElement } from 'react';
import type { z } from 'zod';
import type { SemanticColorToken, SemanticShapeToken } from '@ai-ready-ds/tokens/types';

/**
 * A contract is the machine-readable agreement for one component or pattern.
 * The registry file, the docs page, the tests and the lint rules are all generated from it.
 */
export interface Contract {
  /** kebab-case id, also the registry file name. */
  name: string;
  title: string;
  kind: 'component' | 'pattern';
  description: string;
  /** Source files, relative to packages/ui/src. The first is the entry. */
  files: readonly string[];
  /** The React component itself. `defineContract` compares its real props with what the contract lists. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: JSXElementConstructor<any>;
  /** Serialisable props. Slots, callbacks and native attributes are listed separately below. */
  props: z.ZodObject;
  /** Props that take a React node, or a function that returns one. Prop name to what goes in it. */
  slots?: Readonly<Record<string, string>>;
  /** Event-handler props the component defines itself. Prop name to its signature and when it fires. */
  callbacks?: Readonly<Record<string, string>>;
  /**
   * Set when the component spreads the remaining props onto one native element.
   * Every attribute and event handler of `element` is then accepted (value, onChange, placeholder, aria-*, data-*, className),
   * except those in `omitted`. A prop in `props` with the same name as a native attribute replaces it.
   */
  native?: { element: keyof JSX.IntrinsicElements; omitted?: readonly string[] };
  /** True when the component takes `className` as a prop of its own. Not needed with `native`, which includes it. */
  className?: true;
  /** Every state the component must implement. Each one needs a fixture and passes the state test. */
  requiredStates: readonly string[];
  /**
   * How a state shows up in the DOM, when it is not `[data-state~="<state>"]`.
   * Pseudo-class states (hover, focus-visible, active) are checked by the presence of the matching variant class.
   */
  stateSelectors?: Readonly<Record<string, string>>;
  /** Semantic colour and shape tokens this file may use. Lint fails if the list and the source disagree. */
  tokens: readonly (SemanticColorToken | SemanticShapeToken)[];
  /** solid: data surface, glass is forbidden. glass: floating chrome. none: inherits its parent surface. */
  surface: 'solid' | 'glass' | 'none';
  a11y: {
    role: string;
    keyboard: readonly string[];
    announcements: readonly string[];
  };
  usage: { use: readonly string[]; never: readonly string[] };
  dependencies?: readonly string[];
  registryDependencies?: readonly string[];
  /** One rendered example per required state. */
  fixtures: Readonly<Record<string, () => ReactElement>>;
}

export const PSEUDO_STATES = ['hover', 'focus-visible', 'active'] as const;

type Keys<T> = T extends object ? Extract<keyof T, string> : never;
type NativeKeys<C> = C extends { native: { element: infer E extends keyof JSX.IntrinsicElements } } ? Exclude<Keys<JSX.IntrinsicElements[E]>, 'ref' | 'key'> : never;
type Omitted<C> = C extends { native: { omitted: readonly (infer O)[] } } ? O : never;
/** Every prop name the contract says the component takes. */
type Listed<C extends Contract> =
  | Keys<z.input<C['props']>>
  | (C extends { slots: infer S } ? Keys<S> : never)
  | (C extends { callbacks: infer F } ? Keys<F> : never)
  | Exclude<NativeKeys<C>, Omitted<C>>
  | (C extends { className: true } ? 'className' : never);
/** Every prop name the component's TypeScript type takes. */
type Accepted<C extends Contract> = Exclude<Keys<ComponentProps<C['component']>>, 'ref' | 'key'>;

/**
 * The meta drift check. It resolves to `unknown` (no constraint) when the contract lists exactly the props
 * the component accepts. Otherwise it demands a property that cannot exist, so `tsc` fails on the contract
 * and the error text names the rule and the props.
 */
export type MetaMatchesComponent<C extends Contract> = [Exclude<Accepted<C>, Listed<C>>] extends [never]
  ? [Exclude<Listed<C> | Omitted<C>, Accepted<C> | Omitted<C>>] extends [never]
    ? [Exclude<Omitted<C>, NativeKeys<C>>] extends [never]
      ? unknown
      : { 'M1 meta drift: native.omitted names something that is not an attribute of the element': Exclude<Omitted<C>, NativeKeys<C>> }
    : { 'M1 meta drift: the contract lists props the component does not accept. Remove them from props, slots, callbacks or native': Exclude<Listed<C>, Accepted<C>> }
  : { 'M1 meta drift: the component accepts props the contract does not list. Add each to props, slots, callbacks, native or className': Exclude<Accepted<C>, Listed<C>> };

export function defineContract<const C extends Contract>(contract: C & MetaMatchesComponent<C>): C {
  return contract;
}
