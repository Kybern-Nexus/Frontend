import ImageSection from '@/components/ImageSection';
import MarketPlace from '@/components/marketPlace';
import SellerFooter from '@/components/sellerFooter';
import SellerNavbar from '@/components/sellerNavbar';
import ShopButton from '@/components/shopButton';
import WhyUs from '@/components/whyUs';
import WorkSection from '@/components/workSection';

export default function Seller() {
  return (
    <>
      <div className="bg-[#ebebeb] min-h-screen overflow-hidden">
        <SellerNavbar />
        <div className="bg-white h-[73px] py-4 px-10 text-[20px] mt-[5.6rem] font-[700] leading-[120%] jakarta text-(--primary-400)">
          Sell on MartsPlaza
        </div>
        {/* hero section */}
        <div className="bg-white my-[5px] mx-10 rounded-[35px]">
          <div className="flex items-center">
            <div className="px-10">
              <div>
                <h2 className="jakarta text-[45px] font-[400] leading-[120%] pt-4">
                  <span className="font-[600]">Grow</span> Your
                  <span className="text-(--primary-500) marlos text-[48px]">
                    {' '}
                    Business
                  </span> <br /> Online
                </h2>
                <h6 className="jakata font-[300] text-[22px] leading-[160%] pt-3">
                  Ready to reach millions of buyers across Nigeria? Set <br /> up your store on
                  <span className="text-(--secondary-800)">Martsplaza</span> and start selling with
                  ease!
                </h6>
              </div>
              <div className="flex items-center gap-[16px]">
                <ShopButton />
                <h2>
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
    </>
  );
}
