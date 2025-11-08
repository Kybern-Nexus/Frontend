import { ChangeEvent, useEffect } from 'react';
import Input from '@/components/form/input';
import Label from '@/components/form/label';
import SelectTag from '@/components/form/SelectTag';
import TextArea from '@/components/form/textarea';
import Button from '@/components/button/button';

interface GeneralInformationProps {
  goNext?: () => void;
  onValidityChange?: (isValid: boolean) => void;
  formData: {
    name: string;
    description: string;
    category: string;
  };
  setFormData: React.Dispatch<
    React.SetStateAction<{
      name: string;
      description: string;
      category: string;
    }>
  >;
}

export default function GeneralInformation({
  goNext,
  onValidityChange,
  formData,
  setFormData,
}: GeneralInformationProps) {
  const updateForm = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const isFormValid =
    formData.name.trim() !== '' &&
    formData.description.trim() !== '' &&
    formData.category.trim() !== '';

  useEffect(() => {
    if (onValidityChange) onValidityChange(isFormValid);
  }, [isFormValid, onValidityChange]);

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
            required
            placeholder="Enter your product’s name"
            className="font-[300]"
            value={formData.name}
            onChange={(e: ChangeEvent<HTMLInputElement>) => updateForm('name', e.target.value)}
          />
        </div>

        {/* Description */}
        <div className="pt-[10px]">
          <Label text="Description" hideIcon={false} />
          <TextArea
            rows={6}
            placeholder="Give a brief description about your product"
            value={formData.description}
            required
            onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
              updateForm('description', e.target.value)
            }
          />
        </div>

        {/* Category */}
        <div className="pt-[10px]">
          <Label text="Category" hideIcon={false} />
          <SelectTag
            options={['Electronics', 'Fashion', 'Home', 'Beauty']}
            placeholder="Select a category"
            required
            value={formData.category}
            onChange={(value: string) => updateForm('category', value)}
          />
        </div>
      </div>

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
