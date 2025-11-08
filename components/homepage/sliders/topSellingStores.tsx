'use client';
import CustomSwiper from './customSwiper';
import store1 from '@/assets/Group 1000001893.png';
import store2 from '@/assets/Group 1000001894.png';
import store3 from '@/assets/Group 1000001895.png';
import store4 from '@/assets/Group 1000001896.png';
import store5 from '@/assets/Group 1000001897.png';


export default function TopSellingStores() {
  const navClassName = 'next-btn';
  const stores = [
    { id: 1, name: 'Jare Clothing and things', image: store1 },
    { id: 2, name: 'Justrite Superstore', image: store2 },
    { id: 3, name: 'Obiula Bookstore', image: store3 },
    { id: 4, name: 'Salako & Sons', image: store4 },
    { id: 5, name: 'Kroger Life Groceries', image: store5 },
    { id: 6, name: 'Salako & Sons', image: store4 },
    { id: 7, name: 'Jare Clothing and things', image: store1 },
  ];

  return (
    <div className="w-full max-w-[645px] mx-auto py-6 relative jakarta">
      <h2 className="text-[20px] font-[600] mx-6 mb-4 text-(--gray-800) leading-[120%]">
        Top Selling Stores
      </h2>

      <CustomSwiper
        images={stores.map((store) => store.image)}
        text={stores.map((store) => store.name)}
        hideText={false}
        bulletColor="#fff"
        autoplay={false}
        slidesPerView={6}
        activeBulletColor="#d96c06"
        showNavigation={true}
        showPagination={false}
        height="96px"
        width="96px"
        navClass={navClassName}
      />
    </div>
  );
}
