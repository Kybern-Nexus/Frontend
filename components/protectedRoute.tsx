'use client';
import { ReactNode, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { getUserRole } from '@/utils/auth';

interface Props {
  requiredRole: string;
  children: ReactNode;
}

export default function ProtectedRoute({ requiredRole, children }: Props) {
  const router = useRouter();

  useEffect(() => {
    const role = getUserRole();

    if (!role) {
      toast.error('choose a role');
      router.push('/sign-up');
      return;
    }

    if (role !== requiredRole) {
      toast.error('you must be a merchant to access this page.');
      router.push('/');
    }
  }, [router, requiredRole]);

  return <>{children}</>;
}
