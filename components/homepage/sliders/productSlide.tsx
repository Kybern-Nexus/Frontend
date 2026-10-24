import { GoChevronRight } from 'react-icons/go';
import { StaticImageData } from 'next/image';
import CustomSwiper from './customSwiper';
import Negotiable from '@/components/negotiable';
import Btn from '@/components/button/btn';

import Link from 'next/link';

interface StoreSlidesProps {
  id: number | string;
  images: (string | StaticImageData)[];
  title: string;
  price: string;
  description: string;
  navClass?: string;
  handleOpenModal: () => void;
  negotiable?: boolean;
}

export default function ProductSlides({
  id,
  images,
  title,
  price,
  description,
  navClass,
  handleOpenModal,
  negotiable = false,
}: StoreSlidesProps) {
  return (
    <div className="jakarta">
      <Link href={`/product/${id}`}>
        <div className="relative">
          {images.length ? (
            <CustomSwiper
              images={images}
              bulletColor="#F0F0F0"
              width="601px"
              height="480px"
              slidesPerView={1}
              borderRadius="24px"
              autoplay={false}
              activeBulletColor="#BABABA"
              showPagination={true}
              showNavigation={true}
              navClass={navClass}
            />
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-500">
              No product image available
            </div>
          )}
        </div>
      </Link>
      {/* icons */}
      <div className="flex items-center gap-[20px] pt-4">
        <svg
          width="27"
          height="24"
          viewBox="0 0 27 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M14.025 22.8875C13.6 23.0375 12.9 23.0375 12.475 22.8875C8.85 21.65 0.75 16.4875 0.75 7.7375C0.75 3.875 3.8625 0.75 7.7 0.75C9.975 0.75 11.9875 1.85 13.25 3.55C14.5125 1.85 16.5375 0.75 18.8 0.75C22.6375 0.75 25.75 3.875 25.75 7.7375C25.75 16.4875 17.65 21.65 14.025 22.8875Z"
            stroke="#2C2C2C"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <svg
          width="25"
          height="27"
          viewBox="0 0 25 27"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M0.750001 11.5385C0.750001 14.0362 1.66999 16.3451 3.21726 18.1712C5.28726 20.6899 8.57 22.306 12.25 22.306L17.7073 25.5594C18.6273 26.1261 19.7982 25.3495 19.6727 24.279L19.15 20.1442C21.9518 18.1922 23.75 15.0647 23.75 11.5385C23.75 7.84432 21.7845 4.59101 18.7736 2.65998C16.9127 1.44259 14.6755 0.75 12.25 0.75C5.89364 0.75 0.750001 5.57747 0.750001 11.5385Z"
            stroke="#2C2C2C"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M6.10313 4.75273L16.7156 1.21523C21.4781 -0.372268 24.0656 2.22773 22.4906 6.99023L18.9531 17.6027C16.5781 24.7402 12.6781 24.7402 10.3031 17.6027L9.25312 14.4527L6.10313 13.4027C-1.03437 11.0277 -1.03437 7.14023 6.10313 4.75273Z"
            stroke="#2C2C2C"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {/* text */}
      <div className="flex items-center justify-between pt-6">
        <div className="leading-[120%]">
          <h2 className="text-[20px] font-[400] text-(--gray-800)">{title}</h2>
          <h4 className="text-[24px] font-[600] text-(--secondary-800) pt-3">&#8358;{price}</h4>
        </div>
        {/* negotaible */}
        {negotiable && <Negotiable />}
      </div>
      <div>
        <p className="leading-[150%] text-[12px] font-[400] text-(--gray-500) py-4">
          {description}
        </p>
        <div className="flex items-center gap-[10px] text-(--gray-500)">
          <h6 className="text-[14px] font-[400] leading-[120%] ">More Details</h6>
          <span>
            <GoChevronRight size={20} />
          </span>
        </div>
      </div>
      {/* button */}
      <div className="flex justify-between items-center pt-8 pb-6">
        <div className="flex items-center gap-[16px]">
          <Btn
            onClick={handleOpenModal}
            disabled={!negotiable}
            text={negotiable ? 'Make an Offer' : 'Offer unavailable'}
            className="w-[160px] h-[48px] border-[1px] border-(--secondary-600) text-(--secondary-600)"
            hideIcon={false}
          />
        </div>
      </div>
    </div>
  );
}
