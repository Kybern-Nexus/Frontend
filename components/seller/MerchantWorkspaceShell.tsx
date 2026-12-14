'use client';

import React, { Suspense } from 'react';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import MerchantSidebar from './MerchantSidebar';
import FulfilmentReadinessBanner from './FulfilmentReadinessBanner';
import styles from './MerchantDashboard.module.css';

export default function MerchantWorkspaceShell({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)] ${styles.workspaceShell}`}
    >
      <PlatformHeader />
      <div className={styles.workspace}>
        <Suspense fallback={<aside className={styles.workspaceSidebar} />}>
          <MerchantSidebar />
        </Suspense>
        <main className={styles.workspaceMain}>
          <FulfilmentReadinessBanner />
          {children}
          <div className="mt-12">
            <PlatformFooter />
          </div>
        </main>
      </div>
    </div>
  );
}
