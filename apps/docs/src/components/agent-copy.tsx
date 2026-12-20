'use client';

// The two things on /for-agents that are copied: an address and the starter prompt. Before NEXT_PUBLIC_SITE_URL is
// set the site has no fixed address, so both use the address the page was opened at, which is the site itself.
import { useEffect, useState } from 'react';
import { Copy } from 'lucide-react';
import { Button } from '@ai-ready-ds/ui';
import { useCopy } from './use-copy';

function useOrigin(site: string) {
  const [origin, setOrigin] = useState(site);
  useEffect(() => {
    if (!site) setOrigin(window.location.origin);
  }, [site]);
  return origin;
}

export function CopyAddress({ site, path }: { site: string; path: string }) {
  const address = `${useOrigin(site)}${path}`;
  const { copy, toast } = useCopy();
  return (
    <div className="flex items-center gap-sm px-lg py-sm">
      <code className="min-w-0 flex-1 break-all font-mono text-data text-text-primary">{address}</code>
      <Button size="sm" variant="ghost" aria-label={`Copy the address ${path}`} onClick={() => copy(address)}>
        <Copy aria-hidden="true" className="size-icon" />
      </Button>
      {toast}
    </div>
  );
}

export function StarterPrompt({ site }: { site: string }) {
  const origin = useOrigin(site);
  const prompt = `Build this screen with the design system at ${origin || 'this site'}. Read ${origin}/llms.txt first, then follow it.`;
  const { copy, toast } = useCopy();
  return (
    <section
      aria-label="Starter prompt"
      className="flex flex-col gap-md rounded-glass border border-border-glass bg-surface-glass px-lg py-md shadow-glass backdrop-blur-glass md:flex-row md:items-center"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-xs">
        <p className="text-label text-text-secondary">Starter prompt</p>
        <p className="text-text-primary">{prompt}</p>
      </div>
      <Button variant="primary" onClick={() => copy(prompt)}>
        Copy prompt
      </Button>
      {toast}
    </section>
  );
}
