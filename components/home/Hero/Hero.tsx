'use client';
import { useState, useEffect } from 'react';
import React from 'react';
import Image from 'next/image';

const Hero: React.FC = () => {
  const slides = [
    {
      id: 1,
      img: '/assets/advert_card.png', // main banner
    },
    {
      id: 2,
      img: '/assets/advertcard1.png', // smaller variant
    },
    {
      id: 3,
      img: '/assets/advertcard2.png', // smaller variant
    },
  ];

  const [current, setCurrent] = useState(0);

  // Auto-advance slides every 0.5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
    }, 500); // 500ms = 0.5 seconds

    // Clean up interval on component unmount
    return () => clearInterval(interval);
  }, [slides.length]);

  const nextSlide = () => {
    setCurrent((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
  };

  const prevSlide = () => {
    setCurrent((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  return (
    <section className="w-full bg-gray-100 pt-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-start mb-4">
          <a href="" className="text-orange-600 hover:text-orange-700 font-medium text-sm">
            Sell on Martsplaza
          </a>
        </div>
        <div className="flex flex-col md:flex-row gap-4">
          {/* Categories Sidebar */}
          <aside className="hidden md:block w-1/4 bg-white rounded-md shadow p-2 top-9">
            <h2 className="font-semibold mb-4">Categories</h2>
            <ul className="space-y-3 text-gray-700">
              {[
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
              ].map((category) => (
                <li
                  key={category}
                  className="flex justify-between items-center cursor-pointer hover:text-orange-500"
                >
                  {category}
                  <span>{'>'}</span>
                </li>
              ))}
            </ul>
          </aside>

          {/* Main Hero Content */}
          <section className="w-full relative overflow-hidden">
            {/* Slide */}
            <div className="relative w-full h-[280px] md:h-[400px] lg:h-[500px] transition-all duration-500 flex items-center">
              <Image
                src={slides[current].img}
                alt={`Slide ${current + 1}`}
                fill
                className="object-cover"
              />
              {/* <div className="absolute top-1/2 left-4 transform -translate-y-1/2 bg-transparent p-4">
                <h2 className="text-white text-2xl font-bold">Last Price?</h2>
                <p className="text-white">Get the best prices on the things you love.</p>
                <p className="text-white font-bold">Up to 30% discount!</p>
              </div> */}
            </div>

            {/* Dots navigation */}
            <div className="absolute bottom-4 w-full flex justify-center space-x-2">
              {slides.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrent(i)}
                  className={`w-3 h-3 rounded-full ${current === i ? 'bg-white' : 'bg-gray-400'}`}
                />
              ))}
            </div>

            {/* Prev/Next buttons */}
            <button
              onClick={prevSlide}
              className="absolute top-1/2 left-4 -translate-y-1/2 bg-white/70 rounded-full p-2"
            >
              ◀
            </button>
            <button
              onClick={nextSlide}
              className="absolute top-1/2 right-4 -translate-y-1/2 bg-white/70 rounded-full p-3"
            >
              ▶
            </button>
          </section>
        </div>
      </div>
    </section>
  );
};
export default Hero;
