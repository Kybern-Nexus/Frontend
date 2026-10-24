'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import api, { invalidateCSRF } from '@/config/axiosConfig';
import FulfilmentPicker from '@/components/commerce/fulfilment-picker';
import { FulfilmentChoice } from '@/lib/fulfilment';
import { cartSession } from '@/lib/cart-session';
import { useAuth } from '@/hooks/useAuth';

type Item = {
  key: string;
  product_name: string;
  variant_name: string;
  unit_name: string;
  quantity: string;
  agreement_id: string | null;
  total_minor: number | null;
  availability: string;
  notice?: string;
  expires_at?: string;
  terms?: { conditions: string; delivery_note: string };
};
type Cart = { revision: number; stores: { store_id: string; store_name: string; items: Item[] }[] };
const path = '/api/v1/commerce/cart';
const money = (amount: number) =>
  `₦${(BigInt(amount) / BigInt(100)).toLocaleString('en-NG')}.${(BigInt(amount) % BigInt(100)).toString().padStart(2, '0')}`;
function guestUnavailable(error: unknown) {
  return (
    axios.isAxiosError(error) && error.response?.data?.detail?.code === 'guest_session_unavailable'
  );
}
function failure(error: unknown, action: 'loaded' | 'updated' = 'updated') {
  if (guestUnavailable(error))
    return 'Your guest cart session is no longer available. Start a new guest cart before continuing or signing in.';
  if (axios.isAxiosError(error) && error.response?.status === 401)
    return 'Sign in again to access your account cart.';
  if (axios.isAxiosError(error) && error.response?.status === 429)
    return 'Please wait before trying again.';
  if (axios.isAxiosError(error) && error.response?.status === 409)
    return 'Your cart or this selection changed. Refresh and review before trying again.';
  return `Your cart could not be ${action}. Please try again.`;
}

export function AddToCart({
  selection,
  agreementId,
}: {
  selection?: { product_id: string; variant_id: string; unit_id: string; quantity: string };
  agreementId?: string;
}) {
  const { user, isInitializing } = useAuth();
  const cache = useQueryClient();
  const [message, setMessage] = useState('');
  const mutation = useMutation({
    mutationFn: async () => {
      const data = await cartSession<Cart>();
      return agreementId
        ? api.post(`${path}/agreements/${agreementId}`, { expected_revision: data.revision })
        : api.put(`${path}/items`, { ...selection, expected_revision: data.revision });
    },
    onSuccess: () => {
      setMessage('Added to your cart. Stock is secured by payment.');
      void cache.invalidateQueries({ queryKey: ['market-cart'] });
    },
    onError: (error) => {
      setMessage(failure(error));
      void cache.invalidateQueries({ queryKey: ['market-cart'] });
    },
  });
  if (isInitializing) return null;
  if (!user && agreementId)
    return (
      <Link className="underline" href="/login">
        Sign in to add to cart
      </Link>
    );
  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={mutation.isPending}
        className="rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)]"
        onClick={() => {
          setMessage('');
          mutation.mutate();
        }}
      >
        {mutation.isPending ? 'Adding…' : 'Add to cart'}
      </button>
      <Link className="ml-4 underline" href="/cart">
        View cart
      </Link>
      <p role="status">{message}</p>
    </div>
  );
}

