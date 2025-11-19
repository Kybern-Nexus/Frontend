import Image from 'next/image';
import man from '@/assets/man.jpg';
import { formatPrice } from '../formatPrice';
import Button from '../button/button';
import { Http2ServerRequest } from 'node:http2';

const items = [1, 2, 3];
export default function OrderDetails({ isReady }: { isReady: boolean }) {
  return (
    <>
      <div className="w-full">
        <div className="bg-white border-[1px] border-(--gray-200) rounded-[16px] jakarta leading-[120%] w-full ">
          <div className="border-b-[1px] border-(--gray-200)">
            <div className="flex items-center justify-between p-3">
              <h2 className="text-[16px] font-[600] text-(--gray-900)">ORDER DETAILS</h2>
              <button className="bg-[#fafafa] h-[29px] w-[104px] text-(--primary-600) text-[14px] font-[400] flex justify-center items-center">
                Modify cart
              </button>
            </div>
          </div>
          {/* items */}
          <div className="bg-[#fafafa] rounded-[8px] border-[1px] border-(--gray-100) border-b-[1px] m-3">
            <div className="flex flex-col gap-4">
              {items.map((_, index) => (
                <div
                  key={index}
                  className="flex justify-between p-4 border-b-[1px] border-(--gray-100) rounded-[8px]"
                >
                  <div className="flex gap-[16px]">
                    <Image
                      src={man}
                      alt="product-image"
                      width={82}
                      height={66}
                      className="rounded-[8px] w-[75px] h-[66px]"
                    />
                    <div>
                      <h3 className="text-[12px] font-[400] truncate w-[70%] text-(--gray-800)">
                        FeatherLike Tees-Men Tees
                      </h3>
                      <h2 className="text-(--gray-400) text-[8px]">
                        Size:&nbsp;<span className="uppercase text-(--gray-800)">XL</span>
                      </h2>
                      <h5 className="text-[8px] text-(--gray-400)">
                        Sold By:&nbsp;
                        <span className="text-(--gray-800)">Jare Stores and Clothings</span>
                      </h5>
                      <h2 className="text-(--gray-800) font-[600] text-[8px]">Quantity:1</h2>
                    </div>
                  </div>
                  <h5 className="text-[14px] text-(--gray-800) font-[600]">{formatPrice(3500)}</h5>
                </div>
              ))}
            </div>
          </div>
          {/* total price */}
          <hr className="border-[1px] border-(--gray-100) mt-4" />
          <div className="px-3 pt-2">
            <div className="flex items-center justify-between">
              <h5 className="text-[14px] text-(--gray-400) font-[400]">Subtotal</h5>
              <h3 className="text-[14px] text-(--gray-800) font-[400]">{formatPrice(20750)}</h3>
            </div>
            <div className="flex items-center justify-between">
              <h5 className="text-[14px] text-(--gray-400) font-[400] py-2">Delivery</h5>
              <h3 className="text-[14px] text-(--gray-800) font-[400]">{formatPrice(3000)}</h3>
            </div>
            <div className="flex items-center justify-between text-[16px] text-(--gray-800) font-[600]">
              <h3>Total</h3>
              <h3>{formatPrice(2750)}</h3>
            </div>
          </div>
          <div className="mx-3 mt-6">
            <Button
              text={`Confirm order ${formatPrice(20750)}`}
              className="w-full h-[48px]"
              hideIcon={true}
              isActive={isReady}
              type="submit"
            />
          </div>
          <p className="text-[10px] text-(--gray-700) font-[400] pt-2 pb-6 text-center">
            (Complete the steps in order to proceed)
          </p>
        </div>
        <h2 className="text-center text-[10px] text-(--gray-700) font-[400] pt-2">
          By proceeding, you are automatically accepting the <br />
          <p className="underline text-(--primary-500)">Terms & Conditions</p>
        </h2>
      </div>
    </>
  );
}
