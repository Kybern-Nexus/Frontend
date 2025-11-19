import RadioButton from '@/components/button/radioButton';
import DeliveryIcon from '../icon/deliveryIcon';
import PickUpIcon from '../icon/pickUpIcon';
import AddressIcon from '../icon/addressIcon';
import Btn from '../button/btn';
import StoreAddress from './storeAddress';
import { useState } from 'react';
import DoorDeliveryIcon from '../icon/doorDeliveryIcon';

type DeliveryOption = 'delivery' | 'pickup' | '';

interface Props {
  onSubmit: (value: any) => void;
}

export default function DeliveryForm({ onSubmit }: Props) {
  const [selectedOption, setSelectedOption] = useState<DeliveryOption>('');

  const toggleOption = (option: DeliveryOption) => {
    setSelectedOption((prev) => (prev === option ? '' : option));
  };
  return (
    <div className="jakarta leading-[120%]">
      <form
        className=""
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(selectedOption);
        }}
      >
        {/* door delivery */}
        <div className="border-b-[1px] border-(--gray-100) px-6 pb-6">
          <div className="flex items-center justify-between">
            <div className="flex gap-[12px] items-center">
              <div>
                <RadioButton
                  checked={selectedOption === 'delivery'}
                  onChange={() => toggleOption('delivery')}
                />
              </div>
              <div>
                <div className="flex gap-[10px]">
                  <h2 className="text-[16px] font-[400] text-(--gray-900) ">Door Delivery</h2>
                  <h6 className="border-[1px] text-[8px] font-[400] text-(--gray-600) border-(--gray-200) bg-(--gray-50) px-[5px] rounded-[4px]">
                    Delivery fee is calculated based on proximity
                  </h6>
                </div>
                <p className="text-[11px] text-(--gray-600) font-[400]">
                  Delivery between&nbsp;<span className="font-[700]">3 - 5 business days</span>{' '}
                </p>
              </div>
            </div>
            <DoorDeliveryIcon isSelected={selectedOption === 'delivery'} />
          </div>
          {selectedOption === 'delivery' && <StoreAddress />}

          {/* pickup delivery */}
          <div className="flex items-center justify-between mt-10">
            <div className="flex gap-[12px] items-center">
              <RadioButton
                checked={selectedOption === 'pickup'}
                onChange={() => toggleOption('pickup')}
              />
              <div>
                <div className="flex items-center gap-[10px]">
                  <h2 className="text-[16px] font-[400] text-(--gray-900)">
                    Pick -up from seller’s store
                  </h2>
                  <h6 className="border-[1px] text-[8px] font-[400] w-[33px] text-(--gray-600) border-(--gray-200) bg-(--gray-50) text-center p-[3px] rounded-[4px]">
                    Free
                  </h6>
                </div>
              </div>
            </div>
            <PickUpIcon selected={selectedOption === 'pickup'} />
          </div>
          {/* address */}
          {selectedOption === 'pickup' && <StoreAddress />}
        </div>
        <div className="flex items-center justify-end p-6">
          <Btn
            text="Confirm delivery details"
            className="h-[48px] w-[230px] text-white text-[16px] bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] to-100%"
            hideIcon={true}
          />
        </div>
      </form>
    </div>
  );
}
