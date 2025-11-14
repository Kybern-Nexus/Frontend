'use client';
import { useState } from 'react';
import { StaticImageData } from 'next/image';
import Image from 'next/image';
import store from '@/assets/Group 1000001893.png';
import MakeOfferModal from '../modal/makeOfferModal';
import ProductSlides from '../sliders/productSlide';

interface StoreProps {
  id: number;
  images: (string | StaticImageData)[];
  title: string;
  price: string;
  description: string;
  navClass?: string;
}
export default function Product({ id, images, title, price, description, navClass }: StoreProps) {
  const [showModal, setShowModal] = useState(false);

  const handleOpenModal = () => setShowModal(true);
  const handleCloseModal = () => setShowModal(false);
  return (
    <div className="mt-10 w-[651px] bg-white rounded-[20px] border-[0.6px] border-(--gray-200) mx-auto px-6">
      <div className="flex items-center justify-between py-4">
        <div className="flex items-center gap-[6px]">
          <Image src={store} alt="store-Image" width={40} height={40} />
          <h6 className="text-[14px] leading-[120%] font-[400] text-(--gray-700)">
            Jare Clothing and Things
          </h6>
        </div>
        {/* dot icon */}
        <div>
          <svg
            width="26"
            height="6"
            viewBox="0 0 26 6"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="3" cy="3" r="3" fill="#D1D1D1" />
            <circle cx="13" cy="3" r="3" fill="#D1D1D1" />
            <circle cx="23" cy="3" r="3" fill="#D1D1D1" />
          </svg>
        </div>
      </div>
      <ProductSlides
        id={id}
        images={images}
        title={title}
        price={price}
        description={description}
        navClass={navClass}
        handleOpenModal={handleOpenModal}
      />
      {showModal && <MakeOfferModal closeModal={handleCloseModal} />}
    </div>
  );
}
