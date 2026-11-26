'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ShoppingBag, Store, ArrowRight } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import AuthShell from '@/components/auth/AuthShell';

export default function UserTypePage() {
  const router = useRouter();
  const { user, isInitializing, selectUserType, isLoading } = useAuth();
  const [selectedRole, setSelectedRole] = useState<'BUYER' | 'MERCHANT' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isInitializing && !user) {
      router.replace('/');
    }
  }, [isInitializing, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) {
      setError('Please select how you’d like to use MartsPlaza.');
      return;
    }
    setError(null);

    if (user?.role === 'MERCHANT') {
      router.push('/create-store');
      return;
    }
    if (user?.role === 'BUYER' && selectedRole === 'BUYER') {
      router.push('/');
      return;
    }
    try {
      await selectUserType(user?.id || '', selectedRole);
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Could not save role. Please try again.');
    }
  };

  return (
    <AuthShell
      eyebrow="YOUR MARTSPLAZA ACCOUNT"
      title="Make MartsPlaza yours."
      subtitle="Your email is verified. Choose how you’d like to get started."
      backLink="/"
      backLabel="← Keep exploring"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="w-14 h-14 rounded-full bg-[var(--lime)] flex items-center justify-center text-[#1A1A1A] shadow-sm">
          <Check className="w-7 h-7 stroke-[3]" />
        </div>

        {error && (
          <InlineAlert
            as="div"
            role="alert"
            className="p-3 rounded-[8px] bg-[var(--red-soft)] border border-[var(--red)]/30 text-[var(--red)] text-xs font-semibold"
          >
            {error}
          </InlineAlert>
        )}

        <fieldset className="space-y-3">
          <legend className="text-xs font-bold text-[var(--ink)] mb-2">
            How will you use MartsPlaza?
          </legend>

          <label
            onClick={() => setSelectedRole('BUYER')}
            className={`flex items-start gap-3.5 p-4 rounded-[12px] border transition cursor-pointer select-none ${
              selectedRole === 'BUYER'
                ? 'bg-[var(--peach)] border-[var(--orange)] shadow-xs'
                : 'border-[var(--line)] bg-[var(--surface)] hover:border-[var(--line-strong)]'
            }`}
          >
            <input
              type="radio"
              name="role"
              value="BUYER"
              checked={selectedRole === 'BUYER'}
              onChange={() => setSelectedRole('BUYER')}
              className="mt-1 text-[var(--orange)] focus:ring-[var(--orange)]"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 font-black text-sm text-[var(--ink)]">
                <ShoppingBag className="w-4 h-4 text-[var(--orange)]" />
                <span>I’m here to shop</span>
              </div>
              <p className="text-xs text-[var(--muted)] leading-relaxed mt-1">
                Discover products, talk price and buy from independent stores.
              </p>
            </div>
          </label>

          <label
            onClick={() => setSelectedRole('MERCHANT')}
            className={`flex items-start gap-3.5 p-4 rounded-[12px] border transition cursor-pointer select-none ${
              selectedRole === 'MERCHANT'
                ? 'bg-[var(--peach)] border-[var(--orange)] shadow-xs'
                : 'border-[var(--line)] bg-[var(--surface)] hover:border-[var(--line-strong)]'
            }`}
          >
            <input
              type="radio"
              name="role"
              value="MERCHANT"
              checked={selectedRole === 'MERCHANT'}
              onChange={() => setSelectedRole('MERCHANT')}
              className="mt-1 text-[var(--orange)] focus:ring-[var(--orange)]"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 font-black text-sm text-[var(--ink)]">
                <Store className="w-4 h-4 text-[var(--orange)]" />
                <span>I want to sell</span>
              </div>
              <p className="text-xs text-[var(--muted)] leading-relaxed mt-1">
                Set up your store, list products and reach customers with 24/7 AI negotiation. You
                can shop too.
              </p>
            </div>
          </label>
        </fieldset>

        <p className="text-[11px] text-[var(--muted)] leading-relaxed">
          Choose one to continue. You can open a store later if you start as a buyer.
        </p>

        <button
          type="submit"
          disabled={!selectedRole || isLoading}
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-[10px] bg-[var(--action-bg)] text-[var(--action-text)] font-extrabold text-xs sm:text-sm hover:brightness-110 active:scale-[0.99] transition shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span>{isLoading ? 'Saving choice...' : 'Save role & continue'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>
    </AuthShell>
  );
}
