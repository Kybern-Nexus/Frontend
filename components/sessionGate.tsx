'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getUserProfile } from '@/utils/api';
import axios from 'axios';
export default function SessionGate() {
  const router = useRouter();
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    getUserProfile()
      .then(() => router.refresh())
      .catch((error) => {
        if (axios.isAxiosError(error) && error.response?.status === 401) router.replace('/login');
        else setUnavailable(true);
      });
  }, [router]);
  return (
    <p>
      {unavailable
        ? 'Session service unavailable. Please reload to retry.'
        : 'Checking your session…'}
    </p>
  );
}
