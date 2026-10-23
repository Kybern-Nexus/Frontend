import { Metadata } from 'next';
import ExplorePage from './explore/page';

export const metadata: Metadata = {
  title: 'MartsPlaza | Your market. Your people. Your kind of deal.',
  description:
    'A general-purpose marketplace built around independent stores and real connections across Nigeria.',
};

export default function Home() {
  return <ExplorePage />;
}
