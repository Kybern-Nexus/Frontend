'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { NotificationListSkeleton } from '@/components/ui/loading-skeletons';
import { FormEvent, useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Star } from 'lucide-react';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import CheckoutShell from '@/components/commerce/checkout-shell';
import CustomSelect from '../ui/customSelect';

type Review = {
  id: string;
  target_kind: 'product' | 'store';
  target_id?: string;
  rating: number;
  body: string;
  author: string;
};
const card = 'rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 space-y-5';
const button =
  'inline-flex items-center justify-center rounded-xl bg-[var(--orange)] px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50';
function failure(error: unknown) {
  const detail = isAxiosError(error) ? error.response?.data?.detail : null;
  return typeof detail === 'string'
    ? detail
    : 'This could not be saved. Check your feedback and try again.';
}

function Thread({ review }: { review: Review }) {
  const { user } = useAuth();
  const cache = useQueryClient();
  const [page, setPage] = useState(1);
  const [body, setBody] = useState('');
  const [command, setCommand] = useState<string>();
  const [reason, setReason] = useState('abuse');
  const comments = useQuery({
    queryKey: ['review-comments', review.id, page],
    queryFn: async () =>
      (
        await api.get<{ items: { id: string; author: string; body: string; photos?: string[] }[] }>(
          `/api/v1/reviews/threads/${review.id}/comments`,
          { params: { page } }
        )
      ).data,
  });
  const permission = useQuery({
    queryKey: ['review-participant', user?.id, review.id],
    enabled: Boolean(user),
    retry: false,
    queryFn: async () =>
      (
        await api.get<{ can_comment: boolean; can_add_photo: boolean; hidden: boolean }>(
          `/api/v1/reviews/threads/${review.id}/me`
        )
      ).data,
  });
  const followup = useMutation({
    mutationFn: async () => {
      const clientId = command ?? crypto.randomUUID();
      setCommand(clientId);
      return api.post(`/api/v1/reviews/threads/${review.id}/comments`, {
        client_id: clientId,
        body,
      });
    },
    onSuccess: async () => {
      setBody('');
      setCommand(undefined);
      await cache.invalidateQueries({ queryKey: ['review-comments', review.id] });
    },
  });
  const report = useMutation({
    mutationFn: () => api.post(`/api/v1/reviews/threads/${review.id}/reports`, { reason }),
  });
  return (
    <article className={card}>
      <div className="flex justify-between">
        <strong>{review.author}</strong>
        <span aria-label={`${review.rating} out of 5 stars`}>
          {'★'.repeat(review.rating)}
          {'☆'.repeat(5 - review.rating)}
        </span>
      </div>
      <p className="whitespace-pre-wrap">{review.body}</p>
      <small>Verified purchase · original review preserved</small>
      {permission.data?.hidden && (
        <p role="status">
          This review is hidden by moderation. Your original feedback is preserved.
        </p>
      )}
      {comments.isError && !permission.data?.hidden && (
        <InlineAlert as="p" role="alert">
          The review thread could not be loaded.
        </InlineAlert>
      )}
      {comments.data?.items.map((c) => (
        <div key={c.id} className="border-t border-[var(--line)] pt-3">
          <strong>{c.author}</strong>
          <p className="whitespace-pre-wrap">{c.body}</p>
          <div className="flex flex-wrap gap-3">
            {c.photos?.map((url) => (
              <a key={url} href={url} target="_blank" rel="noopener noreferrer">
                <Image
                  src={url}
                  alt={c.body}
                  width={240}
                  height={240}
                  unoptimized
                  className="rounded-lg object-contain max-w-full"
                />
              </a>
            ))}
          </div>
        </div>
      ))}
      <div className="flex gap-3">
        {page > 1 && (
          <button className={button} onClick={() => setPage(page - 1)}>
            Previous comments
          </button>
        )}
        {comments.data?.items.length === 20 && (
          <button className={button} onClick={() => setPage(page + 1)}>
            More comments
          </button>
        )}
      </div>
      {permission.data?.can_comment && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            followup.mutate();
          }}
        >
          <label className="block">
            Add a follow-up
            <textarea
              className="block w-full rounded-lg border p-3 bg-[var(--surface)]"
              value={body}
              disabled={followup.isPending}
              minLength={1}
              maxLength={2000}
              required
              onChange={(e) => {
                setBody(e.target.value);
                setCommand(undefined);
              }}
            />
          </label>
          <button className={button} disabled={followup.isPending}>
            Publish comment
          </button>
          {followup.isError && (
            <InlineAlert as="p" role="alert">
              {failure(followup.error)}
            </InlineAlert>
          )}
        </form>
      )}
      {permission.data?.can_add_photo && <PhotoFollowup reviewId={review.id} />}
      {user && (
        <details>
          <summary>Report this review</summary>
          <label>
            Reason
            <CustomSelect
              value={reason}
              onChange={(value) => setReason(value)}
              options={[
                { value: 'abuse', label: 'Abuse' },
                { value: 'personal_information', label: 'Personal information' },
                { value: 'spam', label: 'Spam' },
                { value: 'other', label: 'Other' },
              ]}
            />
          </label>
          <button className={button} disabled={report.isPending} onClick={() => report.mutate()}>
            Record report
          </button>
          {report.isSuccess && (
            <p role="status">Report recorded. Reporting does not change the original review.</p>
          )}
          {report.isError && (
            <InlineAlert as="p" role="alert">
              {failure(report.error)}
            </InlineAlert>
          )}
        </details>
      )}
    </article>
  );
}

