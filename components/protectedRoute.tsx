'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { getUserRole } from '@/utils/auth';

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    const role = getUserRole();

    if (role !== 'merchant') {
      toast.error('Only merchants can access this page');
      router.push('/');
    }
  }, [router]);

  return <>{children}</>;
}
