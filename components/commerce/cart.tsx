'use client';
import { InlineAlert } from '@/components/ui/inline-alert';
import { NotificationListSkeleton } from '@/components/ui/loading-skeletons';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Package, ShieldCheck, ShoppingBag, Store } from 'lucide-react';
import { BagIcon } from '@/components/icon/FeedIcons';
import CheckoutShell from './checkout-shell';
import styles from './checkout.module.css';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import api, { invalidateCSRF } from '@/config/axiosConfig';
import StoreCreditPicker from './store-credit-picker';
import FulfilmentPicker from '@/components/commerce/fulfilment-picker';
import { FulfilmentChoice } from '@/lib/fulfilment';
import { cartSession } from '@/lib/cart-session';
import { useAuth } from '@/hooks/useAuth';
import { publicImagePath, publicImageLoader } from '@/components/media/product-image';

type Item = {
  key: string;
  product_id: string;
  variant_id: string;
  unit_id: string;
  product_name: string;
  product_image_url?: string | null;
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
type Promotion = {
  revision: number;
  title: string;
  discount_minor: number;
  status: 'review_only' | 'unavailable';
  paid_merchandise_minor?: number;
  message?: string;
};
type Cart = {
  revision: number;
  stores: {
    store_id: string;
    store_name: string;
    store_logo_url?: string | null;
    items: Item[];
    promotion?: Promotion | null;
  }[];
};
const path = '/api/v1/commerce/cart';
const money = (amount: number | bigint) =>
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

export function BuyNowButton({
  selection,
  buttonClassName,
  label = 'Buy now',
}: {
  selection?: { product_id: string; variant_id: string; unit_id: string; quantity: string };
  buttonClassName?: string;
  label?: string;
}) {
  const router = useRouter();
  const cache = useQueryClient();
  const [errorMsg, setErrorMsg] = useState('');
  const mutation = useMutation({
    mutationFn: async () => {
      if (!selection) throw new Error('Select an available option first.');
      const data = await cartSession<Cart>();
      return api.put(`${path}/items`, { ...selection, expected_revision: data.revision });
    },
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ['market-cart'] });
      router.push('/cart');
    },
    onError: (error) => {
      setErrorMsg(failure(error));
    },
  });

  return (
    <>
      <button
        type="button"
        disabled={!selection || mutation.isPending}
        className={
          buttonClassName ??
          'inline-flex min-h-[38px] items-center justify-center rounded-lg bg-[var(--orange)] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-95 disabled:opacity-50 cursor-pointer'
        }
        onClick={() => {
          setErrorMsg('');
          mutation.mutate();
        }}
      >
        {mutation.isPending ? 'Preparing checkout…' : label}
      </button>
      {errorMsg && (
        <div
          role="alert"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-red-400/50 bg-[var(--ink)] px-4 py-2 text-xs font-medium text-[var(--paper)] shadow-lg"
        >
          {errorMsg}
        </div>
      )}
    </>
  );
}

export function AddToCart({
  selection,
  agreementId,
  appearance = 'default',
  buttonClassName,
}: {
  selection?: { product_id: string; variant_id: string; unit_id: string; quantity: string };
  agreementId?: string;
  appearance?: 'default' | 'feed';
  buttonClassName?: string;
}) {
  const { user, isInitializing } = useAuth();
  const cache = useQueryClient();
  const [message, setMessage] = useState('');
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 3500);
    return () => clearTimeout(timer);
  }, [message]);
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
    <div className={appearance === 'feed' ? 'min-w-0' : 'space-y-2'}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={mutation.isPending}
          className={
            buttonClassName ??
            'rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)]'
          }
          onClick={() => {
            setMessage('');
            mutation.mutate();
          }}
        >
          {mutation.isPending ? 'Adding…' : 'Add to cart'}
          {appearance === 'feed' && <BagIcon size={14} className="shrink-0" />}
        </button>
        {appearance !== 'feed' && (
          <Link
            className="inline-flex min-h-[38px] items-center justify-center rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--ink)] transition hover:border-[var(--orange)] hover:text-[var(--orange)] whitespace-nowrap"
            href="/cart"
          >
            View cart
          </Link>
        )}
      </div>
      {message && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full border border-[var(--line-strong)] bg-[var(--ink)] px-4 py-2 text-xs font-medium text-[var(--paper)] shadow-lg"
        >
          <span>{message}</span>
          <Link
            href="/cart"
            className="font-semibold underline underline-offset-2 text-[var(--orange)] whitespace-nowrap"
          >
            View cart
          </Link>
        </div>
      )}
    </div>
  );
}

