'use client';

import ErrorStateView from '@/components/ui/ErrorStateView';

export default function RootError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorStateView kind="error" digest={error.digest} onRetry={reset} />;
}
