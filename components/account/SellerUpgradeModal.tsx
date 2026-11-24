'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Store, X, ArrowRight } from 'lucide-react';
import { toast } from 'react-toastify';
import api, { invalidateCSRF } from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';

interface UpgradeCallbacks {
  onSuccessMessage?: (msg: string) => void;
  onErrorMessage?: (msg: string) => void;
}

interface SellerUpgradeContextValue {
  openUpgradeModal: (callbacks?: UpgradeCallbacks) => void;
  isUpgrading: boolean;
}

const SellerUpgradeContext = createContext<SellerUpgradeContextValue | null>(null);

export function useSellerUpgradeContext() {
  return useContext(SellerUpgradeContext);
}

export function SellerUpgradeProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, setUser } = useAuth();
  const [open, setOpen] = useState(false);
  const [callbacks, setCallbacks] = useState<UpgradeCallbacks | undefined>(undefined);

  const mutation = useMutation({
    mutationFn: async () => (await api.post('/api/v1/auth/role/upgrade')).data,
    onSuccess: async (data) => {
      const nextUser = data?.user_data
        ? { ...user, ...data.user_data, role: 'MERCHANT' as const }
        : user
          ? { ...user, role: 'MERCHANT' as const, has_store: false }
          : null;
      if (nextUser) {
        setUser(nextUser);
      }
      invalidateCSRF();
      await queryClient.invalidateQueries({ queryKey: ['user-profile'] });
      callbacks?.onSuccessMessage?.('Upgraded to seller account. Redirecting to store setup…');
      setOpen(false);
      router.push('/create-store');
      router.refresh();
    },
    onError: (err) => {
      if (isAxiosError(err)) {
        const status = err.response?.status;
        const detail = err.response?.data?.detail;
        if (status === 409) {
          if (user && user.role !== 'MERCHANT') {
            setUser({ ...user, role: 'MERCHANT' });
          }
          setOpen(false);
          router.push('/create-store');
          router.refresh();
          return;
        }
        const msg = typeof detail === 'string' ? detail : 'Could not upgrade account.';
        callbacks?.onErrorMessage?.(msg);
        toast.error(msg);
        return;
      }
      callbacks?.onErrorMessage?.('Could not upgrade account.');
      toast.error('Could not upgrade account.');
    },
  });

  const openUpgradeModal = useCallback((nextCallbacks?: UpgradeCallbacks) => {
    setCallbacks(nextCallbacks);
    setOpen(true);
  }, []);

  return (
    <SellerUpgradeContext.Provider
      value={{
        openUpgradeModal,
        isUpgrading: mutation.isPending,
      }}
    >
      {children}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="seller-upgrade-modal-title"
          onClick={() => {
            if (!mutation.isPending) setOpen(false);
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--peach)] text-[var(--orange)]">
                <Store className="h-5 w-5" />
              </div>
              <button
                type="button"
                disabled={mutation.isPending}
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-[var(--paper)] hover:text-[var(--ink)] disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h2
              id="seller-upgrade-modal-title"
              className="mt-4 text-lg font-extrabold tracking-tight text-[var(--ink)]"
            >
              Open your store on MartsPlaza
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              This will upgrade your buyer account to a seller account and take you to store setup.
              You&apos;ll still be able to shop with the same account.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={mutation.isPending}
                onClick={() => setOpen(false)}
                className="rounded-xl border border-[var(--line)] bg-transparent px-4 py-2.5 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--paper)] disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={mutation.isPending}
                onClick={() => mutation.mutate()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--action-bg)] px-4 py-2.5 text-xs font-bold text-[var(--action-text)] transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
              >
                <span>{mutation.isPending ? 'Upgrading…' : 'Continue to store setup'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </SellerUpgradeContext.Provider>
  );
}
