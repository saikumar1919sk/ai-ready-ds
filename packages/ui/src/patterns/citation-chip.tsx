import * as React from 'react';
import { z } from 'zod';
import { cx } from '../lib/cx';

export const citationChipSchema = z.object({
  index: z.number().int().min(1).describe('The citation number, matching the marker in the text.'),
  title: z.string().describe('The source the claim rests on.'),
  trust: z.enum(['grounded', 'inferred', 'unverified']).describe('grounded: quoted from a retrieved source. inferred: the model reasoned to it. unverified: a source was named but not checked.'),
  href: z.string().optional().describe('Link to the source. Without it the chip is plain text.'),
});

export type CitationChipProps = z.input<typeof citationChipSchema> & { className?: string };

const WORD = { grounded: 'Grounded', inferred: 'Inferred', unverified: 'Unverified' } as const;
const MARK = { grounded: 'bg-trust-grounded', inferred: 'bg-trust-inferred', unverified: 'bg-trust-unverified' } as const;

/** Says where a claim came from and how far to trust it. Untrusted content has its own pattern. */
export function CitationChip({ index, title, trust, href, className }: CitationChipProps) {
  const classes = cx(
    'inline-flex h-control-sm max-w-full items-center gap-sm rounded-pill border border-border-subtle bg-surface-subtle px-md text-label text-text-primary',
    href && 'hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus',
    className,
  );
  const body = (
    <>
      <span aria-hidden="true" className={cx('size-sm shrink-0 rounded-pill', MARK[trust])} />
      <span className="font-mono text-data text-text-secondary">{index}</span>
      <span className="truncate">{title}</span>
      <span className="text-text-secondary">{WORD[trust]}</span>
    </>
  );
  return href ? (
    <a data-ds="citation-chip" data-state={trust} href={href} className={classes}>
      {body}
    </a>
  ) : (
    <span data-ds="citation-chip" data-state={trust} className={classes}>
      {body}
    </span>
  );
}
