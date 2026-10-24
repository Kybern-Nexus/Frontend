import { notFound } from 'next/navigation';
import { backendURL } from '@/lib/server/backend';
import Storefront from '@/components/store/Storefront';
export default async function StorePage({ params }: { params: Promise<{ storeId: string }> }) {
  const { storeId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(storeId)) notFound();
  const result = await fetch(backendURL(`/api/v1/store/public/${storeId}`), { cache: 'no-store' });
  if (result.status === 404) notFound();
  if (!result.ok) throw new Error('Store temporarily unavailable');
  return <Storefront store={await result.json()} />;
}
