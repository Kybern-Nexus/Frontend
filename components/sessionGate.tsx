'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getUserProfile } from '@/utils/api';
import axios from 'axios';
import { PageLoadingSkeleton } from '@/components/ui/loading-skeletons';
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
    <PageLoadingSkeleton
      variant="session"
      error={unavailable}
      label={
        unavailable
          ? 'Session service unavailable. Please reload to retry.'
          : 'Restoring your MartsPlaza session…'
      }
    />
  );
}
