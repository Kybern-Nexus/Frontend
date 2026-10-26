import type { ReactNode } from 'react';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import styles from './checkout.module.css';

export default function CheckoutShell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.page}>
      <PlatformHeader />
      {children}
      <PlatformFooter />
    </div>
  );
}
