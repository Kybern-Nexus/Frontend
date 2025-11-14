import { ChangeEvent, useEffect, useState } from 'react';
import { Variation } from '@/components/addProduct/variation';
import Label from '@/components/form/label';
import Variations from '@/components/addProduct/variation';
import Button from '@/components/button/button';

interface InventoryProps {
  goNext?: () => void;
  onValidityChange?: (isValid: boolean) => void;
  formData: {
    stock: number;
    sku: string;
    variations: Variation[];
  };
  setFormData: React.Dispatch<
    React.SetStateAction<{
      stock: number;
      sku: string;
      variations: Variation[];
    }>
  >;
}

export default function Inventory({
  goNext,
  onValidityChange,
  formData,
  setFormData,
}: InventoryProps) {
  const [showVariations, setShowVariations] = useState(false);
  const updateForm = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const isFormValid: boolean = formData.stock > 0;

  useEffect(() => {
    if (onValidityChange) onValidityChange(isFormValid);
  }, [isFormValid, onValidityChange]);

  return (
    <div className="lg:border-[1px] border-0 lg:border md:my-8 my-0 md:p-6 p-2 border-(--gray-50) rounded-[16px]">
      <h2 className="text-[18px] hidden lg:flex jakarta font-[600] leading-[120%] text-(--gray-800)">
        Inventory
      </h2>

      <div className="flex flex-col md:flex-row gap-[10px] lg:pt-6 pt-4">
        {/* Quantity */}
        <div className="w-full">
          <Label text="Quantity" hideIcon={false} />
          <input
            className="h-[37px] mt-[5px] w-full rounded-[4px] focus:border-(--secondary-600) text-[14px] jakarta text-[#1E1E1E] font-[500] border-[1px] outline-none px-4 border-(--gray-300)"
            type="number"
            inputMode="numeric"
            placeholder="Enter a number"
            value={formData.stock}
            onChange={(e: ChangeEvent<HTMLInputElement>) => updateForm('stock', e.target.value)}
          />
        </div>

        {/* SKU */}
        <div className="w-full">
          <Label text="SKU (optional)" hideIcon={true} />
          <input
            className="h-[37px] px-4 mt-[5px] w-full text-[14px] font-[500] focus:border-(--secondary-600) outline-none jakarta text-[#1E1E1E] rounded-[4px] border-[1px] border-(--gray-300)"
            placeholder="e.g SKU-000-111-222"
            value={formData.sku}
            onChange={(e: ChangeEvent<HTMLInputElement>) => updateForm('sku', e.target.value)}
          />
        </div>
      </div>

      {/* Variation section */}
      <Variations
        variations={formData.variations}
        setVariations={(newVariations) =>
          setFormData((prev) => ({ ...prev, variations: newVariations }))
        }
        showVariations={showVariations}
        setShowVariations={setShowVariations}
      />

      {/* Next Button */}
      <Button
        text="Next"
        className="h-[48px] w-[191px] mt-6 mb-10 lg:hidden flex items-center justify-center"
        type="button"
        isActive={isFormValid}
        onClick={isFormValid ? goNext : undefined}
      />
    </div>
  );
}
