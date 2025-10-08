'use client';
import Link from 'next/link';
import Btn from '../button/btn';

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
  const handleContinue = () => {
    const savedDraft = localStorage.getItem('addProductDraft');
    if (savedDraft) {
      const parsed = JSON.parse(savedDraft);

      const newProduct = {
        id: Date.now().toString(),
        name: parsed.generalFormData?.name || '',
        description: parsed.generalFormData?.description || '',
        category: parsed.generalFormData?.category || '',
        price: Number(parsed.pricingFormData?.price || 0),
        stock: Number(parsed.inventoryFormData?.stock || 0),
        sku: parsed.inventoryFormData?.sku || '',
        image_url: parsed.images?.length > 0 ? parsed.images[0].id : '/placeholder.png',
      };

      // Save to localProducts
      const stored = JSON.parse(localStorage.getItem('localProducts') || '[]');
      localStorage.setItem('localProducts', JSON.stringify([...stored, newProduct]));
    }
  };

  return (
    <>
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
            Add New Product
          </h2>
        </div>
        {showSkip && (
          <div className="flex flex-col md:flex-row items-center justify-end gap-4 w-full px-2 pt-4 md:pt-0">
            <Link href="/dashboard" className="w-full md:w-auto">
              <Btn
                text="Skip for later"
                type="button"
                className="w-full md:w-[167px] h-[46px] rounded-[8px] jakarta font-[600] text-[16px] leading-[120%] border border-[var(--primary-600)] bg-transparent text-[var(--primary-600)]"
              />
            </Link>

            <div className="w-full md:w-auto">
              <Btn
                text="Discard"
                onClick={onDiscard}
                type="button"
                className="w-full md:w-[130px] h-[46px] rounded-[8px] jakarta font-[600] text-[16px] leading-[120%] border border-[var(--primary-600)] bg-transparent text-[var(--primary-600)]"
              />
            </div>

            <Link href="/add-product/details" className="w-full md:w-auto">
              <button
                type="button"
                disabled={!isFormComplete}
                onClick={handleContinue}
                className={`w-full md:w-[130px] h-[46px] rounded-[8px] jakarta font-[600] text-[16px] flex items-center justify-center gap-[6px] leading-[120%] border cursor-pointer
                  ${
                    isFormComplete
                      ? 'bg-gradient-to-r from-[#D96C06] via-[#D96C06] to-[#BDBF09] text-white border-transparent'
                      : 'bg-transparent border border-[var(--primary-600)] text-[var(--primary-600)] cursor-not-allowed'
                  }
                `}
              >
                Continue
              </button>
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
