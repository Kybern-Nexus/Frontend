'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useSellerUpgradeContext } from '@/components/account/SellerUpgradeModal';

export function useUpgradeToSeller(options?: {
  onSuccessMessage?: (msg: string) => void;
  onErrorMessage?: (msg: string) => void;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const modal = useSellerUpgradeContext();

  function startSellerUpgrade() {
    if (!user) {
      router.push('/login?next=/create-store');
      return;
    }
    if (user.role === 'MERCHANT') {
      router.push('/create-store');
      return;
    }
    modal?.openUpgradeModal(options);
  }

  return {
    isPending: modal?.isUpgrading ?? false,
    isError: false,
    startSellerUpgrade,
  };
}
