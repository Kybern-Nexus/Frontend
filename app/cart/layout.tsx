import type { ReactNode } from 'react';
import { privateMetadata } from '@/lib/server/site';
export const metadata = privateMetadata;
export const dynamic = 'force-dynamic';
export default function PrivateLayout({ children }: { children: ReactNode }) {
  return children;
}
