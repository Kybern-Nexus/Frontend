'use client';
import StarRating from '../icon/StarRating';
import Btn from '../button/btn';

const variations = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'];
export default function ProductInformation() {
  return (
    <>
      <div className="jakarta">
        <h2 className="text-[22px] font-[600] text-(--gray-800) leading-[120%] pb-4 border-b-[1px] border-(--gray-100)">
          FeatherLike Tees
        </h2>
        <div className="border-b-[1px] border-(--gray-100) pb-4">
          <p className="text-[24px] font-[600] pt-2 text-(--secondary-800) leading-[120%]">
            &#8358;3,750.00
          </p>
          <p className="text-[12px] py-4 text(--gray-800) font-[400] leading-[130%] mt-1">
            + ₦500 shipping fee to LEKKI-AJAH (SANGOTEDO)
          </p>

          {/* Ratings */}
          <div className="flex items-center gap-[16px]">
            <StarRating value={4} readOnly />
            <p className="text-[#0052B4] text-[14px] font-[400] leading-[130%] tracking-[2px">
              (39 verified ratings)
            </p>
          </div>
        </div>

        {/* Variations */}
        <div className="border-b-[1px] border-(--gray-100) pb-4">
          <div className="flex justify-between items-center">
            <div className="mt-4">
              <p className="text-(--gray-800) text-[12px] font-[600] leading-[130%] mb-2">
                VARIATION AVAILABLE
              </p>
              <div className="flex items-center gap-[16px] flex-wrap">
                {variations.map((size) => (
                  <button
                    key={size}
                    className="px-3 h-[36px] flex items-center justify-center border-[1px] border-(--gray-500) rounded-[8px] font-[600] text-[12px] leading-[130%] text-(--gray-500) tracking-[2px]"
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
            <p className="underline text-(--primary-500) text-[12px] font-[400] leading-[130%]">
              Size Guide
            </p>
          </div>
          {/* Buttons */}
          <div className="flex gap-[24px] mt-6">
            <Btn
              text="BuyNow"
              className="h-[48px] w-full px-2 bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] to-100% text-white text-[16px]"
              hideIcon={true}
            />
            <Btn
              text=" Add to cart"
              className="h-[48px] px-2  w-full bg-(--secondary-500) text-white text-[16px]"
              hideIcon={true}
            />
            <Btn
              text="Make an offer"
              className="h-[48px] px-2 w-full border-[1px] border-(secondary-600) text-(--secondary-600) text-[16px]"
              hideIcon={true}
            />
          </div>
        </div>

        {/* Promotions */}
        <div className="mt-5 leading-[130%]">
          <p className="font-[600] text-[12px] text-(--gray-800)">PROMOTIONS</p>
          <div className="flex items-center gap-[9px] ">
            <h2 className="h-[10px] w-[10px] bg-(--primary-500) rounded-full"></h2>
            <h2 className="text-[#3E4BC1] tracking-[1px] text-[12px] font-[400]">
              Call 09000007776 to place order
            </h2>
          </div>
        </div>
      </div>
    </>
  );
}
