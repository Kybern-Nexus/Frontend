import SignUp from './(auth)/sign-up/page';
import { redirect } from 'next/navigation';
export default function Home() {
  redirect('/home');
  return (
    <>
      <h2>
        <SignUp />
      </h2>
    </>
  );
}
