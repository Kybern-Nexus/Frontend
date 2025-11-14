'use client';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Autoplay, Pagination } from 'swiper/modules';
import { ReactNode, useId } from 'react';
import { StaticImageData } from 'next/image';
import { GoChevronRight } from 'react-icons/go';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import Image from 'next/image';

interface CustomSwiperProps {
  images?: (string | StaticImageData)[];
  bulletColor?: string;
  activeBulletColor?: string;
  showNavigation?: boolean;
  showPagination?: boolean;
  slidesPerView?: number;
  spaceBetween?: number;
  loop?: boolean;
  autoplay?: boolean;
  autoplayDelay?: number;
  height?: string;
  width?: string;
  rounded?: string;
  borderRadius?: string;
  hideText?: boolean;
  text?: string[];
  navClass?: string;
  children?: ReactNode;
}

export default function CustomSwiper({
  images,
  bulletColor,
  activeBulletColor,
  showNavigation,
  showPagination,
  slidesPerView,
  loop = true,
  autoplay,
  autoplayDelay,
  spaceBetween = 14,
  height,
  width,
  rounded,
  borderRadius,
  hideText,
  text = [],
  navClass,
  children,
}: CustomSwiperProps) {
  const uniqueId = useId().replace(/:/g, '-');
  const nextBtnClass = navClass ? navClass : `custom-next-${uniqueId}`;

  return (
    <div
      className="relative"
      style={
        {
          '--bullet-color': bulletColor,
          '--active-bullet-color': activeBulletColor,
        } as React.CSSProperties
      }
    >
      <Swiper
        modules={[Navigation, Pagination, Autoplay]}
        pagination={showPagination ? { clickable: true } : false}
        navigation={
          showNavigation
            ? {
                nextEl: `.${nextBtnClass}`,
              }
            : undefined
        }
        autoplay={autoplay ? { delay: autoplayDelay } : undefined}
        loop={loop}
        slidesPerView={slidesPerView}
        spaceBetween={spaceBetween}
      >
        {children ? (
          Array.isArray(children) ? (
            children.map((child, i) => <SwiperSlide key={i}>{child}</SwiperSlide>)
          ) : (
            <SwiperSlide>{children}</SwiperSlide>
          )
        ) : (
          images?.map((img, i) => (
            <SwiperSlide key={i}>
              <div className="flex flex-col items-center">
                <div
                  className={`relative overflow-hidden ${rounded}`}
                  style={{
                    width,
                    height,
                    borderRadius,
                  }}
                >
                  <Image src={img} alt={`Slide ${i + 1}`} fill priority={i === 0} />
                </div>
                {!hideText && text[i] && (
                  <p className="mt-2 text-center jakarta text-(--gray-700) text-[11px] leading-[100%] font-[500] truncate w-[90%]">
                    {text[i]}
                  </p>
                )}
              </div>
            </SwiperSlide>
          ))
        )}
      </Swiper>

      {/* Navigation button */}
      {showNavigation && (
        <div
          className={`${nextBtnClass} absolute bg-[#FBF0E6] text-[#BA764C] top-1/2 right-2 -translate-y-1/2 z-20 h-[32px] w-[32px] rounded-full flex justify-center items-center cursor-pointer shadow-md`}
        >
          <GoChevronRight size={20} />
        </div>
      )}
    </div>
  );
}