function QuantityEditor({
  item,
  disabled,
  onApply,
}: {
  item: Item;
  disabled: boolean;
  onApply: (quantity: string) => void;
}) {
  const inputId = useId();
  const [quantity, setQuantity] = useState(item.quantity);
  const [error, setError] = useState('');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = quantity.trim();
    if (!/^\d+(?:\.\d{1,6})?$/.test(value) || !/[1-9]/.test(value)) {
      setError('Enter a positive quantity with at most six decimal places.');
      return;
    }
    setError('');
    onApply(value);
  }
  return (
    <form
      className={styles.quantityForm}
      onSubmit={submit}
      aria-label={`Update quantity for ${item.product_name} · ${item.variant_name}`}
    >
      <label htmlFor={inputId}>
        Quantity <span className={styles.caption}>({item.unit_name})</span>
      </label>
      <div className={styles.quantityControls}>
        <input
          id={inputId}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          maxLength={30}
          aria-label={`Quantity for ${item.product_name} · ${item.variant_name}`}
          value={quantity}
          disabled={disabled}
          onChange={(event) => {
            setQuantity(event.target.value);
            setError('');
          }}
        />
        <button
          className={`${styles.button} ${styles.secondary}`}
          type="submit"
          disabled={disabled || quantity.trim() === item.quantity}
        >
          Apply quantity
        </button>
      </div>
      {error && (
        <InlineAlert as="p" role="alert" className={styles.quantityError}>
          {error}
        </InlineAlert>
      )}
    </form>
  );
}

