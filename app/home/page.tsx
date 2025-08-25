// app/home/page.tsx
import { RoutesHomepage } from '@/components/home/routes';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'HOME | MartsPlaza',
  description: 'MartsPlaza Home',
};

export default function HomePage() {
  return <RoutesHomepage />;
}
