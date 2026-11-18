import PaylukTestCheckout from '@/components/commerce/payluk-test-checkout';
import CheckoutShell from '@/components/commerce/checkout-shell';

export const metadata = {
  title: 'Payment test setup | MartsPlaza',
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <CheckoutShell>
      <main className="mx-auto w-[92%] max-w-3xl py-10">
        <h1 className="text-2xl font-bold mb-6">Payment test setup</h1>
        <p className="mb-6">
          Sign in as the merchant or buyer whose test profile you want to set up. This does not
          approve financial KYC or enable seller withdrawals.
        </p>
        <PaylukTestCheckout />
      </main>
    </CheckoutShell>
  );
}
