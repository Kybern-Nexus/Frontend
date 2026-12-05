'use client';

import ErrorStateView from '@/components/ui/ErrorStateView';

export default function SellerError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorStateView kind="workspace-error" digest={error.digest} onRetry={reset} />;
}
