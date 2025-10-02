import { ChangeEvent, useEffect } from 'react';
import Label from '../form/label';
import ToggleSwitch from '../switch/toggleSwitch';
import Button from '@/components/button/button';
import NumberInput from '../NumberInput';

interface PricingProps {
  goNext?: () => void;
  onValidityChange?: (isValid: boolean) => void;
  formData: {
    price: number;
    negotiable: boolean;
    least_accepted_price: number;
  };
  setFormData: React.Dispatch<
    React.SetStateAction<{
      price: number;
      negotiable: boolean;
      least_accepted_price: number;
    }>
  >;
}

export default function Pricing({ goNext, onValidityChange, formData, setFormData }: PricingProps) {
  const updateForm = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const isFormValid: boolean = true;

  useEffect(() => {
    if (onValidityChange) onValidityChange(isFormValid);
  }, [isFormValid, onValidityChange]);

  return (
    <div className="lg:border-[1px] lg:border border-0 md:my-8 my-0 md:p-6 p-2 border-(--gray-50) rounded-[16px]">
      <h2 className="text-[18px] jakarta font-[600] leading-[120%] hidden lg:flex text-(--gray-800)">
        Pricing
      </h2>

      {/* Selling Price */}
      <div className="mt-6">
        <Label text="Selling Price" hideIcon={true} />
        <div className="relative mt-[5px] overflow-hidden border-[1px] focus-within:border-(--secondary-600) border-(--gray-300) rounded-[8px]">
          <div className="absolute inset-y-0 left-0 w-[32px] justify-center bg-(--gray-50) flex items-center pointer-events-none">
            <span className=" text-(--gray-500)">&#8358;</span>
          </div>
          <input
            type="text"
            inputMode="numeric"
            value={formData.price}
            className="outline-none h-[44px] w-full pl-10"
            onChange={(e: ChangeEvent<HTMLInputElement>) => updateForm('price', e.target.value)}
            placeholder="e.g 10,000"
          />
        </div>
      </div>

      {/* Negotiable Toggle */}
      <div className="pt-8 flex items-center justify-between">
        <h2 className="text-[16px] inter font-[500] leading-[20px] text-(--gray-800)">
          Negotiable
        </h2>
        <ToggleSwitch
          checked={formData.negotiable}
          onChange={() => updateForm('negotiable', !formData.negotiable)}
        />
      </div>

      {/* Minimum section */}
      {formData.negotiable && (
        <div className="mt-6">
          <Label text="Minimum Acceptable Price" hideIcon={true} />
          <div className="relative mt-[5px] overflow-hidden border-[1px] focus-within:border-(--secondary-600) border-(--gray-300) rounded-[8px]">
            <div className="absolute inset-y-0 left-0 w-[32px] justify-center bg-(--gray-50) flex items-center pointer-events-none">
              <span className=" text-(--gray-500)">&#8358;</span>
            </div>
            
            <NumberInput
              type="text"
              inputMode="numeric"
              value={formData.least_accepted_price}
              className="outline-none h-[44px] w-full pl-10"
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                updateForm('least_accepted_price', e.target.value)
              }
            />
          </div>
        </div>
      )}

      {/* Next Button */}
      <Button
        text="Next"
        isActive={isFormValid}
        onClick={isFormValid ? goNext : undefined}
        className="h-[48px] w-[191px] mt-6 mb-10 lg:hidden flex justify-center"
        type="button"
      />
    </div>
  );
}
