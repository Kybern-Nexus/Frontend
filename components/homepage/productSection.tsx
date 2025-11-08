'use client';
import { useState } from 'react';
import Image from 'next/image';
import productImage from '@/assets/man.jpg';
import frame from '@/assets/Frame 1261155556.png';
import frame2 from '@/assets/Image_fx (46) 1.png';
import ProductInformation from '@/components/homepage/productInformation';
import SharedProduct from '@/components/homepage/sharedProduct';

const images = [productImage, frame, frame2, frame, frame2];
export default function ProductSection() {
  const [selectedImage, setSelectedImage] = useState(images[0]);
  return (
    <>
      <div className='w-full'>
        <div className="bg-white p-8 rounded-[16px] w-full border-[1px] border-(--gray-200)">
          <div className="flex flex-col md:flex-row gap-8 items-start">
            {/* LEFT: Images */}
            <div className="">
              <div className="flex flex-col items-center">
                <div className="w-[313px] h-[300px] rounded-[12px] overflow-hidden border border-gray-200">
                  <Image
                    src={selectedImage}
                    alt="product-image"
                    width={313}
                    height={300}
                    className="w-[313px] h-full"
                  />
                </div>
                {/* Thumbnail images */}
                <div className="flex gap-[16px] mt-4">
                  {images.map((img, index) => (
                    <div
                      key={index}
                      onClick={() => setSelectedImage(img)}
                      className={`w-[48px] h-[48px] rounded-[4px] overflow-hidden cursor-pointer border-2 transition-all duration-200 ${
                        selectedImage === img
                          ? 'border-(--primary-500)'
                          : 'border-transparent hover:border-gray-300'
                      }`}
                    >
                      <Image
                        src={img}
                        alt="Thumbnail"
                        width={60}
                        height={60}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
            {/* RIGHT: Product Info */}
            <div className="flex-grow">
              <ProductInformation />
            </div>
          </div>
          <div className="pt-4">
            <SharedProduct />
          </div>
        </div>
      </div>
    </>
  );
}
