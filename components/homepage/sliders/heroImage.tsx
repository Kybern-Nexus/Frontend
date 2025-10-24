'use client';
import Image from 'next/image';
import CustomSwiper from './customSwiper';
import advert1 from '@/assets/advertcard1.png';
import advert2 from '@/assets/advertcard2.png';

export default function HeroImage() {
  return (
    <div className="flex items-start gap-[10px] w-full border-b-[1px] border-(--gray-200) pb-6">
      {/*  Swiper Slider */}
      <div className='w-[85%] overflow-hidden'>
        <div className="w-[700px] h-[335px] overflow-hidden">
          <CustomSwiper
            images={Array.from({ length: 5 }).map(() => advert1.src)}
            bulletColor="#fff"
            width="100%"
            height="335px"
            autoplay={true}
            slidesPerView={1}
            autoplayDelay={5000}
            borderRadius="4px"
            activeBulletColor="#d96c06"
            showNavigation={false}
            showPagination={true}
          />
        </div>
      </div>

      {/* Static Images */}
      <div className="flex flex-col justify-between w-[35%]">
        <div className="h-full overflow-hidden rounded-[1.93px]">
          <Image src={advert1} alt="Right 1" className="w-full h-[155px]" />
        </div>
        <div className="h-full overflow-hidden pt-6 rounded-[1.93px]">
          <Image src={advert2} alt="Right 2" className="w-full h-[155px]" />
        </div>
      </div>
    </div>
  );
}
