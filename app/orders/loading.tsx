import { PageLoadingSkeleton } from '@/components/ui/loading-skeletons';

export default function OrdersLoading() {
  return <PageLoadingSkeleton variant="list" label="Loading your orders…" />;
}
