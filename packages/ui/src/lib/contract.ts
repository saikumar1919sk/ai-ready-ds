import type { ReactElement } from 'react';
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
  /** Serialisable props. Slots such as children are listed under `slots`. */
  props: z.ZodObject;
  slots?: Readonly<Record<string, string>>;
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

export function defineContract<const C extends Contract>(contract: C): C {
  return contract;
}
