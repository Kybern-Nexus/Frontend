'use client';
import CustomSwiper from '@/components/sliders/customSwiper';
import Image, { StaticImageData } from 'next/image';
import Negotiable from '@/components/icon/negotiable';
import storeLogo from '@/assets/Group 1000001895.png';
import product1 from '@/assets/image 32.jpg';
import product2 from '@/assets/image 33.jpg';
import product3 from '@/assets/image 34.jpg';
import Btn from '../button/btn';

interface Product {
  id: number;
  storeName: string;
  storeLogo: StaticImageData;
  productImage: StaticImageData;
  title: string;
  price: string;
}

const products: Product[] = [
  {
    id: 1,
    storeName: 'Leechester Tech',
    storeLogo: storeLogo,
    productImage: product1,
    title: 'Quality IPHONE 16 Promax Magsafe Transparent Case',
    price: '3,300',
  },
  {
    id: 2,
    storeName: 'Syinix',
    storeLogo: storeLogo,
    productImage: product2,
    title: 'Electric Kettle',
    price: '3,300',
  },
  {
    id: 3,
    storeName: 'Men’s White Sneakers',
    storeLogo: storeLogo,
    productImage: product3,
    title: 'Apple AirPods Max',
    price: '3,300',
  },
  {
    id: 4,
    storeName: 'Leechester Tech',
    storeLogo: storeLogo,
    productImage: product1,
    title: 'Quality IPHONE 16 Promax Magsafe Transparent Case',
    price: '3,300',
  },
  {
    id: 5,
    storeName: 'Syinix',
    storeLogo: storeLogo,
    productImage: product2,
    title: 'Electric Kettle',
    price: '3,300',
  },
  {
    id: 6,
    storeName: 'Leechester Tech',
    storeLogo: storeLogo,
    productImage: product1,
    title: 'Quality IPHONE 16 Promax Magsafe Transparent Case',
    price: '3,300',
  },
  {
    id: 7,
    storeName: 'Leechester Tech',
    storeLogo: storeLogo,
    productImage: product3,
    title: 'Apple AirPods Max',
    price: '3,300',
  },
];

export default function WishList() {
  const nextButton = 'wishlist';
  return (
    <>
      <div className="bg-white w-full rounded-[16px] jakarta leading-[120%] border-[1px] border-(--gray-200)">
        <h2 className="text-[20px] font-[600] mb-4 text-(--gray-800) py-6 px-4 border-b-[1px] border-(--gray-200)">
          WishList(5)
        </h2>
        <div className="mx-4">
          <CustomSwiper
            images={products.map((p) => p.productImage)}
            slidesPerView={5}
            showNavigation={true}
            bulletColor="#E0E0E0"
            activeBulletColor="#BA764C"
            rounded="rounded-[16px]"
            hideText={true}
            navClass={nextButton}
          >
            {/* Each Slide: */}
            {products.map((product) => (
              <div className="pb-6 pt-2">
                <div
                  key={product.id}
                  className="border-[0.5px] border-(--gray-100) h-[350px] rounded-[16px] px-2"
                >
                  {/* Store Name & Logo */}
                  <div className="flex items-center gap-[10px] p-2">
                    <Image src={product.storeLogo} alt="logo" width={24} height={24} />
                    <h2 className="text-[10px] font-[500] text-(--gray-500)">
                      {product.storeName}
                    </h2>
                  </div>

                  {/* Product Image */}
                  <div className="flex w-full justify-center h-[163px]">
                    <Image
                      src={product.productImage}
                      alt={product.title}
                      width={163}
                      height={163}
                      className="rounded-[10px]"
                    />
                  </div>

                  {/* Title */}
                  <h2 className="truncate font-[400] pt-3 pb-[5px] text-[16px] text-(--gray-600)">
                    {product.title}
                  </h2>

                  {/* Price & Negotiable */}
                  <div className="flex items-center justify-between">
                    <h2 className="text-[20px] font-[600] text-(--secondary-800)">
                      {product.price}
                    </h2>
                    <Negotiable bgColor="#FBF0E6" textColor="#C56205" width={91} height={23} />
                  </div>
                  <div className="mt-4">
                    <Btn
                      text="Add to cart"
                      className="h-[48px] w-full text-white text-[16px] bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] to-100%"
                      hideIcon={true}
                    />
                  </div>
                </div>
              </div>
            ))}
          </CustomSwiper>
        </div>
      </div>
    </>
  );
}
