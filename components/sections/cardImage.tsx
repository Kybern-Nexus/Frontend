import Image from 'next/image';
import card from '@/assets/Frame 1261155389.png';
import React from 'react';

export default function CardImage() {
  return (
    <>
      <div className="h-full w-full hidden lg:flex">
        <Image src={card} alt="" className="object-cover h-full max-w-full rounded-[17px]" />
      </div>
    </>
  );
}
