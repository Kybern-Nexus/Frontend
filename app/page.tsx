import SignUp from './(auth)/sign-up/page';
import { redirect } from 'next/navigation';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Home | MartsPlaza',
  description: 'MartsPlaza Home',
};
export default function Home() {
  redirect('/home');
  return (
    <>
      <h2>
        <Home />
      </h2>
    </>
  );
}
