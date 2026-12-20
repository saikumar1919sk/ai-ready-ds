// The index of one kind of contract: one row per contract, linking to its page.
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Badge } from '@ai-ready-ds/ui';
import { contractsOf, hrefOf, KINDS, SURFACES, type Kind } from '../lib/contracts';

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus';

export function ContractIndex({ kind, summary }: { kind: Kind; summary: string }) {
  const list = contractsOf(kind);
  return (
    <div className="flex flex-col gap-xl">
      <div className="flex flex-col items-start gap-sm">
        <h1 className="text-heading-page font-semibold text-text-primary">{KINDS[kind].label}</h1>
        <p className="max-w-prose text-text-secondary">{summary}</p>
        <Badge>
          {list.length} {list.length === 1 ? KINDS[kind].one : `${KINDS[kind].one}s`}, each with a contract
        </Badge>
      </div>
      <ul className="flex flex-col border-b border-border-subtle">
        {list.map((contract) => (
          <li key={contract.name} className="flex flex-wrap items-center gap-x-2xl gap-y-sm border-t border-border-subtle py-lg">
            <Link href={hrefOf(contract)} className={`flex w-full items-center gap-xs rounded-control font-medium text-text-accent md:w-1/5 ${FOCUS}`}>
              {contract.title}
              <ArrowUpRight aria-hidden="true" className="size-icon" />
            </Link>
            <p className="min-w-0 flex-1 text-text-secondary">{contract.description}</p>
            <p className="text-label text-text-muted">
              {contract.requiredStates.length} states, {SURFACES[contract.surface].label.toLowerCase()} surface
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
