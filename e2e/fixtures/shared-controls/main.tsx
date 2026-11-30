import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RefundFunding } from '../../../components/commerce/refund-funding';
import { Dropdown } from '../../../components/ui/dropdown';
import { ConfirmationDialog } from '../../../components/ui/confirmation-dialog';
import { InlineAlert } from '../../../components/ui/inline-alert';
import { ToastViewport } from '../../../components/ui/toast-viewport';
import { notify } from '../../../lib/feedback';
import 'react-toastify/dist/ReactToastify.css';
import CustomSelect from '@/components/ui/customSelect';

function Fixture() {
  const [delivery, setDelivery] = useState('');
  const [open, setOpen] = useState(false);
  const [submitted, setSubmitted] = useState('');
  const select = useRef<HTMLSelectElement>(null);
  return (
    <main>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(new FormData(event.currentTarget).get('delivery') as string);
        }}
      >
        <label>
          Delivery method
          <CustomSelect
            label="Choose delivery"
            value={delivery}
            name="delivery"
            required
            options={[
              { value: 'pickup', label: 'Store pickup' },
              { value: 'shipping', label: 'MartsPlaza delivery' },
            ]}
            onChange={(value) => setDelivery(value)}
          />
        </label>
        <label>
          Unavailable
          <CustomSelect
            label="Status"
            value="unavailable"
            options={[
              {
                value: 'unavailable',
                label: 'Unavailable',
              },
            ]}
            onChange={() => {}}
            name="disabled"
            disabled
          />
        </label>
        <button type="submit">Save</button>
        <button type="reset">Reset</button>
        <button type="button" onClick={() => select.current?.focus()}>
          Focus delivery
        </button>
      </form>
      <output aria-label="Submitted delivery">{submitted}</output>
      <Dropdown
        open={open}
        onOpenChange={setOpen}
        trigger={(props) => <button {...props}>Account actions</button>}
      >
        <a href="#orders" onClick={() => setOpen(false)}>
          My orders
        </a>
        <button disabled>Unavailable action</button>
        <button onClick={() => setOpen(false)}>Sign out</button>
      </Dropdown>
      <button>Outside</button>
      <FeedbackFixture />
    </main>
  );
}
createRoot(document.getElementById('root')!).render(
  location.pathname === '/refund-funding' ? (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <RefundFunding principalKey="synthetic-merchant" />
    </QueryClientProvider>
  ) : (
    <Fixture />
  )
);

function FeedbackFixture() {
  const [open, setOpen] = useState(false);
  const [fail, setFail] = useState(false);
  const [count, setCount] = useState(0);
  return (
    <section aria-label="Feedback controls">
      <InlineAlert id="payment-error">
        Payment could not be verified. Retry verification before paying again.
      </InlineAlert>
      <InlineAlert variant="success">Settings saved.</InlineAlert>
      <button onClick={() => notify.success('Store settings saved.')}>Success notification</button>
      <button onClick={() => notify.error('Could not save settings.', { id: 'shared-error' })}>
        Error notification
      </button>
      <button onClick={() => notify.error({ private: 'provider-secret-must-not-render' })}>
        Invalid notification
      </button>
      <button
        onClick={() => {
          setFail(false);
          setOpen(true);
        }}
      >
        Delete example
      </button>
      <button
        onClick={() => {
          setFail(true);
          setOpen(true);
        }}
      >
        Fail example
      </button>
      <output aria-label="Confirmed actions">{count}</output>
      <ConfirmationDialog
        open={open}
        title="Delete example product"
        description="This removes the named example product."
        confirmLabel="Delete product"
        destructive
        onCancel={() => setOpen(false)}
        onConfirm={async () => {
          if (fail) throw new Error('private-provider-error-not-for-display');
          await new Promise((resolve) => setTimeout(resolve, 1000));
          setCount((value) => value + 1);
          setOpen(false);
        }}
      />
      <button onClick={() => notify.dismiss('shared-error')}>Clear named error</button>
      <ToastViewport />
    </section>
  );
}
