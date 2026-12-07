'use client';

import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import SocialFeed from '@/components/feed/SocialFeed';

function HomeContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [searchQuery, setSearchQuery] = useState(initialQuery);

  return (
    <div className="min-h-screen md:h-[100dvh] md:overflow-hidden flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <PlatformHeader currentSearch={searchQuery} onSearch={(q) => setSearchQuery(q)} />

      <div className="flex-1 min-h-0 md:overflow-hidden pb-16 md:pb-0">
        <SocialFeed
          initialQuery={searchQuery}
          onQueryChange={setSearchQuery}
          footer={<PlatformFooter />}
        />
      </div>

      <div className="md:hidden">
        <PlatformFooter />
      </div>
    </div>
  );
}

export default function Marketplace() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--paper)]" />}>
      <HomeContent />
    </Suspense>
  );
}
