// The glass sidebar of a component or pattern page: every contract of that kind, from the contracts list.
import Link from 'next/link';
import { cx } from '@ai-ready-ds/ui';
import { contractsOf, hrefOf, KINDS, type Kind } from '../lib/contracts';

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus';

export function ContractNav({ kind, current }: { kind: Kind; current?: string }) {
  return (
    <nav
      aria-label={KINDS[kind].label}
      className="flex shrink-0 flex-col gap-xs rounded-glass border border-border-glass bg-surface-glass px-md py-lg shadow-glass backdrop-blur-glass lg:sticky lg:top-xl lg:w-1/6"
    >
      <Link href={`/${KINDS[kind].route}`} className={cx('rounded-control px-sm py-xs text-label text-text-secondary hover:text-text-primary', FOCUS)}>
        {KINDS[kind].label}
      </Link>
      {contractsOf(kind).map((contract) => {
        const active = contract.name === current;
        return (
          <Link
            key={contract.name}
            href={hrefOf(contract)}
            aria-current={active ? 'page' : undefined}
            className={cx(
              'flex items-center gap-sm rounded-control px-sm py-xs hover:bg-surface-tint hover:text-text-primary',
              FOCUS,
              active ? 'bg-surface-tint font-medium text-text-primary' : 'text-text-secondary',
            )}
          >
            {active ? <span aria-hidden="true" className="h-md w-xs rounded-pill bg-interactive-accent" /> : null}
            {contract.title}
          </Link>
        );
      })}
    </nav>
  );
}
