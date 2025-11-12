import { GoChevronRight } from 'react-icons/go';
import store from '@/assets/Group 1000001893.png';
import Image from 'next/image';
import RatingBar from '../ratingBar';
import StarRating from '../icon/StarRating';
export default function SellerInformation() {
  return (
    <>
      <div className="w-full jakarta border-[1px] border-(--gray-100) rounded-[16px] bg-white leading-[120%]">
        <div className="w-full">
          <div className="flex items-center justify-between border-b-[1px] border-(--gray-100) px-3 py-2">
            <h2 className="text-(--gray-900) text-[16px] font-[400]">SELLER INFORMATION</h2>
            <GoChevronRight size={20} />
          </div>
        </div>
        <div className="flex justify-between items-center p-3">
          <div className="flex items-center gap-[6px]">
            <Image src={store} alt="store-image" width={32} height={32} />
            <h2 className="text-(--gray-700) font-[600] text-[12px]">Jare Clothing</h2>
          </div>
          <h5 className="text-(--primary-500) font-[600] text-[10px]">View MERCHANT store</h5>
        </div>
        <div className="flex gap-[15px] px-3">
          <div className="space-y-2">
            <h2 className="text-(--gray-700) font-[600] text-[12px]">Number of Sales</h2>
            <div>
              <h2 className="text-(--gray-700) font-[700] text-[24px]">3.72k</h2>
              <p className="text-[8px] text-(--gray-700) font-[400] ">Successful Sales</p>
            </div>
          </div>
          <div className="space-y-2 w-full">
            <RatingBar label="Product Rating" percentage={85} />
            <RatingBar label="Delivery Rate" percentage={90} />
          </div>
        </div>
        <div className="mt-6 px-3 pb-6">
          <p className="text-(--gray-700) font-[600] text-[14px]">Seller Reviews (23)</p>
          <h1 className="text-[24px] py-2 font-[600] text-(--gray-700) mt-1">
            4.3 <span className="text-(--gray-400)">/5</span>
          </h1>
          {/* Stars */}
          <StarRating value={4} readOnly />
        </div>
      </div>
    </>
  );
}
