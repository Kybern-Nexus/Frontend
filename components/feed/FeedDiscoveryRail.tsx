'use client';

import React from 'react';
import Link from 'next/link';
import { Sparkles, ChevronRight, MessageSquare, ArrowRight } from 'lucide-react';
import type { FeedStore } from '@/lib/feed';
import StorePicker from '@/components/stores/store-picker';
import { useRouter } from 'next/navigation';

export default function FeedDiscoveryRail({ stores }: { stores: FeedStore[] }) {
  const router = useRouter();
  return (
    <aside className="sticky top-[88px] pt-1 hidden lg:block min-w-0">
      {/* Intro Card */}
      <div className="relative overflow-hidden rounded-2xl bg-[var(--featured-surface)] text-[var(--featured-text)] p-5 border border-[var(--featured-border)]">
        <span className="text-[9px] uppercase tracking-[1.4px] font-bold text-[var(--lime)] block mb-2">
          A market full of people
        </span>
        <h2 className="text-xl font-extrabold leading-tight tracking-tight">
          Behind every find,
          <br />
          there’s a store.
        </h2>
        <p className="text-xs leading-relaxed text-[var(--featured-muted)] mt-2.5 max-w-[210px]">
          Tap a store’s name to step inside their shop. Everything there is theirs.
        </p>

        {/* Decorative Watermark */}
        <div className="absolute -right-4 -bottom-6 opacity-15 pointer-events-none text-[var(--lime)] rotate-[-12deg]">
          <Sparkles className="w-28 h-28 stroke-[1]" />
        </div>
      </div>

      {/* Meet Stores Section */}
      <section className="mt-7">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
          <h3 className="text-xs font-bold text-[var(--ink)]">Meet a few stores</h3>
          <span className="text-[10px] text-[var(--muted)]">Stores in this feed</span>
        </div>

        <div className="my-3 text-xs">
          <StorePicker
            onChange={(store) => {
              if (store) router.push(`/store/${store.id}`);
            }}
          />
        </div>
        <div className="flex flex-col divide-y divide-[var(--line)]">
          {stores.map((store) => (
            <Link
              key={store.id}
              href={`/store/${store.id}`}
              className="py-3 flex items-center justify-between gap-3 group transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-[var(--peach)] text-[var(--orange)] text-xs font-bold flex items-center justify-center shrink-0 border border-[var(--line)]">
                  {store.initials}
                </div>
                <div className="min-w-0 leading-tight">
                  <strong className="text-xs font-bold text-[var(--ink)] group-hover:text-[var(--orange)] transition-colors block truncate">
                    {store.name}
                  </strong>
                  <small className="text-[10px] text-[var(--muted)] block mt-0.5">
                    {store.location}
                  </small>
                </div>
              </div>
              <span className="text-[11px] font-bold text-[var(--orange)] flex items-center gap-0.5 shrink-0 group-hover:translate-x-0.5 transition-transform">
                Visit <ChevronRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* PricePal Conversation Help Card */}
      <div className="py-5 my-4 border-y border-[var(--line)]">
        <div className="flex items-start gap-2.5 text-[var(--ink)]">
          <MessageSquare className="w-4 h-4 text-[var(--orange)] shrink-0 mt-0.5" />
          <strong className="text-xs font-bold leading-snug">
            Good conversations make good deals.
          </strong>
        </div>
        <p className="text-[11px] text-[var(--muted)] leading-relaxed mt-2.5">
          PricePal helps you talk price on negotiable products. You’ll always review clear terms
          before agreeing.
        </p>
        <Link
          href="/messages"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--orange)] hover:underline mt-2.5"
        >
          Try a conversation <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Discovery Footer */}
      <div className="text-[11px] text-[var(--muted)] leading-relaxed mt-4">
        <div className="flex items-center gap-2">
          <span
            aria-disabled="true"
            title="Coming soon"
            className="hover:text-[var(--ink)] underline"
          >
            About MartsPlaza
          </span>
          <span>·</span>
          <span
            aria-disabled="true"
            title="Coming soon"
            className="hover:text-[var(--ink)] underline"
          >
            Get help
          </span>
        </div>
        <Link
          href="/account/preferences"
          className="text-[var(--orange)] underline inline-block mt-3"
        >
          Discovery preferences
        </Link>
        <p className="text-[10px] mt-2">MartsPlaza · A general-purpose marketplace.</p>
        <small className="text-[10px] text-[var(--muted)]/80 block mt-0.5">
          Likes and saves currently stay on this device.
        </small>
      </div>
    </aside>
  );
}
