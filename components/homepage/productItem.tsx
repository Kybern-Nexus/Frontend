import Image from 'next/image';
import productImage from '@/assets/man.jpg';
import Btn from '../button/btn';
export default function ProductItem() {
  return (
    <>
      <div className="w-full jakarta border-[1px] border-(--gray-200) rounded-[16px] bg-white leading-[120%]">
        <div className="w-full px-3 py-4">
          <div className="flex gap-[10px]">
            <Image src={productImage} alt="product-image" width={55} height={55} />
            <div>
              <h2 className="text-(--gray-800) font-[400] text-[12px] leading-[120%]">
                FeatherLike Tees
              </h2>
              <h3 className="text-[16px] font-[700] pt-2 text-(--secondary-800) leading-[120%]">
                &#8358;3,750.00
              </h3>
            </div>
          </div>
          <div className='space-y-3 mt-3'>
            <Btn
              text="BuyNow"
              className="h-[48px] w-full bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] to-100% text-white text-[16px]"
              hideIcon={true}
            />
            <Btn
              text=" Add to cart"
              className="h-[48px] w-full bg-(--secondary-500) text-white text-[16px]"
              hideIcon={true}
            />
            <Btn
              text="Make an offer"
              className="h-[48px] w-full border-[1px] border-(secondary-600) text-(--secondary-600) text-[16px]"
              hideIcon={true}
            />
          </div>
        </div>
      </div>
    </>
  );
}
