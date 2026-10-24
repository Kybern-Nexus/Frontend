import HeroImage from '@/components/homepage/sliders/heroImage';
import HomeNavbar from '@/components/homepage/homeNavbar';
import Sidebar from '@/components/homepage/sidebar';
import TopSellingStores from '@/components/homepage/sliders/topSellingStores';
import Sell from '@/components/seller/sell';
import FloatingActionBar from '@/components/FloatingActionBar';
import LiveCatalogFeed from '@/components/homepage/liveCatalogFeed';

export default function Homepage() {
  return (
    <>
      <div className="bg-[#ebebeb] h-full">
        {/* navbar */}
        <HomeNavbar />
        {/* sell on martplaza */}
        <Sell className="h-[33px] font-[500] px-4 xl:px-14 underline text-[14px] cursor-pointer mt-[6rem]" />
        <div className="flex items-start my-4 mx-4 xl:mx-10 gap-[20px]">
          {/* sidebar */}
          <Sidebar />
          {/* heroImage */}
          <HeroImage />
        </div>

        {/* PricePal Test Center & Live Products */}
        <LiveCatalogFeed />

        {/* top selling stores */}
        <TopSellingStores />

        <FloatingActionBar />
      </div>
    </>
  );
}
