'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Store } from 'lucide-react';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { notify } from '@/lib/feedback';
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
        notify.error(msg);
        return;
      }
      callbacks?.onErrorMessage?.('Could not upgrade account.');
      notify.error('Could not upgrade account.');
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
      <ConfirmationDialog
        open={open}
        title="Open your store on MartsPlaza"
        description={
          <>
            This will upgrade your buyer account to a seller account and take you to store setup.
            You&apos;ll still be able to shop with the same account.
          </>
        }
        icon={<Store className="h-5 w-5" />}
        confirmLabel="Continue to store setup"
        pendingLabel="Upgrading…"
        busy={mutation.isPending}
        error={mutation.isError ? 'Could not upgrade account. Please try again.' : undefined}
        onCancel={() => setOpen(false)}
        onConfirm={() => mutation.mutate()}
      />
    </SellerUpgradeContext.Provider>
  );
}
