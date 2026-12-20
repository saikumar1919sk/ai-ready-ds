import * as React from 'react';
import { z } from 'zod';
import { Button } from '../components/button';
import { cx } from '../lib/cx';

export const quarantinedContentSchema = z.object({
  content: z.string().describe('The untrusted text, exactly as retrieved. It is rendered as plain text and never interpreted.'),
  source: z.string().describe('Where it came from, as a noun phrase a reviewer understands, with no capital and no full stop: "support thread 8841", "the customer\'s email of 18 December". The component puts "From" before it and a full stop after it: "From support thread 8841."'),
  detectedAt: z.string().describe('When it was quarantined, as an ISO 8601 timestamp.'),
  defaultExpanded: z.boolean().default(false),
  reported: z.boolean().default(false).describe('A reviewer has reported it as safe. It stays quarantined until that is reviewed.'),
});

export type QuarantinedContentProps = z.input<typeof quarantinedContentSchema> & {
  onReport?: () => void;
  className?: string;
};

/**
 * Text the agent retrieved but does not trust, such as a suspected prompt injection.
 * Shown for review, never executed. The dashed border, monospace type and written label are fixed.
 */
export function QuarantinedContent({ content, source, detectedAt, defaultExpanded = false, reported = false, onReport, className }: QuarantinedContentProps) {
  const [expanded, setExpanded] = React.useState(defaultExpanded);
  const [isReported, setReported] = React.useState(reported);
  const textId = React.useId();
  const state = [isReported ? 'reported' : 'default', expanded && 'expanded'].filter(Boolean).join(' ');
  return (
    <section
      data-ds="quarantined-content"
      data-state={state}
      role="note"
      aria-label="Quarantined untrusted content"
      className={cx('flex flex-col gap-sm rounded-inset border-2 border-dashed border-trust-untrusted bg-surface-raised p-md', className)}
    >
      <p className="font-mono text-data text-trust-untrusted">Untrusted. Quarantined. Shown for review, never executed.</p>
      {/* Plain text only: React escapes it, and nothing here turns it into markup or a link. */}
      <p id={textId} className={cx('whitespace-pre-wrap break-words font-mono text-data text-text-secondary', !expanded && 'line-clamp-2')}>
        {content}
      </p>
      <p className="text-label text-text-muted">
        From {source}. Detected <time dateTime={detectedAt}>{detectedAt}</time>.
      </p>
      <div className="flex flex-wrap items-center gap-sm">
        <Button size="sm" aria-expanded={expanded} aria-controls={textId} onClick={() => setExpanded((e) => !e)}>
          {expanded ? 'Show less' : 'Show full text'}
        </Button>
        {isReported ? (
          <p role="status" className="text-label text-text-secondary">
            Reported as safe. It stays quarantined until a reviewer confirms.
          </p>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setReported(true);
              onReport?.();
            }}
          >
            Report as safe
          </Button>
        )}
      </div>
    </section>
  );
}