export default function CartWorkspace() {
  const [credits, setCredits] = useState<Record<string, number>>({});
  const [acceptedPromotions, setAcceptedPromotions] = useState<Record<string, boolean>>({});
  const promotionKey = (store: Cart['stores'][number]) =>
    `${store.store_id}:${store.promotion?.revision}:${store.promotion?.discount_minor}`;
  const { user, isInitializing } = useAuth();
  const cache = useQueryClient();
  const router = useRouter();
  const pendingCommand = useRef<{
    fingerprint: string;
    client_id: string;
    submit_client_id: string;
  } | null>(null);
  const key = ['market-cart', user?.id ?? 'guest'];
  const cart = useQuery<Cart>({
    queryKey: key,
    enabled: !isInitializing,
    queryFn: async (): Promise<Cart> => (await cartSession<Cart>()) as Cart,
    staleTime: 10_000,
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
  const quantity = useMutation({
    mutationFn: ({ item, value }: { item: Item; value: string }) =>
      api.put(`${path}/items`, {
        product_id: item.product_id,
        variant_id: item.variant_id,
        unit_id: item.unit_id,
        quantity: value,
        expected_revision: cart.data?.revision,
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
        ...(store.promotion?.status === 'review_only' && acceptedPromotions[promotionKey(store)]
          ? {
              apply_promotion: true,
              expected_promotion_revision: store.promotion.revision,
              expected_discount_minor: store.promotion.discount_minor,
            }
          : {}),
        store_credit_minor: credits[`${user?.id}:${store.store_id}`] ?? 0,
        expected_revision: cart.data?.revision,
        expected_totals: Object.fromEntries(
          store.items.map((item) => [item.key, item.total_minor])
        ),
      };
      const fingerprint = JSON.stringify([user?.id, request]);
      if (pendingCommand.current?.fingerprint !== fingerprint)
        pendingCommand.current = {
          fingerprint,
          client_id: crypto.randomUUID(),
          submit_client_id: crypto.randomUUID(),
        };
      const created = (
        await api.post<{ id: string }>(`${path}/checkouts`, {
          ...request,
          client_id: pendingCommand.current.client_id,
        })
      ).data;
      return (
        await api.post<{ id: string; reference?: string }>(
          `${path}/checkouts/${created.id}/submit`,
          {
            client_id: pendingCommand.current.submit_client_id,
          }
        )
      ).data;
    },
    onSuccess: async (order) => {
      pendingCommand.current = null;
      await cache.invalidateQueries({ queryKey: key });
      await cache.invalidateQueries({ queryKey: ['checkout-orders', user?.id] });
      await cache.invalidateQueries({ queryKey: ['saved-delivery-address'] });
      router.push(`/orders/${encodeURIComponent(order.reference || order.id)}`);
    },
    onError: (_error, { store }) => {
      void cache.invalidateQueries({ queryKey: key });
      void cache.invalidateQueries({ queryKey: ['store-fulfilment', store.store_id] });
    },
  });
  const selectionCount =
    cart.data?.stores.reduce((count, store) => count + store.items.length, 0) ?? 0;
  return (
    <CheckoutShell>
      <main className={styles.main}>
        <div className={styles.top}>
          <div>
            <span className={styles.eyebrow}>Good finds, all together</span>
            <h1>Your cart</h1>
            {cart.data && !cart.isError && (
              <p className={styles.caption}>
                {selectionCount} selection{selectionCount === 1 ? '' : 's'} ·{' '}
                {cart.data.stores.length} store{cart.data.stores.length === 1 ? '' : 's'}
              </p>
            )}
          </div>
          <Link className={styles.link} href="/">
            Explore products <ArrowRight className="inline h-4 w-4" />
          </Link>
        </div>
        <div className={styles.columns}>
          <div className={styles.stack}>
            {isInitializing ? (
              <NotificationListSkeleton />
            ) : (
              <>
                {!user && (
                  <div className={styles.notice}>
                    Your cart will carry over when you sign in on this browser.{' '}
                    <Link href="/login" className={styles.link}>
                      Sign in to checkout
                    </Link>{' '}
                    or{' '}
                    <Link href="/sign-up" className={styles.link}>
                      create an account
                    </Link>
                    .
                  </div>
                )}
                <div className={styles.toolbar}>
                  <span className={styles.caption}>Review each store before continuing.</span>
                  <button className={styles.link} onClick={() => void cart.refetch()}>
                    Refresh cart
                  </button>
                </div>
                {cart.isPending && <NotificationListSkeleton />}
                {cart.isError && (
                  <div className={styles.alert}>
                    <InlineAlert as="p" role="alert">
                      {failure(cart.error, 'loaded')}
                    </InlineAlert>
                    {!user && guestUnavailable(cart.error) && (
                      <>
                        <p>This starts an empty guest cart.</p>
                        <button
                          type="button"
                          className={styles.link}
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
                  <InlineAlert as="p" className={styles.alert} role="alert">
                    Could not start a new guest cart. Refresh and try again.
                  </InlineAlert>
                )}
                {quantity.isError && (
                  <InlineAlert as="p" className={styles.alert} role="alert">
                    {failure(quantity.error)} Quantities must match the store’s selling units and
                    available stock.
                  </InlineAlert>
                )}
                {remove.isError && (
                  <InlineAlert as="p" className={styles.alert} role="alert">
                    {failure(remove.error)}
                  </InlineAlert>
                )}
                {review.isError && (
                  <InlineAlert as="p" className={styles.alert} role="alert">
                    {axios.isAxiosError(review.error) &&
                    typeof review.error.response?.data?.detail === 'string'
                      ? review.error.response.data.detail
                      : 'Checkout could not be prepared. Refresh and review your cart before trying again.'}
                  </InlineAlert>
                )}
                {!cart.isError && cart.data?.stores.length === 0 && (
                  <section className={`${styles.card} ${styles.empty}`}>
                    <Package size={36} aria-hidden="true" />
                    <h2>Your cart is empty.</h2>
                    <p>
                      Your next good find is waiting. Discover independent stores and add something
                      you love.
                    </p>
                    <Link className={styles.button} href="/">
                      Discover MartsPlaza
                    </Link>
                  </section>
                )}
                {!cart.isError &&
                  cart.data?.stores.map((store) => {
                    const knownSubtotal = store.items.every((item) => item.total_minor !== null)
                      ? store.items.reduce(
                          (total, item) => total + BigInt(item.total_minor!),
                          BigInt(0)
                        )
                      : null;
                    return (
                      <section
                        key={store.store_id}
                        aria-label={`Cart from ${store.store_name}`}
                        className={styles.card}
                      >
                        <div className={styles.storeHead}>
                          <div className={styles.identity}>
                            <span className={styles.avatar}>
                              {(() => {
                                const raw = store.store_logo_url;
                                const src = raw ? publicImagePath(raw) : null;
                                return src ? (
                                  <Image
                                    src={src}
                                    alt={store.store_name}
                                    width={44}
                                    height={44}
                                    className="w-full h-full object-cover"
                                    loader={publicImageLoader}
                                  />
                                ) : (
                                  <Store size={23} aria-hidden="true" />
                                );
                              })()}
                            </span>
                            <h2>{store.store_name}</h2>
                          </div>
                          <span className={styles.pill}>Separate checkout</span>
                        </div>
                        {store.items.map((item) => (
                          <article key={item.key} className={styles.item}>
                            <span className={styles.productIcon}>
                              {(() => {
                                const raw = item.product_image_url;
                                const src = raw ? publicImagePath(raw) : null;
                                return src ? (
                                  <Image
                                    src={src}
                                    alt={item.product_name}
                                    width={56}
                                    height={64}
                                    className="w-full h-full object-cover"
                                    loader={publicImageLoader}
                                  />
                                ) : (
                                  <Package size={23} aria-hidden="true" />
                                );
                              })()}
                            </span>
                            <div className={styles.itemDetails}>
                              <h3>
                                <Link href={`/product/${item.product_id}`}>
                                  {item.product_name}
                                </Link>
                              </h3>
                              <p>
                                {item.variant_name} · {item.quantity} {item.unit_name}
                              </p>
                              <p className={styles.caption}>
                                {item.agreement_id ? 'Agreed price' : 'Current listed price'}
                              </p>
                              {item.agreement_id ? (
                                <p className={styles.caption}>
                                  Agreed quantity is fixed. Discuss a new offer to change it.
                                </p>
                              ) : (
                                <QuantityEditor
                                  key={`${item.key}:${item.quantity}`}
                                  item={item}
                                  disabled={
                                    quantity.isPending ||
                                    remove.isPending ||
                                    review.isPending ||
                                    cart.isFetching
                                  }
                                  onApply={(value) => quantity.mutate({ item, value })}
                                />
                              )}
                              {item.expires_at && (
                                <p className={styles.caption}>
                                  Agreement valid until {new Date(item.expires_at).toLocaleString()}
                                </p>
                              )}
                              {item.terms?.conditions && <p>Conditions: {item.terms.conditions}</p>}
                              {item.terms?.delivery_note && <p>{item.terms.delivery_note}</p>}
                              {item.notice && (
                                <p className={styles.notice} role="status">
                                  {item.notice}
                                </p>
                              )}
                            </div>
                            <div className={styles.itemAction}>
                              <strong className={styles.price}>
                                {item.total_minor === null
                                  ? 'Price needs review'
                                  : money(item.total_minor)}
                              </strong>
                              <button
                                disabled={remove.isPending || quantity.isPending}
                                className={styles.link}
                                aria-label={`Remove ${item.product_name} from cart`}
                                onClick={() => remove.mutate(item)}
                              >
                                Remove
                              </button>
                            </div>
                          </article>
                        ))}
                        <div className={styles.subtotal}>
                          <div>
                            <span className={styles.caption}>Goods subtotal</span>
                            <strong>
                              {knownSubtotal === null ? 'Price needs review' : money(knownSubtotal)}
                            </strong>
                          </div>
                        </div>
                        {user && (
                          <StoreCreditPicker
                            key={`${user.id}:${store.store_id}`}
                            principal={user.id}
                            store={store.store_id}
                            selected={credits[`${user.id}:${store.store_id}`] ?? 0}
                            choose={(minor) =>
                              setCredits((previous) => ({
                                ...previous,
                                [`${user.id}:${store.store_id}`]: minor,
                              }))
                            }
                          />
                        )}
                        {store.promotion && (
                          <section
                            aria-label={`Promotion from ${store.store_name}`}
                            className="rounded-lg border border-[var(--line)] p-4 my-4 space-y-2"
                          >
                            <h3 className="font-bold">{store.promotion.title}</h3>
                            {store.promotion.status === 'review_only' ? (
                              <>
                                <label className="block">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(acceptedPromotions[promotionKey(store)])}
                                    onChange={(e) =>
                                      setAcceptedPromotions({
                                        ...acceptedPromotions,
                                        [promotionKey(store)]: e.target.checked,
                                      })
                                    }
                                  />{' '}
                                  Use this store promotion: save{' '}
                                  {money(store.promotion.discount_minor)}
                                </label>
                                {acceptedPromotions[promotionKey(store)] && (
                                  <p>
                                    Goods after promotion:{' '}
                                    <strong>
                                      {money(store.promotion.paid_merchandise_minor!)}
                                    </strong>
                                  </p>
                                )}
                                <p className={styles.caption}>
                                  Applies to eligible goods only. Final charges still need
                                  confirmation.
                                </p>
                              </>
                            ) : (
                              <p>
                                {store.promotion.message} You can review checkout without this
                                promotion.
                              </p>
                            )}
                          </section>
                        )}
                        {user ? (
                          <FulfilmentPicker
                            storeId={store.store_id}
                            storeName={store.store_name}
                            disabled={
                              review.isPending ||
                              quantity.isPending ||
                              remove.isPending ||
                              cart.isFetching ||
                              cart.isError ||
                              store.items.some(
                                (item) =>
                                  item.availability !== 'available' || item.total_minor === null
                              )
                            }
                            onReview={(fulfilment) => review.mutate({ store, fulfilment })}
                          />
                        ) : (
                          <Link href="/login" className={styles.link}>
                            Sign in to review checkout from {store.store_name}
                          </Link>
                        )}
                        <p className={`${styles.caption} mt-4`}>
                          Delivery or pickup and any charges must be confirmed before payment.
                        </p>
                      </section>
                    );
                  })}
              </>
            )}
          </div>
          <aside className={`${styles.card} ${styles.guide}`} aria-label="How checkout works">
            <span className={styles.eyebrow}>A little clarity</span>
            <h2>One store at a time.</h2>
            <p>Each store has its own checkout. Everything else stays safely in your cart.</p>
            <div className={styles.notice}>
              <ShieldCheck size={22} aria-hidden="true" />
              <span>
                Adding products does not create a hold. Existing agreement reservations retain their
                original deadline. Payment secures stock by default. Availability and agreed prices
                are checked again before confirmation.
              </span>
            </div>
            <p>
              Delivery is shown when you choose how to receive your items. You can review your
              selection before taking the next step.
            </p>
          </aside>
        </div>
      </main>
    </CheckoutShell>
  );
}
