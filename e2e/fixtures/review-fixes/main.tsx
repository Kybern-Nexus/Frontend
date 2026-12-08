import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import MerchantVerification from '../../../components/seller/MerchantVerification';
import MerchantBenefits from '../../../components/seller/MerchantBenefits';
import Orders from '../../../components/commerce/orders';
import { PurchaseReviews } from '../../../components/reviews/reviews';
import MerchantConversations from '../../../components/seller/MerchantConversations';
import CustomSelect from '../../../components/ui/customSelect';
import Modal from '../../../components/modal/modal';
import StaffSession from '../../../components/support/StaffSession';
function DialogSelect() {
  const [open, setOpen] = useState(false),
    [value, setValue] = useState('');
  return (
    <>
      <button onClick={() => setOpen(true)}>Open selection</button>
      {open && (
        <Modal
          className="synthetic-dialog"
          onDismiss={() => setOpen(false)}
          label="Delivery settings"
        >
          <CustomSelect
            label="Delivery method"
            value={value}
            onChange={setValue}
            options={[
              { value: 'pickup', label: 'Store pickup' },
              { value: 'delivery', label: 'MartsPlaza delivery' },
            ]}
          />
          <output aria-label="Selected method">{value}</output>
        </Modal>
      )}
    </>
  );
}
const screen =
  location.pathname === '/merchant-verification' ? (
    <MerchantVerification />
  ) : location.pathname === '/staff-native' ? (
    <StaffSession>{() => <h2>Assigned support workspace</h2>}</StaffSession>
  ) : location.pathname === '/merchant-benefits' ? (
    <MerchantBenefits />
  ) : location.pathname === '/reviews' ? (
    <PurchaseReviews orderId="MP-DEMO-123" />
  ) : location.pathname === '/merchant-unread' ? (
    <MerchantConversations />
  ) : location.pathname === '/dialog-select' ? (
    <DialogSelect />
  ) : (
    <Orders orderId="MP-DEMO-123" />
  );
createRoot(document.getElementById('root')!).render(
  <QueryClientProvider
    client={
      new QueryClient({
        defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
      })
    }
  >
    {screen}
  </QueryClientProvider>
);
