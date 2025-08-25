'use client';

import Image from 'next/image';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';

const categories = [
  'Appliances',
  'Phones & Tablets',
  'Electronics',
  'Fashion',
  'Computer & Accessories',
  'Home & Office',
  'Groceries & Drinks',
  'Baby, Kids & Toys',
  'Beauty & Health',
  'Other Categories',
];

const carouselImages = [
  '/assets/advert_card.jpg',
  '/assets/advertcard1.jpg',
  '/assets/advertcard2.jpg',
];

const Carousel = ({ images }: { images: string[] }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const prevSlide = useCallback(() => {
    const isFirstSlide = currentIndex === 0;
    const newIndex = isFirstSlide ? images.length - 1 : currentIndex - 1;
    setCurrentIndex(newIndex);
  }, [currentIndex, images.length]);

  const nextSlide = useCallback(() => {
    const isLastSlide = currentIndex === images.length - 1;
    const newIndex = isLastSlide ? 0 : currentIndex + 1;
    setCurrentIndex(newIndex);
  }, [currentIndex, images.length]);

  useEffect(() => {
    const interval = setInterval(() => {
      nextSlide();
    }, 5000);
    return () => clearInterval(interval);
  }, [nextSlide]);

  return (
    <div className="relative w-full h-full">
      <div
        style={{ backgroundImage: `url(${images[currentIndex]})` }}
        className="w-full h-full rounded-2xl bg-center bg-cover duration-500"
      ></div>
      {/* Left Arrow */}
      <div className="absolute top-1/2 -translate-y-1/2 left-5 text-2xl rounded-full p-2 bg-black/20 text-white cursor-pointer">
        <ChevronLeft onClick={prevSlide} size={30} />
      </div>
      {/* Right Arrow */}
      <div className="absolute top-1/2 -translate-y-1/2 right-5 text-2xl rounded-full p-2 bg-black/20 text-white cursor-pointer">
        <ChevronRight onClick={nextSlide} size={30} />
      </div>
      <div className="absolute bottom-4 right-0 left-0 flex justify-center space-x-2">
        {images.map((_, index) => (
          <div
            key={index}
            onClick={() => setCurrentIndex(index)}
            className={`w-2 h-2 rounded-full cursor-pointer ${
              currentIndex === index ? 'bg-white' : 'bg-white/50'
            }`}
          ></div>
        ))}
      </div>
    </div>
  );
};

export default function Hero() {
  return (
    <section className="w-full bg-gray-100 pt-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-start mb-4">
          <a href="#" className="text-orange-600 hover:text-orange-700 font-medium text-sm">
            Sell on MartsPlaza
          </a>
        </div>
        <div className="flex flex-col md:flex-row gap-4 items-stretch">
          {/* Categories Sidebar */}
          <aside className="hidden md:block w-1/4 bg-white rounded-md shadow p-4">
            <h2 className="font-semibold mb-4 text-lg">Categories</h2>
            <ul className="space-y-3 text-gray-700">
              {categories.map((category) => (
                <li
                  key={category}
                  className="flex justify-between items-center cursor-pointer hover:text-orange-500"
                >
                  {category}
                  <ChevronRight className="w-5 h-5" />
                </li>
              ))}
            </ul>
          </aside>

          {/* Main Hero Content */}
          <div className="w-full md:w-1/2">
            <Carousel images={carouselImages} />
          </div>

          {/* Right Banners */}
          <div className="hidden md:flex flex-col gap-4 w-1/4">
            <Image
              src="/assets/advertcard1.jpg"
              alt="Advert Card Small 1"
              className="w-full h-1/2 rounded-md object-cover"
              width={300}
              height={200}
              unoptimized
            />
            <Image
              src="/assets/advertcard2.jpg"
              alt="Advert Card Small 2"
              className="w-full h-1/2 rounded-md object-cover"
              width={300}
              height={200}
              unoptimized
            />
          </div>
        </div>
      </div>
    </section>
  );
}
