'use client';
import Link from 'next/link';
import Btn from '../button/btn';
import { toast } from 'react-toastify';
import { useEffect, useState } from 'react';

interface AddProductHeaderProps {
  showSkip?: boolean;
  isFormComplete?: boolean;
  onDiscard?: () => void;
}

export default function AddProductHeader({
  showSkip,
  isFormComplete,
  onDiscard,
}: AddProductHeaderProps) {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const handleContinue = () => {
    if (!isClient) return;
    const savedDraft = localStorage.getItem('addProductDraft');
    const editingProduct = localStorage.getItem('editProduct');
    const stored = JSON.parse(localStorage.getItem('localProducts') || '[]');

    // EDITING AN EXISTING PRODUCT
    if (editingProduct) {
      const parsedEdit = JSON.parse(editingProduct);
      const parsedDraft = savedDraft ? JSON.parse(savedDraft) : {};

      const updatedProduct = {
        ...parsedEdit,
        name: parsedDraft.generalFormData?.name || parsedEdit.name,
        description: parsedDraft.generalFormData?.description || parsedEdit.description,
        category: parsedDraft.generalFormData?.category || parsedEdit.category,
        price: Number(parsedDraft.pricingFormData?.price ?? parsedEdit.price),
        stock: Number(parsedDraft.inventoryFormData?.stock ?? parsedEdit.stock),
        sku: parsedDraft.inventoryFormData?.sku || parsedEdit.sku,
        image_url: parsedDraft.images?.length > 0 ? parsedDraft.images[0].id : parsedEdit.image_url,
        negotiable:
          typeof parsedDraft.pricingFormData?.negotiable === 'boolean'
            ? parsedDraft.pricingFormData.negotiable
            : (parsedEdit.negotiable ?? false),
        least_accepted_price: Number(
          parsedDraft.pricingFormData?.least_accepted_price ?? parsedEdit.least_accepted_price ?? 0
        ),
      };

      // Replace or add the updated product
      const found = stored.some((p: any) => String(p.id) === String(parsedEdit.id));
      const updatedList = found
        ? stored.map((p: any) => (String(p.id) === String(parsedEdit.id) ? updatedProduct : p))
        : [...stored, updatedProduct];

      localStorage.setItem('localProducts', JSON.stringify(updatedList));
      localStorage.removeItem('editProduct');
      localStorage.removeItem('addProductDraft');

      toast.success('Product updated successfully!');
      return;
    }

    // ADDING A NEW PRODUCT
    if (savedDraft) {
      const parsed = JSON.parse(savedDraft);
      let existingDraftId = parsed?.id;
      if (!existingDraftId) {
        existingDraftId = `${parsed.generalFormData?.name || 'product'}-${Date.now()}`;
        parsed.id = existingDraftId;
      }

      const newProduct = {
        id: existingDraftId,
        name: parsed.generalFormData?.name || '',
        description: parsed.generalFormData?.description || '',
        category: parsed.generalFormData?.category || '',
        price: Number(parsed.pricingFormData?.price || 0),
        stock: Number(parsed.inventoryFormData?.stock || 0),
        sku: parsed.inventoryFormData?.sku || '',
        negotiable:
          typeof parsed.pricingFormData?.negotiable === 'boolean'
            ? parsed.pricingFormData.negotiable
            : false,
        image_url: parsed.images?.length > 0 ? parsed.images[0].id : '',
        least_accepted_price: Number(parsed.pricingFormData?.least_accepted_price || 0),
      };

      const exists = stored.some((p: any) => p.id === newProduct.id);
      const updatedList = exists
        ? stored.map((p: any) => (p.id === newProduct.id ? newProduct : p))
        : [...stored, newProduct];

      localStorage.setItem('localProducts', JSON.stringify(updatedList));
      localStorage.setItem('addProductDraft', JSON.stringify(parsed));
    }
  };
  if (!isClient) return null;
  return (
    <div className="flex justify-between flex-col md:flex-row items-center pt-6 lg:pt-0">
      <div className="flex items-center gap-[8px] px-2">
        <svg
          className="md:h-[42px] md:w-[42px] h-[33px] w-[33px]"
          viewBox="0 0 42 42"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect width="42" height="42" rx="21" fill="#FBF0E6" />
          <path
            d="M21 6L34 12.5V28.75L21 35.2344L8 28.75V12.5L21 6ZM30.7656 13.125L21 8.25L17.2344 10.125L26.9375 15.0312L30.7656 13.125ZM21 18L24.7188 16.1562L15 11.25L11.2344 13.125L21 18ZM10 14.75V27.5L20 32.5V19.75L10 14.75ZM22 32.5L32 27.5V14.75L22 19.75V32.5Z"
            fill="#D96C06"
          />
        </svg>
        <h2 className="lg:text-[24px] text-[20px] jakarta font-[600] leading-[120%] text-(--gray-900) whitespace-nowrap">
          Add Product
        </h2>
      </div>

      {showSkip && (
        <div className="flex flex-col md:flex-row items-center justify-end gap-4 w-full px-2 pt-4 md:pt-0">
          <Link href="/dashboard" className="w-full md:w-auto">
            <Btn
              text="Skip for later"
              type="button"
              className="w-full md:w-[167px] h-[46px] rounded-[8px] jakarta font-[600] text-[16px] border border-[var(--primary-600)] bg-transparent text-[var(--primary-600)]"
            />
          </Link>

          <Btn
            text="Discard"
            onClick={onDiscard}
            type="button"
            className="w-full md:w-[130px] h-[46px] rounded-[8px] jakarta font-[600] text-[16px] border border-[var(--primary-600)] bg-transparent text-[var(--primary-600)]"
          />
          {isFormComplete ? (
            <Link href="/add-product/details" className="w-full md:w-auto">
              <button
                type="button"
                onClick={handleContinue}
                className="w-full md:w-[130px] h-[46px] rounded-[8px] jakarta font-[600] text-[16px] flex items-center justify-center gap-[6px] leading-[120%]
                bg-gradient-to-r from-[#D96C06] via-[#D96C06] to-[#BDBF09] text-white border-transparent"
              >
                {localStorage.getItem('editProduct') ? 'Update' : 'Continue'}
              </button>
            </Link>
          ) : (
            <button
              type="button"
              disabled
              className="w-full md:w-[130px] h-[46px] rounded-[8px] jakarta font-[600] text-[16px] flex items-center justify-center gap-[6px] leading-[120%]
              bg-transparent border border-[var(--primary-600)] text-[var(--primary-600)] cursor-not-allowed"
            >
              {localStorage.getItem('editProduct') ? 'Update' : 'Continue'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
