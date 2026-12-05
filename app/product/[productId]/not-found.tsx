import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import ErrorStateView from '@/components/ui/ErrorStateView';

export default function ProductNotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <PlatformHeader />
      <div className="flex-1">
        <ErrorStateView kind="product-404" />
      </div>
      <PlatformFooter />
    </div>
  );
}
