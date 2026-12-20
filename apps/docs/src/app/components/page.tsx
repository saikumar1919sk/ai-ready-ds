import type { Metadata } from 'next';
import { ContractIndex } from '../../components/contract-index';
import { KINDS } from '../../lib/contracts';
import { sections } from '../../lib/nav';

export const metadata: Metadata = { title: KINDS.component.label };

export default function Page() {
  const summary = sections.find((section) => section.slug === KINDS.component.route)?.summary ?? '';
  return <ContractIndex kind="component" summary={summary} />;
}