export default function CartWorkspace() {
  const { user, isInitializing } = useAuth();
  const cache = useQueryClient();
  const router = useRouter();
  const pendingCommand = useRef<{ fingerprint: string; client_id: string } | null>(null);
  const key = ['market-cart', user?.id ?? 'guest'];
  const cart = useQuery({
    queryKey: key,
    enabled: !isInitializing,
    queryFn: () => cartSession<Cart>(),
    gcTime: 0,
    retry: false,
  });
  const resetGuest = useMutation({
    mutationFn: async () => api.post(`${path}/session/reset`),
    onSuccess: () => {
      invalidateCSRF();
      void cache.invalidateQueries({ queryKey: key });
    },
    onError: () => {
      void cache.invalidateQueries({ queryKey: key });
    },
  });
  const remove = useMutation({
    mutationFn: async (item: Item) =>
      api.delete(`${path}/items/${item.key}`, {
        params: { expected_revision: cart.data?.revision },
      }),
    onSettled: () => {
      void cache.invalidateQueries({ queryKey: key });
    },
  });
  const review = useMutation({
    mutationFn: async ({
      store,
      fulfilment,
    }: {
      store: Cart['stores'][number];
      fulfilment: FulfilmentChoice | null;
    }) => {
      const request = {
        store_id: store.store_id,
        fulfilment,
        expected_revision: cart.data?.revision,
        expected_totals: Object.fromEntries(
          store.items.map((item) => [item.key, item.total_minor])
        ),
      };
      const fingerprint = JSON.stringify([user?.id, request]);
      if (pendingCommand.current?.fingerprint !== fingerprint)
        pendingCommand.current = { fingerprint, client_id: crypto.randomUUID() };
      return (
        await api.post<{ id: string }>(`${path}/checkouts`, {
          ...request,
          client_id: pendingCommand.current.client_id,
        })
      ).data;
    },
    onSuccess: (result) => router.push(`/cart/checkouts/${result.id}`),
    onError: (_error, { store }) => {
      void cache.invalidateQueries({ queryKey: key });
      void cache.invalidateQueries({ queryKey: ['store-fulfilment', store.store_id] });
    },
  });
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-3xl font-bold">Your cart</h1>
      <Link className="underline" href="/">
        Explore products
      </Link>
      <p>
        Each store has its own checkout. Adding products does not hold stock. Payment secures stock.
      </p>
      {isInitializing ? (
        <p role="status">Loading your session…</p>
      ) : (
        <>
          {!user && (
            <p>
              Your cart will carry over when you sign in on this browser.{' '}
              <Link href="/login" className="underline">
                Sign in to checkout
              </Link>{' '}
              or{' '}
              <Link href="/sign-up" className="underline">
                create an account
              </Link>
              .
            </p>
          )}
          <button className="underline" onClick={() => void cart.refetch()}>
            Refresh cart
          </button>
          {cart.isPending && <p role="status">Loading your cart…</p>}
          {cart.isError && (
            <div className="space-y-2">
              <p role="alert">{failure(cart.error, 'loaded')}</p>
              {!user && guestUnavailable(cart.error) && (
                <>
                  <p>This starts an empty guest cart.</p>
                  <button
                    type="button"
                    className="underline"
                    disabled={resetGuest.isPending}
                    onClick={() => resetGuest.mutate()}
                  >
                    Start a new guest cart
                  </button>
                </>
              )}
            </div>
          )}
          {resetGuest.isError && (
            <p role="alert">Could not start a new guest cart. Refresh and try again.</p>
          )}
          {remove.isError && <p role="alert">{failure(remove.error)}</p>}
          {review.isError && (
            <p role="alert">
              Checkout could not be prepared. Refresh and review your cart before trying again.
            </p>
          )}
          {!cart.isError && cart.data?.stores.length === 0 && <p>Your cart is empty.</p>}
          {!cart.isError &&
            cart.data?.stores.map((store) => (
              <section
                key={store.store_id}
                aria-label={`Cart from ${store.store_name}`}
                className="space-y-4 rounded border p-4"
              >
                <h2 className="text-xl font-semibold">{store.store_name}</h2>
                {store.items.map((item) => (
                  <article key={item.key} className="space-y-2 border-b pb-4">
                    <h3 className="font-semibold">{item.product_name}</h3>
                    <p>
                      {item.variant_name} · {item.quantity} {item.unit_name}
                    </p>
                    <p>
                      {item.total_minor === null ? 'Price needs review' : money(item.total_minor)} ·{' '}
                      {item.agreement_id ? 'Agreed price' : 'Current listed price'}
                    </p>
                    {item.expires_at && (
                      <p>Agreement valid until {new Date(item.expires_at).toLocaleString()}</p>
                    )}
                    {item.terms?.conditions && <p>Conditions: {item.terms.conditions}</p>}
                    {item.terms?.delivery_note && <p>{item.terms.delivery_note}</p>}
                    {item.notice && <p role="status">{item.notice}</p>}
                    <button
                      disabled={remove.isPending}
                      className="underline"
                      aria-label={`Remove ${item.product_name} from cart`}
                      onClick={() => remove.mutate(item)}
                    >
                      Remove
                    </button>
                  </article>
                ))}
                {user ? (
                  <FulfilmentPicker
                    storeId={store.store_id}
                    storeName={store.store_name}
                    disabled={
                      review.isPending ||
                      remove.isPending ||
                      cart.isFetching ||
                      cart.isError ||
                      store.items.some(
                        (item) => item.availability !== 'available' || item.total_minor === null
                      )
                    }
                    onReview={(fulfilment) => review.mutate({ store, fulfilment })}
                  />
                ) : (
                  <Link href="/login" className="underline">
                    Sign in to review checkout from {store.store_name}
                  </Link>
                )}
                <p>Delivery or pickup and any charges must be confirmed before payment.</p>
              </section>
            ))}
        </>
      )}
    </main>
  );
}
