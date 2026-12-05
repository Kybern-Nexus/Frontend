'use client';

import ErrorStateView from '@/components/ui/ErrorStateView';

export default function StoreError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorStateView
      kind="error"
      title="This store couldn’t load right now."
      description="We ran into a temporary issue loading this storefront. Try again in a moment."
      digest={error.digest}
      onRetry={reset}
    />
  );
}
