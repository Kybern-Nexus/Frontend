import CardImage from '@/components/cardImage';
import SellerNavbar from '@/components/sellerNavbar';
import Link from 'next/link';

export default function Store() {
  return (
    <>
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
                  <button className="mx-auto flex items-center w-full md:w-[438px] justify-center h-[48px] rounded-[8px] bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] to-100% text-white font-[600] jakarta text-[16px] leading-[120%]">
                    <svg
                      width="25"
                      height="24"
                      viewBox="0 0 25 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M12.5 5V19M5.5 12H19.5"
                        stroke="white"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <h2>Add product now</h2>
                  </button>
                </div>
              </Link>

              <div className="flex justify-center lg:pb-[5rem] xl:pb-0 mt-[10px]">
                <button className="mx-auto flex items-center justify-center w-full md:w-[438px] h-[48px] rounded-[8px] bg-transparent border-[1px] border-(--primary-600) jakarta text-[16px] leading-[120%] text-(--primary-600)">
                  View my store instead
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
