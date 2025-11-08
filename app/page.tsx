import { Metadata } from 'next';
import Homepage from './(home)/home/page';

export const metadata: Metadata = {
  title: 'Home | MartsPlaza',
  description: 'MartsPlaza Home',
};
export default function Home() {
  return (
    <>
      <h2>
        <Homepage />
      </h2>
    </>
  );
}
