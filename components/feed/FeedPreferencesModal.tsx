'use client';

import React from 'react';
import { X, Sparkles } from 'lucide-react';
import { FEED_CATEGORIES } from '@/lib/sample-catalog';

interface FeedPreferencesModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCategory: string;
  onSelectCategory: (category: string) => void;
}

export default function FeedPreferencesModal({
  isOpen,
  onClose,
  currentCategory,
  onSelectCategory,
}: FeedPreferencesModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feed-pref-title"
    >
      <div
        className="w-full max-w-md bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] rounded-2xl p-6 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-1 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--peach)]/40 transition-colors"
          aria-label="Close dialog"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-2 mb-2">
          <div className="w-7 h-7 rounded-lg bg-[var(--peach)] text-[var(--orange)] flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <h2 id="feed-pref-title" className="text-lg font-bold">
            A feed that feels more like you.
          </h2>
        </div>

        <p className="text-xs text-[var(--muted)] leading-relaxed mb-5">
          Choose an interest to explore its product posts. You can always return to the general
          feed. Private conversations are not used for cross-store recommendations.
        </p>

        {/* Categories */}
        <div className="flex flex-wrap gap-2 mb-6">
          {FEED_CATEGORIES.map(({ label }) => {
            const isActive = currentCategory === label;
            return (
              <button
                key={label}
                onClick={() => {
                  onSelectCategory(label);
                  onClose();
                }}
                className={`px-3.5 py-2 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[var(--orange)] text-[var(--action-text)] border-[var(--orange)] shadow-xs'
                    : 'bg-[var(--paper)] text-[var(--ink)] border-[var(--line)] hover:border-[var(--line-strong)]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-[var(--muted)] border-t border-[var(--line)] pt-3 leading-tight">
          This preview filters its sample posts. It does not run a live recommendation system.
        </p>
      </div>
    </div>
  );
}
