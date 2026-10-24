'use client';
import { useState } from 'react';
import { StaticImageData } from 'next/image';
import Image from 'next/image';
import store from '@/assets/Group 1000001893.png';
import MakeOfferModal from '../modal/makeOfferModal';
import ProductSlides from './sliders/productSlide';

import Link from 'next/link';

interface StoreProps {
  id: number | string;
  images: (string | StaticImageData)[];
  title: string;
  price: string;
  description: string;
  navClass?: string;
  storeId?: string;
  storeName?: string;
  productId?: string;
  variantId?: string;
  unitId?: string;
  negotiable?: boolean;
  quantity?: string;
  unitName?: string;
}
export default function Product({
  id,
  images,
  title,
  price,
  description,
  navClass,
  storeId,
  storeName,
  productId,
  variantId,
  unitId,
  negotiable = false,
  quantity = '1',
  unitName,
}: StoreProps) {
  const [showModal, setShowModal] = useState(false);

  const canNegotiate = Boolean(negotiable && storeId && productId && variantId && unitId);
  const handleOpenModal = () => {
    if (canNegotiate) setShowModal(true);
  };
  const handleCloseModal = () => setShowModal(false);
  const storeDisplay = storeName || 'Store unavailable';

  return (
    <div className="mt-10 w-full max-w-[651px] bg-white rounded-[20px] border-[0.6px] border-(--gray-200) mx-auto px-6">
      <div className="flex items-center justify-between py-4">
        {storeId ? (
          <Link
            href={`/messages?store_id=${storeId}`}
            className="flex items-center gap-[8px] group hover:opacity-80 transition-opacity"
            title="Click to enter merchant store and chat with PricePal"
          >
            <Image src={store} alt="store-Image" width={40} height={40} />
            <div>
              <h6 className="text-[14px] leading-[120%] font-[600] text-(--gray-800) group-hover:underline">
                {storeDisplay}
              </h6>
              <span className="text-[11px] text-emerald-800 font-[500] flex items-center gap-1">
                💬 Chat with this store
              </span>
            </div>
          </Link>
        ) : (
          <div className="flex items-center gap-[6px]">
            <Image src={store} alt="store-Image" width={40} height={40} />
            <h6 className="text-[14px] leading-[120%] font-[400] text-(--gray-700)">
              {storeDisplay}
            </h6>
          </div>
        )}
        {/* negotiate directly link */}
        {storeId && (
          <Link
            href={`/messages?store_id=${storeId}`}
            className="text-[13px] text-emerald-800 hover:underline font-[500]"
          >
            Chat / Negotiate &rarr;
          </Link>
        )}
      </div>
      {unitName && (
        <p className="text-sm">
          Selection: {quantity} {unitName}
        </p>
      )}
      <ProductSlides
        id={id}
        images={images}
        title={title}
        price={price}
        description={description}
        navClass={navClass}
        handleOpenModal={handleOpenModal}
        negotiable={canNegotiate}
      />
      {showModal && (
        <MakeOfferModal
          closeModal={handleCloseModal}
          storeId={storeId}
          storeName={storeDisplay}
          productId={productId}
          variantId={variantId}
          unitId={unitId}
          quantity={quantity}
          unitName={unitName}
          imageUrl={typeof images[0] === 'string' ? images[0] : images[0]?.src}
          title={title}
          price={price}
        />
      )}
    </div>
  );
}
