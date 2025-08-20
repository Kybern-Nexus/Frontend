import { useState } from 'react';
import Label from './label';
import ToggleSwitch from './toggleSwitch';

export default function Pricing() {
  // state to track if "Negotiable" is enabled
  const [isNegotiable, setIsNegotiable] = useState(false);

  return (
    <>
      <div className="border-[1px] my-8 p-6 border-(--gray-50) rounded-[16px]">
        <h2 className="text-[18px] jakarta font-[600] leading-[120%] text-(--gray-800)">Pricing</h2>

        {/* Selling Price */}
        <div className="mt-6">
          <Label text="Selling Price" hideIcon={true} />
          <div className="relative mt-[5px] overflow-hidden border-[1px] focus-within:border-(--secondary-600) border-(--gray-300) rounded-[8px]">
            <div className="absolute inset-y-0 left-0 w-[32px] justify-center bg-(--gray-50) flex items-center pointer-events-none">
              <span className=" text-(--gray-500)">&#8358;</span>
            </div>
            <input
              type="text"
              className="outline-none h-[44px] w-full pl-10 "
              placeholder="e.g 10,000"
            />
          </div>
        </div>

        {/* Negotiable Toggle */}
        <div className="pt-8 flex items-center justify-between">
          <h2 className="text-[16px] inter font-[500] leading-[20px] text-(--gray-800)">
            Negotiable
          </h2>
          {/* Pass state + handler to ToggleSwitch */}
          <ToggleSwitch checked={isNegotiable} onChange={() => setIsNegotiable(!isNegotiable)} />
        </div>

        {/* Minimum section (only shows if Negotiable = true) */}

        {isNegotiable && (
          <div className="mt-6">
            <Label text="Minimum Acceptable Price" hideIcon={true} />
            <div className="relative mt-[5px] overflow-hidden border-[1px] focus-within:border-(--secondary-600) border-(--gray-300) rounded-[8px]">
              <div className="absolute inset-y-0 left-0 w-[32px] justify-center bg-(--gray-50) flex items-center pointer-events-none">
                <span className=" text-(--gray-500)">&#8358;</span>
              </div>
              <input
                type="text"
                className="outline-none h-[44px] w-full pl-10 "
                placeholder="e.g 10,000"
              />
            </div>
            {/* PricePal Toggle */}
            <div className="pt-8 flex items-center justify-between">
              <div>
                <h2 className="text-[16px] inter font-[500] leading-[20px] text-(--gray-800)">
                  Use PricePal
                </h2>
                <h6 className="text-[12px] font-[400] leading-[20px] inter text-(--gray-500)">
                  PricePal helps you accept decent offers so you don’t miss out.
                </h6>
              </div>
              <ToggleSwitch />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
