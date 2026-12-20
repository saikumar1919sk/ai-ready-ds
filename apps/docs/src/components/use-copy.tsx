'use client';

// Copy to the clipboard and say so. The toast is the confirmation; the text that was copied stays on the page.
import { useEffect, useState, type ReactNode } from 'react';
import { Toast } from '@ai-ready-ds/ui';

type Copied = { text: string; ok: boolean; at: number };

export function useCopy(): { copy: (text: string) => Promise<void>; toast: ReactNode } {
  const [copied, setCopied] = useState<Copied | null>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 4000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied({ text, ok: true, at: Date.now() });
    } catch {
      setCopied({ text, ok: false, at: Date.now() });
    }
  };

  const toast = copied ? (
    <Toast
      key={copied.at}
      className="fixed bottom-xl right-xl z-50"
      tone={copied.ok ? 'success' : 'danger'}
      title={copied.ok ? 'Copied' : 'Could not copy'}
      description={copied.ok ? copied.text : `Select “${copied.text}” on the page and copy it by hand.`}
      onDismiss={() => setCopied(null)}
    />
  ) : null;

  return { copy, toast };
}
