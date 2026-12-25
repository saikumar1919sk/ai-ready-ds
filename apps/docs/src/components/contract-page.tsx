// One component or AI pattern, written from its contract: what it is, every required state live,
// what it may use, when to use it, its props and its accessibility contract. Pattern pages add the lint rules.
import Link from 'next/link';
import { ArrowUpRight, Check, X } from 'lucide-react';
import { agentSummary, KINDS, propRows, sourceOf, type Contract } from '../lib/contracts';
import { rulesFor } from '../lib/rules';
import { ContractNav } from './contract-nav';
import { ContractRail } from './contract-rail';
import { InlineCode } from './inline-code';
import { PropsTable } from './props-table';
import { StatePreviews } from './state-previews';

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus';

function Marked({ items, mark }: { items: readonly string[]; mark: 'check' | 'cross' }) {
  return (
    <ul className="flex flex-col gap-sm">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-sm text-text-secondary">
          {mark === 'check' ? (
            <Check aria-hidden="true" className="size-icon shrink-0 text-status-success" />
          ) : (
            <X aria-hidden="true" className="size-icon shrink-0 text-status-danger" />
          )}
          <span className="min-w-0">
            <InlineCode text={item} />
          </span>
        </li>
      ))}
    </ul>
  );
}

export function ContractPage({ contract }: { contract: Contract }) {
  const kind = KINDS[contract.kind];
  const rows = propRows(contract);
  const native = contract.native;
  const rules = contract.kind === 'pattern' ? rulesFor(contract) : null;

  return (
    <div className="flex flex-col gap-xl lg:flex-row lg:items-start">
      <ContractNav kind={contract.kind} current={contract.name} />

      <div className="flex min-w-0 flex-1 flex-col gap-2xl">
        <div className="flex flex-col gap-sm">
          <nav aria-label="Breadcrumb" className="flex items-center gap-xs text-label text-text-muted">
            <Link href={`/${kind.route}`} className={`rounded-control hover:text-text-primary ${FOCUS}`}>
              {kind.label}
            </Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{contract.title}</span>
          </nav>
          <h1 className="text-heading-page font-semibold text-text-primary">{contract.title}</h1>
          <p className="max-w-prose text-text-secondary">{contract.description}</p>
          <a href={sourceOf(contract)} className={`flex items-center gap-xs self-start rounded-control text-label font-medium text-text-accent ${FOCUS}`}>
            View source on GitHub
            <ArrowUpRight aria-hidden="true" className="size-icon" />
          </a>
        </div>

        <div className="flex flex-col gap-xl xl:flex-row xl:items-start">
          <section aria-labelledby="states-title" className="flex min-w-0 flex-1 flex-col gap-md">
            <h2 id="states-title" className="text-heading-section font-semibold text-text-primary">
              Required states
            </h2>
            <p className="max-w-prose text-text-secondary">
              Each state is the contract&apos;s own fixture, the one the state test renders. Light and dark are shown together.
            </p>
            <StatePreviews name={contract.name} />
          </section>

          <ContractRail contract={contract} />
        </div>

        <div className="grid gap-xl md:grid-cols-2">
          <section aria-labelledby="use-title" className="flex flex-col gap-md">
            <h2 id="use-title" className="border-b border-border-subtle pb-sm text-heading-section font-semibold text-text-primary">
              Use it when
            </h2>
            <Marked items={contract.usage.use} mark="check" />
          </section>
          <section aria-labelledby="never-title" className="flex flex-col gap-md">
            <h2 id="never-title" className="border-b border-border-subtle pb-sm text-heading-section font-semibold text-text-primary">
              Never
            </h2>
            <Marked items={contract.usage.never} mark="cross" />
          </section>
        </div>

        <section aria-labelledby="props-title" className="flex flex-col gap-md">
          <h2 id="props-title" className="text-heading-section font-semibold text-text-primary">
            Props
          </h2>
          <PropsTable title={contract.title} rows={rows} />
          {native ? (
            <p className="max-w-prose text-text-secondary">
              The remaining props are passed to the <code className="font-mono text-data text-text-primary">&lt;{native.element}&gt;</code> element, so its
              attributes and event handlers are accepted too
              {native.omitted?.length ? `, except ${native.omitted.join(', ')}` : ''}. A prop in the table replaces the attribute of the same name.
            </p>
          ) : (
            <p className="max-w-prose text-text-secondary">
              Only the props in the table are accepted{contract.className ? ', plus className' : ''}. Other attributes are a type error.
            </p>
          )}
        </section>

        <section aria-labelledby="a11y-title" className="flex flex-col gap-md">
          <h2 id="a11y-title" className="text-heading-section font-semibold text-text-primary">
            Accessibility contract
          </h2>
          <p className="text-text-secondary">
            Role: <code className="font-mono text-data text-text-primary">{contract.a11y.role}</code>
          </p>
          <div className="grid gap-xl md:grid-cols-2">
            <div className="flex flex-col gap-sm">
              <h3 className="text-heading-card font-medium text-text-primary">Keyboard</h3>
              {contract.a11y.keyboard.length ? <Marked items={contract.a11y.keyboard} mark="check" /> : <p className="text-text-secondary">It takes no keys of its own.</p>}
            </div>
            <div className="flex flex-col gap-sm">
              <h3 className="text-heading-card font-medium text-text-primary">Announced</h3>
              {contract.a11y.announcements.length ? (
                <Marked items={contract.a11y.announcements} mark="check" />
              ) : (
                <p className="text-text-secondary">It announces nothing by itself.</p>
              )}
            </div>
          </div>
        </section>

        {rules ? (
          <section aria-labelledby="rules-title" className="flex flex-col gap-md">
            <h2 id="rules-title" className="text-heading-section font-semibold text-text-primary">
              Rules for agents
            </h2>
            <p className="max-w-prose text-text-secondary">
              The lint rules that apply to this pattern, quoted from the rule files an agent reads. <code className="font-mono text-data text-text-primary">pnpm check</code>{' '}
              fails on each one.
            </p>
            <div className="grid gap-xl xl:grid-cols-2">
              <div className="flex flex-col gap-lg">
                {[
                  { title: `Rules about ${contract.title}`, list: rules.own, none: 'No rule names this pattern or its surface.' },
                  { title: 'Rules for every pattern', list: rules.shared, none: 'The rule files state no general rule.' },
                ].map((group) => (
                  <div key={group.title} className="flex flex-col gap-sm">
                    <h3 className="text-heading-card font-medium text-text-primary">{group.title}</h3>
                    {group.list.length === 0 ? <p className="text-text-secondary">{group.none}</p> : null}
                    <ul className="flex flex-col gap-sm">
                      {group.list.map((rule) => (
                        <li key={rule.id} className="flex items-start gap-md text-text-secondary">
                          <span className="w-xl shrink-0 font-mono text-data font-medium text-text-primary">{rule.id}</span>
                          <span className="min-w-0">
                            <InlineCode text={rule.text} /> <span className="font-mono text-data text-text-muted">{rule.file}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <div className="flex min-w-0 flex-col gap-sm">
                <h3 className="text-heading-card font-medium text-text-primary">What an agent reads</h3>
                <p className="text-text-secondary">
                  A short form of <code className="font-mono text-data text-text-primary">registry/{contract.name}.json</code>.
                </p>
                <pre className="overflow-auto rounded-inset bg-surface-subtle p-lg font-mono text-data text-text-primary">
                  {JSON.stringify(agentSummary(contract), null, 2)}
                </pre>
              </div>
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
