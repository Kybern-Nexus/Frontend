'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { useStore } from '@/hooks/useStore';
import apiClient from '@/config/axiosConfig';
import SellerLogo from '@/components/seller/sellerLogo';

export default function StoreLogo() {
  const router = useRouter();
  const { user } = useAuth();
  const { formData, setFormData, createStore } = useStore();
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const finished = useRef(false);
  const created = useRef<string | null>(null);
  const owned = useQuery({
    queryKey: ['onboarding-store', user?.id],
    enabled: !!user,
    queryFn: async () => {
      try {
        return (await apiClient.get('/api/v1/store/store')).data.data;
      } catch (e: unknown) {
        if ((e as { response?: { status: number } }).response?.status === 404) return null;
        throw e;
      }
    },
    retry: false,
  });
  useEffect(() => {
    if (
      !finished.current &&
      !owned.isPending &&
      !owned.isError &&
      !owned.data &&
      !formData.store_name.trim()
    )
      router.replace('/create-store');
  }, [owned.isPending, owned.isError, owned.data, formData.store_name, router]);
  async function submit(withLogo: boolean) {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      if (!created.current)
        created.current = owned.data?.id ?? (await createStore(formData)).data.id;
      if (withLogo && file) {
        const body = new FormData();
        body.append('file', file);
        await apiClient.post('/api/v1/media/merchant/store-logo', body);
      }
      finished.current = true;
      setFormData({
        store_name: '',
        description: '',
        logo_url: '',
        location: { address: '', state: '', lga: '', city: '' },
        store_status: 'ACTIVE',
      });
      router.replace('/store');
    } catch (e: unknown) {
      const failure = e as { response?: { data?: { detail?: unknown } }; message?: string };
      setError(
        typeof failure.response?.data?.detail === 'string'
          ? failure.response.data.detail
          : failure.message || 'Could not finish setup. Retry, or continue without a logo.'
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <main className="mx-auto max-w-xl space-y-6 p-8">
      <h1 className="text-2xl font-semibold">Add your store logo</h1>
      <p>
        A logo is optional. Your store is saved before its image uploads; you can retry an image
        without creating another store.
      </p>
      <SellerLogo onSelect={setFile} />
      {error && <p role="alert">{error}</p>}
      {owned.isError && (
        <p role="alert">Could not check your store. Please reload before continuing.</p>
      )}
      <button
        disabled={pending || owned.isPending || owned.isError}
        onClick={() => submit(true)}
        className="rounded bg-orange-700 px-5 py-3 text-white disabled:opacity-50"
      >
        {pending ? 'Saving…' : 'Save & continue'}
      </button>
      <button
        disabled={pending || owned.isPending || owned.isError}
        onClick={() => submit(false)}
        className="ml-6 underline"
      >
        Skip for later
      </button>
    </main>
  );
}
