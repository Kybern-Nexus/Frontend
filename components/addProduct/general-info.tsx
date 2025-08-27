'use client';
import { useState, ChangeEvent, useEffect } from 'react';
import Input from '@/components/form/input';
import Label from '@/components/form/label';
import SelectTag from '@/components/form/SelectTag';
import TextArea from '@/components/form/textarea';
import Button from '@/components/button/button';

interface GeneralInformationProps {
  goNext?: () => void;
  onValidityChange?: (isValid: boolean) => void;
}

export default function GeneralInformation({ goNext, onValidityChange }: GeneralInformationProps) {
  const [productName, setProductName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [category, setCategory] = useState<string>('');

  // Validation check
  const isFormValid: boolean =
    productName.trim() !== '' && description.trim() !== '' && category.trim() !== '';

  useEffect(() => {
    if (onValidityChange) onValidityChange(isFormValid);
  }, [isFormValid]);

  return (
    <div className="lg:border-[1px] lg:border border-0 md:p-6 p-2 border-(--gray-50) rounded-[16px]">
      <h2 className="text-[18px] lg:flex hidden jakarta font-[600] leading-[120%] text-(--gray-800)">
        General Information
      </h2>

      <div className="pt-4">
        {/* Product name */}
        <div className="pt-10px ">
          <Label text="Product name" hideIcon={false} />
          <Input
            type="text"
            placeholder="Enter your product’s name"
            className="font-[300]"
            value={productName}
            onChange={(e: ChangeEvent<HTMLInputElement>) => setProductName(e.target.value)}
          />
        </div>

        {/* Description */}
        <div className="pt-[10px]">
          <Label text="Description" hideIcon={false} />
          <TextArea
            placeholder="Give a brief description about your product"
            value={description}
            onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setDescription(e.target.value)}
          />
        </div>

        {/* Category */}
        <div className="pt-[10px]">
          <Label text="Category" hideIcon={false} />
          <SelectTag
            options={['Electronics', 'Fashion', 'Home', 'Beauty']}
            placeholder="Select a category"
            onChange={(value: string) => setCategory(value)}
          />
        </div>
      </div>

      {/* Next Button */}

      <Button
        text="Next"
        className="h-[48px] w-[191px] mt-6 mb-10 lg:hidden flex justify-center"
        type="button"
        isActive={isFormValid}
        onClick={isFormValid ? goNext : undefined}
      />
    </div>
  );
}
