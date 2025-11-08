'use client';
import product from '@/assets/man.jpg';

import Image from 'next/image';
import { ChangeEvent, useEffect, useRef, useState } from 'react';
import Label from '../form/label';
import NumberFormat from '../numberFormat';
import TextArea from '../form/textarea';
import Button from '../button/button';

interface closeModalProps {
  closeModal?: () => void;
}
interface FormData {
  price: number;
  description: string;
}
export default function MakeOfferModal({ closeModal }: closeModalProps) {
  const [isFormFilled, setIsFormFilled] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<FormData>({
    price: 0,
    description: '',
  });

  useEffect(() => {
    const isFilled = formData.price > 0;
    setIsFormFilled(isFilled);
  }, [formData]);

  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        closeModal?.();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [closeModal]);

  // handle form change
  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: name === 'price' ? Number(value) || 0 : value,
    }));
  };

  // form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    console.log('Form submitted:', formData);
    // closeModal?.();
  };
  return (
    <div
      ref={modalRef}
      className="fixed inset-0 flex items-center justify-center bg-black/40 z-50 backdrop-blur-[1px] jakarta leading-[120%]"
    >
      <div className="bg-white rounded-[18px] w-[484px] h-[509px] overflow-hidden">
        {/* title */}
        <div className="bg-(--gray-50) flex items-center justify-between px-6 py-3">
          <h2 className="text-[24px] font-[600] text-(--gray-800)">Make an Offer</h2>
          {/* closing modal */}
          <p onClick={closeModal} className="cursor-pointer">
            <svg
              width="32"
              height="32"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12.2266 19.7732L19.7732 12.2266"
                stroke="#606060"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                d="M19.7732 19.7732L12.2266 12.2266"
                stroke="#606060"
                stroke-width="1.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                d="M12.0003 29.3327H20.0003C26.667 29.3327 29.3337 26.666 29.3337 19.9993V11.9993C29.3337 5.33268 26.667 2.66602 20.0003 2.66602H12.0003C5.33366 2.66602 2.66699 5.33268 2.66699 11.9993V19.9993C2.66699 26.666 5.33366 29.3327 12.0003 29.3327Z"
                stroke="#606060"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </p>
        </div>
        {/* image section */}
        <div className="flex items-center gap-[12px] px-6 py-4">
          <Image
            src={product}
            width={138}
            height={110}
            alt="product-image"
            className="rounded-[6px]"
          />
          <div>
            <h2 className="text-(--gray-700) text-[18px] font-[500]">FeatherLike Tees</h2>
            <h3 className="text-[24px] font-[600] text-(--secondary-800) py-2">&#8358;3,750.00</h3>
            <p className="text-[14px] font-[400] text-(--gray-400)">Jare Clothing and Things</p>
          </div>
        </div>
        {/* form */}
        <form className="px-6 space-y-2" onSubmit={handleSubmit}>
          <div>
            <Label text="Your Offer" hideIcon={true} />
            <div className="relative mt-[5px] overflow-hidden border-[1px] focus-within:border-(--secondary-600) border-(--gray-300) rounded-[8px]">
              <div className="absolute inset-y-0 left-0 w-[32px] justify-center bg-(--gray-50) flex items-center pointer-events-none">
                <span className=" text-(--gray-500)">&#8358;</span>
              </div>
              <NumberFormat
                value={formData.price}
                placeholder="e.g 10,000"
                className="outline-none h-[37px] w-full pl-10"
                onChange={(value) =>
                  setFormData((prev) => ({
                    ...prev,
                    price: value ?? 0,
                  }))
                }
              />
            </div>
            <p className="text-[12px] font-[400] text-(--gray-400)">
              Offer will be auto-reviewed by&nbsp;
              <span className="font-[600] text-(--gray-700)">PricePal</span>{' '}
            </p>
          </div>

          <div>
            <Label text="Message (optional)" hideIcon={true} />
            <TextArea
              name="description"
              rows={3}
              placeholder="Add a note to the seller"
              value={formData.description}
              onChange={handleChange}
            />
          </div>
          <div className="py-2">
            <Button
              isActive={isFormFilled}
              className="h-[48px] w-full mb-10"
              text={isLoading ? 'Submitting...' : 'Submit Offer'}
              hideIcon={true}
            />
          </div>
        </form>
      </div>
    </div>
  );
}
