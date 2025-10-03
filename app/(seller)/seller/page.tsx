import ImageSection from '@/components/sections/ImageSection';
import MarketPlace from '@/components/sections/marketPlace';
import SellerFooter from '@/components/seller/sellerFooter';
import SellerNavbar from '@/components/seller/sellerNavbar';
import ShopButton from '@/components/button/shopButton';
import WhyUs from '@/components/sections/whyUs';
import WorkSection from '@/components/sections/workSection';
import ProtectedRoute from '@/components/protectedRoute';

export default function Seller() {
  return (
    <>
      {/* <ProtectedRoute requiredRole="seller"> */}
        <div className="bg-[#ebebeb] min-h-screen overflow-hidden">
          <SellerNavbar />
          <div className="bg-white md:h-[73px] h-[32px] md:py-5 py-2 md:px-10 px-4 md:text-[20px] text-[11px] lg:mt-[5.6rem] mt-[5rem] font-[700] leading-[120%] jakarta text-(--primary-400)">
            Sell on MartsPlaza
          </div>
          {/* hero section */}
          <div className="bg-white lg:my-[5px] my-4 lg:mx-10 mx-4 lg:rounded-[35px] rounded-[20px] lg:h-[433px] h-full">
            <div className="grid lg:grid-cols-2 grid-cols-1">
              <div className="xl:px-10 md:px-6 w-full px-4">
                <div className="">
                  <h2 className="jakarta xl:text-[45px] md:text-[40px] text-[32px] font-[400] leading-[120%] md:pt-14 pt-8">
                    <span className="font-[600]">Grow</span> Your
                    <span className="text-(--primary-500) marlos xl:text-[48px] md:text-[43px] text-[35px]">
                      &nbsp;Business
                    </span>
                    <br />
                    Online
                  </h2>
                  <h6 className="jakata font-[300] xl:text-[22px] md:text-[20px] text-[14px] leading-[160%] pt-8">
                    Ready to reach millions of buyers across Nigeria? Set up your store on
                    <span className="text-(--secondary-800) jakarta"> Martsplaza</span> and start
                    selling with ease!
                  </h6>
                </div>
                <div className="flex items-center xl:pt-5 pb-10 md:pb-0 gap-[16px]">
                  <div className="">
                    <ShopButton className="xl:w-[280px] lg:w-[260px]" type="button" />
                  </div>

                  <h2 className="text-[12px] lg:text-[15px]">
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
          <div className="bg-(--gray-900) h-[200px] "></div>
        </div>
      {/* </ProtectedRoute> */}
    </>
  );
}
