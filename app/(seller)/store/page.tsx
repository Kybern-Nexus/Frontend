import AddProductBtn from '@/components/button/addProductBtn';
import Btn from '@/components/button/btn';
import ProtectedRoute from '@/components/protectedRoute';
import CardImage from '@/components/sections/cardImage';
import SellerNavbar from '@/components/seller/sellerNavbar';
import Link from 'next/link';

export default function Store() {
  return (
    <>
      <ProtectedRoute>
        <SellerNavbar />
        <div className="background">
          <div className="lg:px-[4rem] xl:px-[7rem] px-4 pt-[9rem] pb-14">
            <div className="bg-white flex flex-col lg:flex-row lg:rounded-[38px] rounded-[16px]">
              <div className="py-2 pl-2 w-full">
                <CardImage />
              </div>
              <div className="w-full lg:px-6 px-4 pb-[4rem] lg:pb-0">
                <div className="text-center">
                  <h2 className="md:text-[32px] text-[24px] lg:pt-[7rem] pt-[3rem] jakarta font-[700] leading-[140%] text-(--gray-900)">
                    Your <span className="text-(--primary-500)">Store </span> is Ready
                  </h2>
                  <h6 className="md:text-[16px] text-[14px] jakarta font-[400] leading-[120%] pt-[10px] text-(--gray-600)">
                    Start selling on MartsPlaza today
                  </h6>
                  <h5 className="md:text-[24px] text-[20px] pt-10 jakarta font-[600] leading-[120%] text-(--gray-900)">
                    Now let’s help you start selling by adding your first product.
                  </h5>
                  <p className="text-[16px] jakarta pt-[10px] font-[400] leading-[120%] text-(--gray-600)">
                    You can always come back to this later from your dashboard.
                  </p>
                </div>
                <Link href="/add-product">
                  <div className="mt-[3rem]">
                    <AddProductBtn className="h-[48px] md:w-[438px] mx-auto" type="button" />
                  </div>
                </Link>

                <div className="flex justify-center lg:pb-[5rem] xl:pb-0 mt-[10px]">
                  <Link href="/inventory" className="w-full md:w-[438px] mx-auto block">
                    <Btn
                      text="View my store instead"
                      type="button"
                      className="border-[1px] mx-auto bg-transparent w-full md:w-[438px] border-(--primary-600) h-[48px] rounded-[8px] jakarta font-[600] text-[16px] leading-[120%] text-(--primary-600)"
                    />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    </>
  );
}
