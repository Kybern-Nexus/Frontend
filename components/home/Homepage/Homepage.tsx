'use client';
import { useState } from 'react';
import Image from 'next/image';
import { MdArrowForwardIos } from 'react-icons/md';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingCart,
  MoreHorizontal,
  Heart,
  MessageCircle,
  Send,
  ChevronRight,
} from 'lucide-react';

type Store = {
  id: number;
  name: string;
  logo: string;
};

const stores: Store[] = [
  { id: 1, name: 'Jane Clothing', logo: '/stores/jane.png' },
  { id: 2, name: 'Justrite Superstore', logo: '/stores/justrite.png' },
  { id: 3, name: 'Club Books', logo: '/stores/books.png' },
  { id: 4, name: 'ShopRite', logo: '/stores/shoprite.png' },
  { id: 5, name: 'Kroger', logo: '/stores/kroger.png' },
  { id: 6, name: 'Safeway', logo: '/stores/shoprite.png' },
  { id: 7, name: 'Justrite Superstore', logo: '/stores/justrite.png' },
  { id: 8, name: 'Jane Clothing', logo: '/stores/jane.png' },
];

type Product = {
  id: number;
  name: string;
  price: string;
  negotiable: boolean;
  description: string;
  image: string;
  store: {
    name: string;
    logo: string;
  };
};

const products: Product[] = [
  {
    id: 1,
    name: 'FeatherLike Tees',
    price: '₦3,750.00',
    negotiable: true,
    description:
      "Made for comfort and everyday wear, the FeatherLike Tee features a soft, breathable cotton blend with a classic crew neckline and a relaxed fit. Perfect for layering or wearing solo, this timeless piece is designed to move with you—whether you're at work, lounging, or on the go.",
    image: '/assets/t-shirt.jpg',
    store: {
      name: 'Jare Clothing and Things',
      logo: '/stores/jane.png',
    },
  },
  {
    id: 2,
    name: 'BreezeMate 360 Standing Fan',
    price: '₦75,050.00',
    negotiable: true,
    description:
      'Easy cooling with the BreezeMate 360 Standing Fan – a sleek and powerful addition to any room. Designed for quiet, energy-efficient airflow. This modern fan features adjustable height, 3-speed settings, and smooth oscillation for full-room coverage. Its minimalist design blends effortlessly into home interiors.',
    image: '/assets/fan.jpg',
    store: {
      name: 'Tech Haven',
      logo: '/stores/kroger.png',
    },
  },
  {
    id: 3,
    name: 'Duravolt 4in1 Solar Rechargeable Pack For Fans 12...',
    price: '₦44,900.00',
    negotiable: true,
    description:
      'Stay cool anytime with the BreezeMate 360 Standing Fan – a sleek and powerful addition to any room. Designed for quiet, energy-efficient airflow. This modern fan features adjustable height, 3-speed settings, and smooth oscillation for full-room coverage. Its minimalist design blends effortlessly into home interiors.',
    image: '/assets/duravolt.jpg',
    store: {
      name: 'Home Essentials',
      logo: '/stores/justrite.png',
    },
  },
  {
    id: 4,
    name: 'FeatherLike Tees',
    price: '₦3,750.00',
    negotiable: true,
    description:
      "Made for comfort and everyday wear, the FeatherLike Tee features a soft, breathable cotton blend with a classic crew neckline and a relaxed fit. Perfect for layering or wearing solo, this timeless piece is designed to move with you—whether you're at work, lounging, or on the go.",
    image: '/assets/t-shirt.jpg',
    store: {
      name: 'Jare Clothing and Things',
      logo: '/stores/jane.png',
    },
  },
];

type TopSellingProduct = {
  id: number;
  storeName: string;
  storeLogo: string;
  productImage: string;
  productName: string;
  price: string;
  negotiable: boolean;
};

const topSellingProducts: TopSellingProduct[] = [
  {
    id: 1,
    storeName: 'Leechester Tech',
    storeLogo: '/stores/books.png',
    productImage: '/stores/iphone.jpg',
    productName: 'Quality IPHONE 16 Pro...',
    price: '₦3,300',
    negotiable: true,
  },
  {
    id: 2,
    storeName: 'Sylinix',
    storeLogo: '/stores/shoprite.png',
    productImage: '/stores/kettle.jpg',
    productName: 'Electric Kettle',
    price: '₦3,300',
    negotiable: false,
  },
  {
    id: 3,
    storeName: 'Jare Stores',
    storeLogo: '/stores/jane.png',
    productImage: '/stores/sneakers.jpg',
    productName: "Men's White Sneakers",
    price: '₦3,300',
    negotiable: true,
  },
];

