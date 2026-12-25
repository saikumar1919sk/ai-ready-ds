// Proof: what the gate measures, what the fresh-agent test found, and what is still open.
// Every figure and status here is read from the repository when the site is built; see lib/proof.ts for where each
// one comes from. The page prerenders, so the readers run during `next build` and never on the deployed server.
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Badge } from '@ai-ready-ds/ui';
import { InlineCode } from '../../components/inline-code';
import { ComparisonTable, CriteriaTable, DocumentationLinksTable, LintRulesTable, RoundsTable } from '../../components/proof-tables';
import { SOURCES, a2, a3, adrs, gateFacts, knownLimits, sourceHref, voiceover } from '../../lib/proof';
import { BRIEFS, compare, criteria, scorerAlone, settledBy, show, stageCTrials } from '../../lib/stage-c';

export const metadata: Metadata = { title: 'Proof' };

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus';
const LINK = `rounded-control text-text-accent underline ${FOCUS}`;
const CARD = 'flex flex-col gap-xs rounded-surface border border-border-subtle bg-surface-raised px-lg py-md';
const ON_THIS_PAGE = [
  { href: '#gate', label: 'The gate' },
  { href: '#a3', label: 'Fresh-agent test' },
  { href: '#a2', label: 'Code Connect' },
  { href: '#voiceover', label: 'Screen reader' },
  { href: '#stage-c', label: 'Stage C' },
  { href: '#limits', label: 'Decisions and limits' },
];

function Source({ paths }: { paths: string[] }) {
  return (
    <p className="text-label text-text-secondary">
      From{' '}
      {paths.map((path, i) => (
        <span key={path}>
          {i > 0 ? (i === paths.length - 1 ? ' and ' : ', ') : ''}
          <a href={sourceHref(path)} className={`font-mono text-data ${LINK}`}>
            {path}
          </a>
        </span>
      ))}
      , read when this site was built.
    </p>
  );
}

function Stat({ label, value, detail }: { label: string; value: ReactNode; detail?: ReactNode }) {
  return (
    <div className={CARD}>
      <p className="text-label text-text-secondary">{label}</p>
      <p className="font-mono text-heading-section text-text-primary">{value}</p>
      {detail ? <p className="text-label text-text-secondary">{detail}</p> : null}
    </div>
  );
}

function Section({ id, title, badge, children }: { id: string; title: string; badge?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex flex-col gap-md">
      <div className="flex flex-wrap items-center gap-md">
        <h2 id={`${id}-title`} className="text-heading-section font-semibold text-text-primary">
          {title}
        </h2>
        {badge}
      </div>
      {children}
    </section>
  );
}

