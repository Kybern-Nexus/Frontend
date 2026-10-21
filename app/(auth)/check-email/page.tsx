import Link from 'next/link';
import AuthLogo from '@/components/icon/authLogo';

export default function CheckEmail() {
  return (
    <main className="background min-h-screen px-4 py-12">
      <div className="flex justify-center">
        <AuthLogo />
      </div>
      <section className="mx-auto mt-12 max-w-lg rounded-3xl border border-gray-200 bg-white p-8 text-center">
        <h1 className="text-2xl font-semibold">Check your email</h1>
        <p className="mt-4 text-gray-600">
          If an eligible account uses that address, we’ve sent password reset instructions. Follow
          the link in the email to choose a new password.
        </p>
        <p className="mt-4 text-sm text-gray-600">
          Check your spam folder too. When testing locally with Mailpit, open your local mailbox to
          find the email.
        </p>
        <div className="mt-6 flex justify-center gap-6">
          <Link href="/forgot-password" className="underline">
            Try another email
          </Link>
          <Link href="/login" className="underline">
            Back to sign in
          </Link>
        </div>
      </section>
    </main>
  );
}
