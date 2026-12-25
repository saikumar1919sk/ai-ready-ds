'use client';

// The install command with a copy button. It sits on the glass rail, on a tinted inset.
// The registry address is NEXT_PUBLIC_SITE_URL when it is set, and otherwise the address the page was opened at.
import { Copy } from 'lucide-react';
import { Button } from '@ai-ready-ds/ui';
import { useCopy } from './use-copy';
import { useOrigin } from './use-origin';

export function InstallCommand({ site, path }: { site: string; path: string }) {
  const command = `npx shadcn@latest add ${useOrigin(site)}${path}`;
  const { copy, toast } = useCopy();
  return (
    <div className="flex items-start gap-sm rounded-inset bg-surface-tint px-md py-sm">
      <code className="min-w-0 flex-1 break-all font-mono text-data text-text-primary">{command}</code>
      <Button size="sm" variant="ghost" aria-label="Copy the install command" onClick={() => copy(command)}>
        <Copy aria-hidden="true" className="size-icon" />
      </Button>
      {toast}
    </div>
  );
}
