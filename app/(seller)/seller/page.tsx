import ImageSection from '@/components/ImageSection';
import MarketPlace from '@/components/marketPlace';
import SellerNavbar from '@/components/sellerNavbar';
import ShopButton from '@/components/shopButton';
import WhyUs from '@/components/whyUs';
import WorkSection from '@/components/workSection';

export default function Seller() {
  return (
    <>
      <div className="bg-[#ebebeb] min-h-screen overflow-hidden">
        <SellerNavbar />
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
                  Ready to reach millions of buyers across Nigeria? Set <br /> up your store on{' '}
                  <span className="text-(--secondary-800)">Martsplaza</span> and start selling with
                  ease!
                </h6>
              </div>
              <ShopButton />
            </div>
            <div>
              <ImageSection />
            </div>
          </div>
        </div>
        <WhyUs />
        <WorkSection />
        <MarketPlace />
      </div>
    </>
  );
}
