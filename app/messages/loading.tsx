import { PageLoadingSkeleton } from '@/components/ui/loading-skeletons';

export default function MessagesLoading() {
  return <PageLoadingSkeleton variant="list" label="Loading conversations…" />;
}