function PhotoFollowup({ reviewId }: { reviewId: string }) {
  const form = useRef<HTMLFormElement>(null);
  const cache = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [ack, setAck] = useState(false);
  const [command, setCommand] = useState<string>();
  const photo = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('Choose a photo');
      const id = command ?? crypto.randomUUID();
      setCommand(id);
      const data = new FormData();
      data.append('file', file);
      data.append('caption', caption);
      data.append('client_id', id);
      data.append('acknowledged', String(ack));
      return api.post(`/api/v1/reviews/threads/${reviewId}/photos`, data);
    },
    onSuccess: async () => {
      form.current?.reset();
      setFile(null);
      setCaption('');
      setAck(false);
      setCommand(undefined);
      await cache.invalidateQueries({ queryKey: ['review-comments', reviewId] });
    },
  });
  return (
    <details>
      <summary>Add a photo follow-up</summary>
      <form
        ref={form}
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          photo.mutate();
        }}
      >
        <p>
          Up to three photos per review. Use a nonanimated JPEG, PNG or WebP without private
          details. Photos and captions become public; your original review stays unchanged.
        </p>
        <label className="block">
          Photo
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            disabled={photo.isPending}
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setCommand(undefined);
            }}
          />
        </label>
        <label className="block">
          Photo caption
          <input
            className="block w-full rounded-lg border p-3 bg-[var(--surface)]"
            value={caption}
            maxLength={2000}
            required
            disabled={photo.isPending}
            onChange={(e) => {
              setCaption(e.target.value);
              setCommand(undefined);
            }}
          />
        </label>
        <label className="block">
          <input
            type="checkbox"
            required
            checked={ack}
            onChange={(e) => setAck(e.target.checked)}
          />{' '}
          I understand this photo and caption will be public.
        </label>
        <button className={button} disabled={photo.isPending || !file || !ack}>
          Publish photo follow-up
        </button>
        {photo.isError && (
          <InlineAlert as="p" role="alert">
            {failure(photo.error)}
          </InlineAlert>
        )}
        {photo.isSuccess && <p role="status">Photo follow-up published.</p>}
      </form>
    </details>
  );
}

