'use client';

import ErrorStateView from '@/components/ui/ErrorStateView';

export default function ProductError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorStateView
      kind="error"
      title="This product couldn’t load right now."
      description="We ran into a temporary issue loading this product. Try again in a moment."
      digest={error.digest}
      onRetry={reset}
    />
  );
}