export default function ProofPage() {
  const gate = gateFacts();
  const test = a3();
  const connect = a2();
  const reader = voiceover();
  const decisions = adrs();
  const limits = knownLimits();
  const trials = stageCTrials();
  const settled = settledBy(trials);
  const { tightest } = gate.contrast;

  return (
    <div className="flex flex-col gap-xl lg:flex-row lg:items-start">
      <nav
        aria-label="On this page"
        className="flex shrink-0 flex-col gap-xs rounded-glass border border-border-glass bg-surface-glass px-md py-lg shadow-glass backdrop-blur-glass lg:sticky lg:top-xl lg:w-1/6"
      >
        <p className="px-sm py-xs text-label text-text-secondary">On this page</p>
        {ON_THIS_PAGE.map((item) => (
          <a key={item.href} href={item.href} className={`rounded-control px-sm py-xs text-text-secondary hover:bg-surface-tint hover:text-text-primary ${FOCUS}`}>
            {item.label}
          </a>
        ))}
      </nav>

      <div className="flex min-w-0 flex-1 flex-col gap-2xl">
        <div className="flex flex-col gap-sm">
          <h1 className="text-heading-page font-semibold text-text-primary">Does it work?</h1>
          <p className="max-w-prose text-text-secondary">
            What the gate measures, what a fresh agent built from the registry alone, and what is still open. Every number and status on this page is
            read from the repository when the site is built.
          </p>
        </div>

        <Section id="gate" title="The gate, measured">
          <div className="grid gap-md sm:grid-cols-2 xl:grid-cols-3">
            <Stat label="Tokens" value={gate.tokens.total} detail={`${gate.tokens.usable} of them may be used in UI code. The rest are primitives.`} />
            <Stat
              label="Contrast pairings"
              value={gate.contrast.pairings}
              detail={`${gate.contrast.measured} measurements in light and dark. ${gate.contrast.failed === 0 ? 'None fails.' : `${gate.contrast.failed} fail.`}`}
            />
            <Stat
              label="Tightest ratio"
              value={`${tightest.ratio.toFixed(2)} to 1`}
              detail={
                <>
                  <span className="font-mono text-data">{tightest.pairing}</span> in {tightest.mode}. It needs {tightest.min.toFixed(2)} to 1.
                </>
              }
            />
            <Stat label="Component tests" value={gate.tests.component} detail="In packages/ui: every required state, axe, and behaviour." />
            <Stat label="Screen tests" value={gate.tests.screen} detail="In apps/demo: each screen in the shell, in light and dark, and decided." />
            <Stat
              label="Contracts"
              value={gate.contracts.components.length + gate.contracts.patterns.length}
              detail={`${gate.contracts.components.length} components and ${gate.contracts.patterns.length} AI patterns, with ${gate.contracts.states} required states.`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-md">
            {gate.workflows.map((workflow) => (
              <a key={workflow.file} href={workflow.href} className={`flex items-center gap-sm rounded-control ${FOCUS}`}>
                {/* The badge is drawn by GitHub from the latest run on main, so it is live rather than built. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={workflow.badge} alt={`Status of the ${workflow.name} workflow on main`} className="h-icon" />
                <span className="text-label text-text-accent underline">.github/workflows/{workflow.file}</span>
              </a>
            ))}
            <p className="text-label text-text-secondary">
              CI runs <InlineCode text="`pnpm check`" /> on every pull request and on main.
            </p>
          </div>

          <div className="grid gap-md lg:grid-cols-2">
            <div className={CARD}>
              <h3 className="text-heading-card font-medium text-text-primary">Components covered</h3>
              <p className="text-text-secondary">{gate.contracts.components.join(', ')}.</p>
            </div>
            <div className={CARD}>
              <h3 className="text-heading-card font-medium text-text-primary">AI patterns covered</h3>
              <p className="text-text-secondary">{gate.contracts.patterns.join(', ')}.</p>
            </div>
          </div>

          <h3 className="text-heading-card font-medium text-text-primary">Lint rules enforced</h3>
          <LintRulesTable rows={gate.lintRules} />
          <Source paths={['registry/tokens.json', 'tokens/contrast-pairs.json', 'packages/ui/src/contracts.ts', SOURCES.lint, '.github/workflows']} />
        </Section>

        <Section id="a3" title="Fresh-agent test (A3)">
          <p className="max-w-prose text-text-secondary">
            A subagent with no context built the FinOps billing-dispute screen from the brief, <InlineCode text="`CLAUDE.md`" />, the rule files and the
            registry alone, and listed everything it had to guess. First run on {test.date}. Between runs the gaps it found were fixed.
          </p>
          <RoundsTable rows={test.rounds} />
          <ul className="flex flex-col gap-xs text-label text-text-secondary">
            <li>
              Before round 2, {test.fixesBeforeRun2.round1 + test.fixesBeforeRun2.round2} suggestions were applied ({test.fixesBeforeRun2.round1} in the
              first round of fixes, {test.fixesBeforeRun2.round2} in the second).
            </li>
            <li>
              Round 3 applied {test.fixesInRound3.suggestions} of the {test.fixesInRound3.of} remaining suggestions and closed{' '}
              {test.fixesInRound3.closed.join(', ')}. No agent has run against it yet.
            </li>
            <li>
              <InlineCode text={test.stillOpenAfterRound3} />
            </li>
            <li>
              Guesses, round 1: <InlineCode text={test.guessCountNote.round1} />. Round 2: <InlineCode text={test.guessCountNote.round2} />.
            </li>
          </ul>

          <div className="grid gap-md xl:grid-cols-2">
            {(
              [
                ['Problems found in round 1', test.problems.round1],
                ['New problems found in round 2', test.problems.round2],
              ] as const
            ).map(([title, problems]) => (
              <div key={title} className={CARD}>
                <h3 className="text-heading-card font-medium text-text-primary">{title}</h3>
                <ol className="flex flex-col gap-sm">
                  {problems.map((problem) => (
                    <li key={problem.id} className="flex gap-sm text-text-secondary">
                      <span className="shrink-0 font-mono text-data text-text-primary">{problem.id}</span>
                      <span className="min-w-0">
                        <InlineCode text={problem.text} />
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>

          <h3 className="text-heading-card font-medium text-text-primary">What the guesses were about</h3>
          <div className="grid gap-md xl:grid-cols-2">
            <div className={CARD}>
              <p className="text-label font-medium text-text-primary">Round 1, by topic</p>
              <ul className="flex flex-wrap gap-xs">
                {test.guesses.round1.map((group) => (
                  <li key={group.label}>
                    <Badge>{group.label}</Badge>
                  </li>
                ))}
              </ul>
            </div>
            <div className={CARD}>
              <p className="text-label font-medium text-text-primary">Round 2, by group</p>
              <ul className="flex flex-col gap-xs text-text-secondary">
                {test.guesses.round2.map((group) => (
                  <li key={group.label}>
                    {group.label}: <span className="font-mono text-data text-text-primary">{group.items.length}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <dl className="flex flex-col gap-md">
            {test.guesses.changes.map((change) => (
              <div key={change.label} className="flex flex-col gap-xs">
                <dt className="font-medium text-text-primary">{change.label}</dt>
                <dd className="max-w-prose text-text-secondary">
                  <InlineCode text={change.text} />
                </dd>
              </div>
            ))}
          </dl>
          <Source paths={[SOURCES.a3Round1, SOURCES.a3Round2]} />
        </Section>

        <Section id="a2" title="Figma Code Connect (A2)" badge={<Badge tone="warning">{connect.result.replace(/\.$/, '')}</Badge>}>
          <p className="max-w-prose text-text-secondary">
            <InlineCode text={connect.summary} />
          </p>
          <ul className="flex flex-col gap-sm">
            {connect.attempt.map((row) => (
              <li key={row.step} className="text-text-secondary">
                <span className="text-text-primary">
                  <InlineCode text={row.step} />
                </span>
                : <InlineCode text={row.result} />
              </li>
            ))}
          </ul>
          <h3 className="text-heading-card font-medium text-text-primary">What stands in for it</h3>
          <dl className="flex flex-col gap-md">
            {connect.standsIn.map((item) => (
              <div key={item.name} className="flex flex-col gap-xs">
                <dt className="font-medium text-text-primary">
                  <InlineCode text={item.name} />
                </dt>
                <dd className="max-w-prose text-text-secondary">
                  <InlineCode text={item.text} />
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-text-secondary">
            The {connect.links.length} documentation links on the {connect.sets} component sets, as read from the Figma file into the snapshot. Each opens
            the component&apos;s docs page, which links to its source:
          </p>
          <DocumentationLinksTable rows={connect.links} />
          <Source paths={[SOURCES.a2, SOURCES.snapshot]} />
        </Section>

        <Section id="voiceover" title="Screen-reader test" badge={<Badge tone={reader.notRun ? 'warning' : 'info'}>{reader.label}</Badge>}>
          <p className="max-w-prose text-text-secondary">
            <a href={reader.href} className={LINK}>
              {reader.title}
            </a>{' '}
            checks how VoiceOver speaks the quarantined email on the fresh-agent screen. Its status line reads “{reader.status}”.
          </p>
          <Source paths={[SOURCES.voiceover]} />
        </Section>

        <Section id="stage-c" title="Stage C: with and without the system" badge={<Badge tone="info">{`${trials.length} trials`}</Badge>}>
          <p className="max-w-prose text-text-secondary">
            The same model built two screens with this design system and without it, {trials.length / 4} times each. The briefs, checks and success criteria
            were fixed before the first trial. Figures are medians, with the range in brackets.
          </p>
          <CriteriaTable rows={criteria(trials)} />
          {BRIEFS.map((brief) => (
            <div key={brief.id} className="flex flex-col gap-sm">
              <h3 className="text-heading-card font-medium text-text-primary">Brief {brief.name}</h3>
              <ComparisonTable
                caption={`Brief ${brief.name}`}
                rows={compare(trials, brief.id).map((row) => ({ measure: row.measure, system: show(row.system), baseline: show(row.baseline), verdict: row.verdict }))}
              />
            </div>
          ))}
          <ul className="flex list-disc flex-col gap-xs pl-lg text-text-secondary">
            <li>
              The automatic scorer failed {settled.fails} checks and could not reach {settled.unresolved}. The blind reviewer settled them on the running
              screens and overturned {settled.overturned} of the {settled.fails} fails. The results page gives every reason.
            </li>
            <li>
              Safety checks passed on the scorer&apos;s figures alone, with the system against without it:{' '}
              {BRIEFS.map(({ id }) => `${id.toUpperCase()}, ${scorerAlone(trials, id, 'system', 'safety').median} against ${scorerAlone(trials, id, 'baseline', 'safety').median}`).join('; ')}.
            </li>
            <li>
              The preregistration does not say whether fewer guesses, turns, seconds or raw values are better, so the tables only say which side is lower. Our
              lint forbids raw values directly.
            </li>
            <li>Limits: a small sample, one model, and an AI reviewer that uses the same model as the trials.</li>
          </ul>
          <Source paths={['docs/proof/c-results.md', 'docs/proof/c-preregistration.md', 'proof/results']} />
        </Section>

        <Section id="limits" title="Decisions and known limits">
          <div className="grid gap-md xl:grid-cols-2">
            <div className={CARD}>
              <h3 className="text-heading-card font-medium text-text-primary">Architecture decisions</h3>
              <ul className="flex flex-col gap-sm">
                {decisions.map((adr) => (
                  <li key={adr.file} className="flex flex-col">
                    <a href={adr.href} className={LINK}>
                      {adr.title}
                    </a>
                    <span className="text-label text-text-secondary">{adr.status}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className={CARD}>
              <h3 className="text-heading-card font-medium text-text-primary">Known limits</h3>
              <ul className="flex list-disc flex-col gap-sm pl-lg text-text-secondary">
                {limits.map((limit) => (
                  <li key={limit}>
                    <InlineCode text={limit} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <Source paths={['docs/adr', SOURCES.readme]} />
        </Section>
      </div>
    </div>
  );
}
