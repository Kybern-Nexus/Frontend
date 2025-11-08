'use client';
import { useLiveLocation } from '@/hooks/useLiveLocation';
import { useState } from 'react';
import SelectTag from '../form/SelectTag';
import DeliveryIcon from '../icon/deliveryIcon';
import ReturnPolicyIcon from '../icon/returnPolicyIcon';

export default function DeliveryInformation() {
  const { states, Lga, selectedState, setSelectedState } = useLiveLocation();
  const [selectedCity, setSelectedCity] = useState('');
  return (
    <>
      <div className="w-[100%] jakarta border-[1px] border-(--gray-100) rounded-[16px] bg-white">
        <div className="w-full">
          <div>
            <h2 className="border-b-[1px] border-(--gray-100) text-(--gray-900) text-[16px] leading-[120%] font-[400] p-3">
              DELIVERY & RETURNS
            </h2>
            <div className="border-b-[1px] border-(--gray-100) p-3 leading-[120%]">
              <p className="text-(--gray-900) font-[600] text-(--primary-500) text-[12px] poppins pb-2">
                MartsPlaza <span className="text-[11px] text-(--gray-800) font-[400]">Express</span>
              </p>
              <p className="text-[13px] font-[400] text-(--gray-400) pb-2">
                The best products delivered quick. Pay on delivery cash or bank transfer, no wahala.
              </p>
            </div>
          </div>
          <form>
            <div className="p-3 leading-[120%] border-b-[1px] border-(--gray-100)">
              <h2 className="py-2 text-[16px] font-[600] text-(--gray-600) ">
                Choose Your Location
              </h2>
              <div>
                <SelectTag
                  options={states}
                  placeholder="Select State"
                  value={selectedState}
                  onChange={(value) => {
                    setSelectedState(value);
                    // setFormData({
                    //   ...formData,
                    //   location: { ...formData.location, state: value },
                    // });
                  }}
                />
              </div>
              <div className="mt-4 pb-2">
                <SelectTag
                  options={Lga}
                  placeholder="Select LGA"
                  value={selectedCity}
                  onChange={(value) => {
                    setSelectedCity(value);
                    // setFormData({
                    //   ...formData,
                    //   location: { ...formData.location, lga: value },
                    // });
                  }}
                />
              </div>
            </div>
          </form>
          {/* delivery*/}
          <div>
            <div className="flex justify-between text-[9px] p-3 border-b-[1px] border-(--gray-100)">
              <div className="flex gap-[10px]">
                <DeliveryIcon />
                <div className="">
                  <h3 className="text-(--gray-900) leading-[120%] font-[500] text-[12px]">
                    Delivery
                  </h3>
                  <h5 className="text-(--gray-500) font-[400] leading-[120%] pt-2">
                    Estimated delivery time 1-9 business days
                  </h5>
                  <p className="text-(--gray-800) font-[600] py-2">
                    For Same-Day-Delivery:
                    <span className="font-[400]">
                      Please place your order before 3PM (Sunday excluded)
                    </span>
                  </p>
                  <p className="text-(--gray-800) font-[600] pb-2">
                    Next-Day-Delivery:
                    <span className="font-[400]">
                      Orders placed after 3PM will be delivered the next day
                    </span>
                  </p>
                  <h6 className="text-(--gray-800) pb-2 font-[600]">
                    Note:<span className="font-[400]">Availability may vary by location</span>
                  </h6>
                </div>
              </div>
              <h5 className="text-(--primary-500) underline">Details</h5>
            </div>
          </div>
          {/* return policy */}
          <div className="flex gap-[10px] p-3">
            <ReturnPolicyIcon />
            <div>
              <h2 className="text-(--gray-900) leading-[120%] font-[500] text-[12px]">
                Return Policy
              </h2>
              <p className="text-[9px] font-[600] gray-(--gray-800) pt-2">
                Free <span className="font-[400]">return within 7 days for</span> ALL eligible
                items.
              </p>
              <h5 className="text-(--primary-500) underline text-[9px]">Details</h5>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
