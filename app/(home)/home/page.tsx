import HeroImage from '@/components/homepage/sliders/heroImage';
import HomeNavbar from '@/components/homepage/homeNavbar';
import Sidebar from '@/components/homepage/sidebar';
import TopSellingStores from '@/components/homepage/sliders/topSellingStores';
import TopSellingProducts from '@/components/homepage/sliders/topSellingProducts';
import Sell from '@/components/seller/sell';
import man from '@/assets/man.jpg';
import fan from '@/assets/fan.png';
import dura from '@/assets/dura.jpg';
import Btn from '@/components/button/btn';
import FloatingActionBar from '@/components/FloatingActionBar';
import Product from '@/components/homepage/product';
import LiveCatalogFeed from '@/components/homepage/liveCatalogFeed';

const ACTIVE_STORE_ID = 'dc9d5614-f1a6-443a-ad51-88193ffd5eb4';
const ACTIVE_STORE_NAME = 'Shola Grocery Mart';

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

        {/* stores */}
        <Product
          id={1}
          storeId={ACTIVE_STORE_ID}
          storeName={ACTIVE_STORE_NAME}
          navClass="next-button"
          images={Array.from({ length: 3 }).map(() => man.src)}
          title="FeatherLike Tees"
          price="3,750.00"
          description="Made for comfort and everyday wear, the FeatherLike Tee features a soft, breathable cotton blend with a classic crew neckline and a relaxed fit. Perfect for layering or wearing solo, this timeless piece is designed to move with you—whether you are at work, lounging, or on the go."
        />
        <Product
          id={2}
          storeId={ACTIVE_STORE_ID}
          storeName={ACTIVE_STORE_NAME}
          navClass="next"
          images={Array.from({ length: 3 }).map(() => fan.src)}
          title="BreezeMate 360 Standing Fan"
          price="75,050.00"
          description="Stay cool in style with the BreezeMate 360 Standing Fan—a sleek and powerful addition to any room. Designed for quiet, energy-efficient airflow, this modern fan features adjustable height, 3-speed settings, and smooth oscillation for full-room coverage. Its minimalist design blends effortlessly into home interiors, making it perfect for bedrooms, living rooms, or home offices."
        />
        {/* top selling products */}
        <TopSellingProducts />
        {/* stores */}
        <Product
          id={3}
          storeId={ACTIVE_STORE_ID}
          storeName={ACTIVE_STORE_NAME}
          navClass="swiper-next"
          images={Array.from({ length: 3 }).map(() => dura.src)}
          title="Duravolt 4in1 Solar Rechargeable Pack For Fans 12"
          price="44,900.00"
          description="Stay cool in style with the BreezeMate 360 Standing Fan—a sleek and powerful addition to any room. Designed for quiet, energy-efficient airflow, this modern fan features adjustable height, 3-speed settings, and smooth oscillation for full-room coverage. Its minimalist design blends effortlessly into home interiors, making it perfect for bedrooms, living rooms, or home offices."
        />
        <Product
          id={4}
          storeId={ACTIVE_STORE_ID}
          storeName={ACTIVE_STORE_NAME}
          navClass="swiper-button"
          images={Array.from({ length: 3 }).map(() => man.src)}
          title="FeatherLike Tees"
          price="3,750.00"
          description="Made for comfort and everyday wear, the FeatherLike Tee features a soft, breathable cotton blend with a classic crew neckline and a relaxed fit. Perfect for layering or wearing solo, this timeless piece is designed to move with you—whether you are at work, lounging, or on the go."
        />
        <div className="flex justify-center">
          <Btn
            text="Load More"
            className="bg-transparent border-[1px] border-(--secondary-600) text-(--secondary-600) w-[307px] h-[48px] text-[16px] my-10"
          />
        </div>
        <FloatingActionBar />
      </div>
    </>
  );
}