const ProductCard = ({ product }: { product: Product }) => (
  <div className="w-full bg-gray-100 pt-6 flex justify-center">
    <div className="max-w-xl w-full">
      <div className="bg-white rounded-lg shadow-lg p-4 text-gray-800">
        <div className="flex items-center mb-4">
          <Image
            src={product.store.logo}
            alt={product.store.name}
            width={40}
            height={40}
            className="rounded-full object-contain"
          />
          <span className="font-semibold ml-2">{product.store.name}</span>
          <MoreHorizontal className="ml-auto text-gray-500" />
        </div>
        <div className="relative">
          <Image
            src={product.image}
            alt={product.name}
            width={400}
            height={400}
            className="w-full h-auto rounded-lg mb-2"
            unoptimized
          />
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex space-x-2">
            <div className="w-2 h-2 rounded-full bg-white"></div>
            <div className="w-2 h-2 rounded-full bg-gray-400"></div>
            <div className="w-2 h-2 rounded-full bg-gray-400"></div>
          </div>
        </div>

        <div className="flex items-center space-x-4 text-gray-500 my-4">
          <Heart />
          <MessageCircle />
          <Send />
        </div>

        <h3 className="text-xl font-bold mb-2">{product.name}</h3>
        <div className="flex items-center justify-between mb-2">
          <div className="text-lg font-semibold text-[#686905]">{product.price}</div>
          {product.negotiable && (
            <span className="text-xs bg-orange-100 text-orange-600 px-3 py-1 rounded-full">
              Negotiable
            </span>
          )}
        </div>
        <p className="text-sm text-gray-500 mb-4">{product.description}</p>
        <a href="#" className="text-sm text-gray-500 flex items-center">
          More details <ChevronRight className="w-4 h-4 ml-1" />
        </a>

        <div className="flex justify-between items-center space-x-2 mt-4">
          <button className="bg-gradient-to-r w-[40%] from-orange-500 to-[#acae08] text-white px-6 py-3 rounded-lg hover:opacity-80">
            Buy Now
          </button>
          <div className="flex items-center space-x-2">
            <button className="border border-[#acae08] text-[#acae08] p-3 px-6 rounded-lg hover:bg-[#acae08] hover:text-white">
              <ShoppingCart />
            </button>
            <button className="border border-[#acae08] text-[#acae08] px-4 py-3 rounded-lg hover:bg-[#acae08] hover:text-white">
              Make an Offer
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
);

const TopSellingSection = () => (
  <div className="w-full bg-gray-100 pt-4 py-4 flex justify-center">
    <div className="max-w-xl w-full bg-white">
      <h2 className="text-xl font-bold mb-4 text-left">Top Selling</h2>
      <div className="relative">
        <div className="flex gap-4 overflow-x-auto no-scrollbar">
          {topSellingProducts.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-lg shadow-md p-3 text-gray-800 min-w-[220px] flex-shrink-0"
            >
              <div className="flex items-center mb-2">
                <Image
                  src={item.storeLogo}
                  alt={item.storeName}
                  width={24}
                  height={24}
                  className="rounded-full object-contain"
                />
                <span className="text-xs font-semibold ml-2">{item.storeName}</span>
              </div>
              <Image
                src={item.productImage}
                alt={item.productName}
                width={200}
                height={200}
                className="w-full h-auto rounded-lg mb-2"
                unoptimized
              />
              <h3 className="text-sm font-bold mb-1 truncate">{item.productName}</h3>
              <div className="flex items-center justify-between">
                <div className="text-base font-semibold">{item.price}</div>
                {item.negotiable && (
                  <span className="text-xs bg-orange-100 text-orange-600 px-2 py-1 rounded-full">
                    Negotiable
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
        <button className="absolute top-1/2 right-0 transform -translate-y-1/2 translate-x-1/2 bg-white rounded-full p-2 shadow-md">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="w-6 h-6"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
          </svg>
        </button>
      </div>
    </div>
  </div>
);

export default function Homepage() {
  const [currentStoreIndex, setCurrentStoreIndex] = useState(0);
  const storesPerView = 5; // Number of stores to show at once

  const nextStore = () => {
    setCurrentStoreIndex((prevIndex) => (prevIndex + storesPerView) % stores.length);
  };

  const prevStore = () => {
    setCurrentStoreIndex(
      (prevIndex) => (prevIndex - storesPerView + stores.length) % stores.length
    );
  };

  const getCurrentStores = () => {
    const currentStores = [];
    for (let i = 0; i < storesPerView; i++) {
      const index = (currentStoreIndex + i) % stores.length;
      currentStores.push(stores[index]);
    }
    return currentStores;
  };

  return (
    <div className="bg-gray-100">
      {/* Top Selling Stores */}
      <div className="w-full px-4 py-6 flex flex-col items-center bg-gray-100">
        <h2 className="text-lg font-semibold mb-4 text-left">Top Selling Stores</h2>
        <div className="relative flex items-center justify-center w-full max-w-4xl">
          <button
            onClick={prevStore}
            className="absolute left-35 bg-gray-100 text-center text-orange-400 rounded-full p-2 shadow-md z-10 hover:text-yellow-500"
          >
            <MdArrowForwardIos className="w-6 h-6 rotate-180" />
          </button>

          <AnimatePresence mode="wait">
            <div className="flex gap-6 overflow-x-auto no-scrollbar justify-center w-full max-w-4xl">
              {getCurrentStores().map((store) => (
                <motion.div
                  key={store.id}
                  className="flex flex-col items-center min-w-[80px]"
                  initial={{ opacity: 0, x: -50 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 50 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="w-16 h-16 rounded-full border-2 border-orange-400 p-1 flex items-center justify-center">
                    <Image
                      src={store.logo}
                      alt={store.name}
                      width={56}
                      height={56}
                      className="rounded-full object-contain"
                    />
                  </div>
                  <span className="text-xs text-center mt-2 truncate w-16">{store.name}</span>
                </motion.div>
              ))}
            </div>
          </AnimatePresence>

          <button
            onClick={nextStore}
            className="absolute right-35 bg-gray-100 text-center text-orange-400 rounded-full p-2 shadow-md z-10 hover:text-yellow-500"
          >
            <MdArrowForwardIos className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Product Cards Section */}
      <div className="space-y-4 px-4 py-4">
        <ProductCard product={products[0]} />
        <ProductCard product={products[1]} />
        <TopSellingSection />
        <ProductCard product={products[2]} />
        <ProductCard product={products[3]} />
      </div>

      {/* Load More Button */}
      <div className="w-full flex justify-center py-8">
        <button className="bg-gray-200 text-gray-700 px-6 py-2 rounded hover:bg-gray-300">
          Load More
        </button>
      </div>
    </div>
  );
}
