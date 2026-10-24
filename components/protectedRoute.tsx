'use client';
import { useContext, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AuthContext } from '@/context/authContext';
export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const auth = useContext(AuthContext);
  const router = useRouter();
  useEffect(() => {
    if (!auth?.isInitializing && auth?.user?.role !== 'MERCHANT')
      router.replace(auth?.user ? '/' : '/login');
  }, [auth?.isInitializing, auth?.user, router]);
  return auth?.user?.role === 'MERCHANT' ? <>{children}</> : null;
}
