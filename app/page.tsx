import SignUp from './(auth)/signup/page';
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
