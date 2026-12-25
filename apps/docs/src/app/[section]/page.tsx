import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SectionPlaceholder } from '../../components/section-placeholder';
import { sections } from '../../lib/nav';

type Params = { params: Promise<{ section: string }> };

export const dynamicParams = false;

// Sections with a page of their own (app/<slug>/page.tsx) are not placeholders.
const WRITTEN: ReadonlySet<string> = new Set(['tokens', 'components', 'patterns', 'for-agents', 'proof']);

export function generateStaticParams() {
  return sections.filter((section) => !WRITTEN.has(section.slug)).map((section) => ({ section: section.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { section: slug } = await params;
  return { title: sections.find((section) => section.slug === slug)?.label };
}

export default async function SectionPage({ params }: Params) {
  const { section: slug } = await params;
  const section = sections.find((candidate) => candidate.slug === slug);
  if (!section) notFound();
  return (
    <div className="flex flex-col gap-lg">
      <div className="flex flex-col gap-sm">
        <h1 className="text-heading-page font-semibold text-text-primary">{section.label}</h1>
        <p className="max-w-prose text-text-secondary">{section.summary}</p>
      </div>
      <SectionPlaceholder label={section.label} />
    </div>
  );
}
