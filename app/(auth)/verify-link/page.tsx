'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

function VerifyLinkRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const token = searchParams.get('token');
    if (token) {
      router.replace(`/verify-successful?token=${encodeURIComponent(token)}`);
    } else {
      router.replace('/verify-email');
    }
  }, [router, searchParams]);

  return null;
}

export default function VerifyLink() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--paper)]" />}>
      <VerifyLinkRedirect />
    </Suspense>
  );
}
