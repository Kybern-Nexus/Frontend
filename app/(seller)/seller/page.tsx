import ImageSection from '@/components/seller/ImageSection';
import MarketPlace from '@/components/seller/marketPlace';
import SellerFooter from '@/components/seller/sellerFooter';
import SellerNavbar from '@/components/navbar/sellerNavbar';
import ShopButton from '@/components/button/shopButton';
import WhyUs from '@/components/seller/whyUs';
import WorkSection from '@/components/seller/workSection';
import ProtectedRoute from '@/components/protectedRoute';
import Sell from '@/components/seller/sell';

export default function Seller() {
  return (
    <>
      <ProtectedRoute>
        <div className="bg-[#ebebeb] min-h-screen overflow-hidden">
          <SellerNavbar />
          {/* sell on martplaza */}
          <Sell className="md:h-[73px] h-[32px] md:text-[20px] mt-[5rem] md:px-10 px-4 md:py-5 text-[11px] lg:mt-[5.6rem] mt-[5rem] font-[700] py-2" />
          {/* hero section */}
          <div className="bg-white lg:my-[5px] my-4 lg:mx-10 mx-4 lg:rounded-[35px] rounded-[20px] lg:h-[433px] h-full">
            <div className="grid lg:grid-cols-2 grid-cols-1">
              <div className="xl:px-10 md:px-6 w-full px-4">
                <div className="">
                  <h2 className="jakarta xl:text-[45px] text-(--gray-900) md:text-[40px] text-[32px] font-[400] leading-[120%] md:pt-14 pt-8">
                    <span className="font-[600]">Grow</span> Your
                    <span className="text-(--primary-500) marlos xl:text-[48px] md:text-[43px] text-[35px]">
                      &nbsp;Business
                    </span>
                    <br />
                    Online
                  </h2>
                  <h6 className="jakarta font-[300] text-(--gray-700) xl:text-[22px] md:text-[20px] text-[14px] leading-[160%] pt-8">
                    Ready to reach millions of buyers across Nigeria? Set up your store on
                    <span className="text-(--secondary-800) jakarta"> Martsplaza</span> and start
                    selling with ease!
                  </h6>
                </div>
                <div className="flex items-center xl:pt-5 pb-10 md:pb-0 gap-[16px]">
                  <div className="">
                    <ShopButton className="xl:w-[280px] lg:w-[260px]" type="button" />
                  </div>

                  <h2 className="text-[12px] lg:text-[15px] font-[300] leading-[130%] text-(--gray-700)">
                    Open <span className="font-[600]">your own store</span>
                    <br />
                    for <span className="font-[600]">free</span> today
                  </h2>
                </div>
              </div>
              <div>
                <ImageSection />
              </div>
            </div>
          </div>
          {/* why us */}
          <WhyUs />
          {/* work section */}
          <WorkSection />
          {/* markerplace */}
          <MarketPlace />
          {/* footer */}
          <SellerFooter />
        </div>
      </ProtectedRoute>
    </>
  );
}
