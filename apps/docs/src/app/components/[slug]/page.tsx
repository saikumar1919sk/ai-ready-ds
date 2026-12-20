// One page per component contract. The list comes from packages/ui/src/contracts.ts: a new contract gets its page here with no other edit.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContractPage } from '../../../components/contract-page';
import { contractsOf, findContract } from '../../../lib/contracts';

type Params = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return contractsOf('component').map((contract) => ({ slug: contract.name }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const contract = findContract('component', slug);
  return { title: contract?.title, description: contract?.description };
}

export default async function Page({ params }: Params) {
  const { slug } = await params;
  const contract = findContract('component', slug);
  if (!contract) notFound();
  return <ContractPage contract={contract} />;
}
