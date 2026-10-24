'use client';

import React, { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import MobileNavBar from '@/components/navigation/MobileNavBar';
import SocialFeed from '@/components/feed/SocialFeed';

function ExploreContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [searchQuery, setSearchQuery] = useState(initialQuery);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <PlatformHeader currentSearch={searchQuery} onSearch={(q) => setSearchQuery(q)} />

      <div className="flex-1 pb-16 md:pb-0">
        <SocialFeed initialQuery={searchQuery} onQueryChange={setSearchQuery} />
      </div>

      <PlatformFooter />
      <MobileNavBar />
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--paper)]" />}>
      <ExploreContent />
    </Suspense>
  );
}
