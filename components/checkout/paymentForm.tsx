import { useState } from 'react';
import Btn from '../button/btn';
import RadioButton from '../button/radioButton';
import VisaIcon from '../icon/visaIcon';

interface Props {
  onSubmit: (value: { type: 'card' | '' }) => void;
}

export default function PaymentForm({ onSubmit }: Props) {
  const [selectedPayment, setSelectedPayment] = useState<'card' | ''>('');
  return (
    <div className="jakarta leading-[120%]">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit({ type: selectedPayment });
        }}
      >
        <div className="border-b-[1px] border-(--gray-200)">
          <div className="flex items-center justify-between px-6">
            <div className="flex items-center gap-[12px]">
              <RadioButton
                checked={selectedPayment === 'card'}
                onChange={() => setSelectedPayment('card')}
              />
              <div>
                <div className="flex items-center gap-[10px]">
                  <div>
                    <h2 className="text-[16px] font-[400] text-(--gray-900)">Pay with cards</h2>
                    <p className="text-[12px] font-[400] text-(--gray-400)">
                      You will be required to add your card details
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-[4px]">
              <h5 className="text-[11px] font-[400] text-(--gray-600)">We accept:</h5>
              <VisaIcon />
            </div>
          </div>
          <div className="w-[369px] mx-14 mt-4 mb-6 gradient-border">
            <p className="text-[14px] font-[400] text-(--gray-800) gradient-border p-2">
              You will be redirected to our secure checkout page
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end p-6">
          <Btn
            text="Confirm payment method"
            className="h-[48px] w-[230px] text-white text-[16px] bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] to-100%"
            hideIcon={true}
          />
        </div>
      </form>
    </div>
  );
}
