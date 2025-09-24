'use client';

import Image from 'next/image';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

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
  const [direction, setDirection] = useState(0); // 0: right, 1: left

  const prevSlide = useCallback(() => {
    setDirection(1);
    const isFirstSlide = currentIndex === 0;
    const newIndex = isFirstSlide ? images.length - 1 : currentIndex - 1;
    setCurrentIndex(newIndex);
  }, [currentIndex, images.length]);

  const nextSlide = useCallback(() => {
    setDirection(0);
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

  const slideVariants = {
    enter: (direction: number) => ({
      x: direction === 0 ? 300 : -300,
      opacity: 0,
      scale: 0.95,
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
    },
    exit: (direction: number) => ({
      x: direction === 0 ? -300 : 300,
      opacity: 0,
      scale: 0.95,
    }),
  };

  const slideTransition = {
    type: 'spring' as const,
    stiffness: 300,
    damping: 30,
    duration: 0.4,
  };

  return (
    <div className="relative w-full h-full overflow-hidden rounded-2xl">
      <AnimatePresence initial={false} custom={direction} mode="popLayout">
        <motion.div
          key={currentIndex}
          custom={direction}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={slideTransition}
          className="absolute w-full h-full"
        >
          <Image
            src={images[currentIndex]}
            alt={`Carousel image ${currentIndex + 1}`}
            fill
            className="object-cover rounded-2xl"
            unoptimized
          />
        </motion.div>
      </AnimatePresence>

      {/* Left Arrow */}
      <div className="absolute top-1/2 -translate-y-1/2 left-5 text-2xl rounded-full p-2 bg-black/20 text-white cursor-pointer z-10">
        <ChevronLeft onClick={prevSlide} size={30} />
      </div>

      {/* Right Arrow */}
      <div className="absolute top-1/2 -translate-y-1/2 right-5 text-2xl rounded-full p-2 bg-black/20 text-white cursor-pointer z-10">
        <ChevronRight onClick={nextSlide} size={30} />
      </div>

      <div className="absolute bottom-4 right-0 left-0 flex justify-center space-x-2 z-10">
        {images.map((_, index) => (
          <motion.div
            key={index}
            onClick={() => {
              setDirection(index > currentIndex ? 0 : 1);
              setCurrentIndex(index);
            }}
            className={`w-2 h-2 rounded-full cursor-pointer ${
              currentIndex === index ? 'bg-white' : 'bg-white/50'
            }`}
          ></motion.div>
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
          <a href="#" className="text-[#d96c06] hover:text-[#acae08] font-medium text-sm">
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
