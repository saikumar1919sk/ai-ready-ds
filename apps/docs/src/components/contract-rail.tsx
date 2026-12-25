// The glass rail of a component or pattern page: what you act on and what the contract allows.
// It is glass, so its text is text.primary or text.secondary, never text.muted.
import Link from 'next/link';
import { itemPath, SURFACES, tokensOf, type Contract } from '../lib/contracts';
import { site } from '../lib/site';
import { InstallCommand } from './install-command';
import { TokenPreview } from './token-preview';

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus';
const RAIL_LABEL = 'text-label text-text-secondary';

export function ContractRail({ contract }: { contract: Contract }) {
  const surface = SURFACES[contract.surface];
  return (
    <aside
      aria-label={`${contract.title} contract`}
      className="flex shrink-0 flex-col gap-md rounded-glass border border-border-glass bg-surface-glass p-lg shadow-glass backdrop-blur-glass xl:sticky xl:top-xl xl:w-1/4"
    >
      <p className={RAIL_LABEL}>Install</p>
      <InstallCommand site={site} path={itemPath(contract)} />
      {site ? null : (
        <p className={RAIL_LABEL}>
          This build has no NEXT_PUBLIC_SITE_URL, so the item names its dependencies by name and the shadcn CLI would take them from its own registry.
          Set the address before relying on this command.
        </p>
      )}
      <div className="h-px bg-border-subtle" />
      <p className={RAIL_LABEL}>Surface</p>
      <p className="text-text-primary">
        <span className="font-medium">{surface.label}.</span> <span className="text-text-secondary">{surface.meaning}</span>
      </p>
      <div className="h-px bg-border-subtle" />
      <p className={RAIL_LABEL}>Tokens it may use</p>
      <ul className="flex flex-col gap-xs">
        {tokensOf(contract).map((token) => (
          <li key={token.name}>
            <Link
              href={`/tokens?q=${token.name}#explorer`}
              className={`flex min-h-control-sm items-center gap-sm rounded-control font-mono text-data text-text-primary hover:bg-surface-tint ${FOCUS}`}
            >
              <span className="flex w-xl shrink-0">
                <TokenPreview token={token} />
              </span>
              {token.name}
            </Link>
          </li>
        ))}
      </ul>
      <div className="h-px bg-border-subtle" />
      <p className={RAIL_LABEL}>States it must have</p>
      <p className="font-mono text-data text-text-primary">{contract.requiredStates.join(', ')}</p>
    </aside>
  );
}
