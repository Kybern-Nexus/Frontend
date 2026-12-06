import {
  CourierBookingButton,
  MerchantCollectionAction,
  type MerchantOrderRecord,
} from '../../../components/commerce/merchant-orders';
import {
  BuyerLifecycle,
  MerchantLifecycle,
} from '../../../components/commerce/fulfilment-lifecycle';
import ShippingSettings from '../../../components/commerce/shipping-settings';
import ReceiptConfirmation, {
  type ReceiptConfirmationData,
} from '../../../components/commerce/receipt-confirmation';
import { courierOrder, bookedOrder, cancelledOrder } from '../courier-order';
import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RefundFunding } from '../../../components/commerce/refund-funding';
import RefundCenter from '../../../components/commerce/refund-center';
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
  [
    '/refund-funding',
    '/buyer-refund',
    '/courier-collection',
    '/carrier-receipt',
    '/shipping-settings',
  ].includes(location.pathname) ? (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {location.pathname === '/shipping-settings' ? (
        <ShippingSettings principal="synthetic-merchant" />
      ) : location.pathname === '/carrier-receipt' ? (
        <CarrierReceiptFixture />
      ) : location.pathname === '/courier-collection' ? (
        <CourierFixture />
      ) : location.pathname === '/buyer-refund' ? (
        <RefundCenter orderId="synthetic-order" principal="synthetic-buyer" merchant={false} />
      ) : (
        <RefundFunding principalKey="synthetic-merchant" />
      )}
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

function CourierFixture() {
  const [value, setValue] = useState<MerchantOrderRecord>(() =>
    new URLSearchParams(location.search).has('cancelled')
      ? cancelledOrder
      : new URLSearchParams(location.search).has('carrier')
        ? {
            ...bookedOrder,
            tracking: {
              ...bookedOrder.tracking,
              state: 'dispatched',
              collection_source: 'carrier_reported',
              actions: [],
            },
          }
        : courierOrder
  );
  return (
    <main>
      <section aria-label="Merchant view">
        {value.tracking.courier_booking?.can_book && (
          <CourierBookingButton item={value} onSaved={setValue} />
        )}
        <MerchantCollectionAction key={value.tracking.revision} item={value} onSaved={setValue} />
        <MerchantLifecycle
          orderId={value.id}
          tracking={{ ...value.tracking, actions: ['handover'] }}
          onRefresh={async () => {}}
        />
      </section>
      <section aria-label="Buyer view">
        <BuyerLifecycle
          orderId={value.id}
          tracking={{ ...value.tracking, buyer_actions: ['code'] }}
          onRefresh={async () => {}}
        />
      </section>
    </main>
  );
}

function CarrierReceiptFixture() {
  const [confirmed, setConfirmed] = useState(false);
  const data: ReceiptConfirmationData = {
    handover_verified: false,
    carrier_delivery_reported: true,
    confirmation_due_at: null,
    release_enabled: true,
    release_blockers: [],
    confirmation_available: !confirmed,
    items: [
      {
        id: 'internal-item',
        product_name: 'Rice',
        variant_name: 'Standard',
        unit_name: 'kg',
        quantity: '2',
        confirmed_quantity: confirmed ? '2' : '0',
        remaining_quantity: confirmed ? '0' : '2',
        released_quantity: '0',
      },
    ],
  };
  return (
    <ReceiptConfirmation
      orderId="internal-order"
      data={data}
      onRefresh={async () => {
        setConfirmed(true);
      }}
    />
  );
}
