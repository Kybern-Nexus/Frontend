'use client';
import { useContext, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AuthContext } from '@/context/authContext';
import { getUserProfile } from '@/utils/api';

export default function CallbackPage() {
  const router = useRouter();
  const auth = useContext(AuthContext);
  const setUser = auth?.setUser;
  useEffect(() => {
    window.history.replaceState(null, '', '/callback');
    let active = true;
    getUserProfile()
      .then((user) => {
        if (!active) return;
        setUser?.(user);
        router.replace(
          user.role === 'MERCHANT' ? '/seller' : user.role === 'BUYER' ? '/' : '/user-type'
        );
      })
      .catch(() => {
        if (active) router.replace('/login');
      });
    return () => {
      active = false;
    };
  }, [router, setUser]);
  return <p>Completing Google sign-in…</p>;
}
