'use client';

// A section whose page is not written yet still gets a designed state, never a blank area.
import { useRouter } from 'next/navigation';
import { Button, EmptyState } from '@ai-ready-ds/ui';

export function SectionPlaceholder({ label }: { label: string }) {
  const router = useRouter();
  return (
    <EmptyState
      title={`${label} is not written yet`}
      description="This phase ships the site shell and the Home page. The facts for this section already exist in the registry and will be rendered here next."
      action={<Button onClick={() => router.push('/')}>Go to Home</Button>}
    />
  );
}