export function PublicReviews({ kind, targetId }: { kind: 'product' | 'store'; targetId: string }) {
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ['public-reviews', kind, targetId, page],
    queryFn: async () =>
      (
        await api.get<{ items: Review[]; count: number; average_rating: number | null }>(
          `/api/v1/reviews/${kind}/${targetId}`,
          { params: { page } }
        )
      ).data,
  });
  return (
    <section
      className="space-y-4"
      aria-label={kind === 'product' ? 'Product reviews' : 'Store reviews'}
    >
      <h2 className="text-xl font-bold">
        {kind === 'product' ? 'Product feedback' : 'Store feedback'}
      </h2>
      {query.isPending && <NotificationListSkeleton />}
      {query.isError && (
        <InlineAlert as="p" role="alert">
          Feedback could not be loaded.{' '}
          <button onClick={() => void query.refetch()}>Try again</button>
        </InlineAlert>
      )}
      {query.data && (
        <>
          <p>
            {query.data.count} verified {query.data.count === 1 ? 'review' : 'reviews'}
            {query.data.average_rating !== null
              ? ` · ${query.data.average_rating.toFixed(1)} / 5`
              : ''}
          </p>
          {query.data.items.map((r) => (
            <Thread key={r.id} review={r} />
          ))}
          {query.data.count === 0 && <p>No verified reviews yet.</p>}
          <div className="flex gap-3">
            {page > 1 && (
              <button className={button} onClick={() => setPage(page - 1)}>
                Previous reviews
              </button>
            )}
            {page * 20 < query.data.count && (
              <button className={button} onClick={() => setPage(page + 1)}>
                More reviews
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function FeedbackForm({
  orderId,
  kind,
  targetId,
  name,
  onSaved,
}: {
  orderId: string;
  kind: 'product' | 'store';
  targetId: string;
  name: string;
  onSaved: () => Promise<unknown>;
}) {
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');
  const [ack, setAck] = useState(false);
  const save = useMutation({
    mutationFn: () =>
      api.post(`/api/v1/reviews/purchases/${orderId}/${kind}/${targetId}`, { rating, body }),
    onSuccess: onSaved,
  });
  return (
    <form
      className={card}
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <h2 className="text-xl font-bold">{name}</h2>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-[var(--ink)]">
          {kind === 'product' ? 'How was this product?' : 'How was the store service?'}
        </legend>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {[1, 2, 3, 4, 5].map((n) => {
            const active = n <= rating;
            return (
              <label
                key={n}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                  rating === n
                    ? 'border-[var(--orange)] bg-[var(--orange)]/10 text-[var(--orange)]'
                    : 'border-[var(--line)] bg-transparent text-[var(--muted)] hover:border-[var(--orange)]/60'
                }`}
              >
                <input
                  type="radio"
                  className="sr-only"
                  name={`${kind}-${targetId}-rating`}
                  value={n}
                  checked={rating === n}
                  required
                  onChange={() => setRating(n)}
                />
                <Star
                  className={`h-4 w-4 ${
                    active ? 'fill-[var(--orange)] text-[var(--orange)]' : 'text-[var(--muted)]'
                  }`}
                  aria-hidden="true"
                />
                <span>{n}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <label className="block space-y-2 text-sm font-medium">
        <span>Your feedback</span>
        <textarea
          className="block min-h-[110px] w-full rounded-xl border border-[var(--line)] bg-transparent p-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--orange)] focus:outline-none"
          placeholder="Share what worked well or what could be improved…"
          maxLength={2000}
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
      </label>
      <p className="text-xs text-[var(--muted)]">
        Avoid contact, bank and identity details. Your original rating and text stay unchanged; you
        can add follow-ups.
      </p>
      {rating > 0 && rating <= 2 && (
        <p className="rounded-xl border border-[var(--line)] p-3 text-xs text-[var(--muted)]">
          You may contact the merchant or report a problem first. You can still publish honest
          feedback now.
        </p>
      )}
      <label className="flex items-start gap-2.5 text-sm text-[var(--muted)]">
        <input
          type="checkbox"
          className="mt-1 h-4 w-4 rounded border-[var(--line)] accent-[var(--orange)]"
          checked={ack}
          required
          onChange={(e) => setAck(e.target.checked)}
        />
        <span>I understand this feedback will be public.</span>
      </label>
      <button className={button} disabled={save.isPending || !ack || rating === 0}>
        {save.isPending ? 'Publishing…' : 'Publish review'}
      </button>
      {save.isError && (
        <InlineAlert as="p" role="alert">
          {failure(save.error)}
        </InlineAlert>
      )}
    </form>
  );
}

export function PurchaseReviews({ orderId }: { orderId: string }) {
  const query = useQuery({
    queryKey: ['purchase-reviews', orderId],
    retry: false,
    queryFn: async () => {
      const order = (
        await api.get<{ id: string }>(`/api/v1/commerce/orders/${encodeURIComponent(orderId)}`)
      ).data;
      const eligibility = (
        await api.get<{
          store_id: string;
          products: { id: string; name: string }[];
          reviews: Review[];
        }>(`/api/v1/reviews/purchases/${order.id}/eligibility`)
      ).data;
      return { ...eligibility, order_id: order.id };
    },
  });
  return (
    <CheckoutShell>
      <main className="mx-auto max-w-3xl px-4 py-10 space-y-6">
        <div className="space-y-2">
          <Link
            href={`/orders/${orderId}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--orange)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to your order</span>
          </Link>
          <h1 className="text-3xl font-bold tracking-tight">Review your purchase</h1>
          <p className="text-sm text-[var(--muted)]">
            Product quality and store service are separate experiences. Reviews do not confirm
            receipt, release funds or resolve a dispute.
          </p>
        </div>
        {query.isPending && <p role="status">Checking verified receipt…</p>}
        {query.isError && (
          <InlineAlert as="p" role="alert">
            {failure(query.error)}
          </InlineAlert>
        )}
        {query.data && (
          <>
            {[
              ...query.data.products.map((p) => ({
                kind: 'product' as const,
                targetId: p.id,
                name: p.name,
              })),
              {
                kind: 'store' as const,
                targetId: query.data.store_id,
                name: 'Your store experience',
              },
            ].map((target) => {
              const existing = query.data.reviews.find(
                (r) => r.target_kind === target.kind && r.target_id === target.targetId
              );
              return existing ? (
                <section key={`${target.kind}-${target.targetId}`} className="space-y-3">
                  <h2 className="text-xl font-bold">{target.name}</h2>
                  <Thread review={existing} />
                </section>
              ) : (
                <FeedbackForm
                  key={`${target.kind}-${target.targetId}`}
                  orderId={query.data.order_id}
                  {...target}
                  onSaved={() => query.refetch()}
                />
              );
            })}
          </>
        )}
      </main>
    </CheckoutShell>
  );
}
