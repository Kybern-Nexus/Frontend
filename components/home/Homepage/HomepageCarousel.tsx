'use client';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';

const HomepageCarousel: React.FC = () => {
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
    { id: 6, name: 'Safeway', logo: '/stores/safeway.png' },
  ];

  const [current, setCurrent] = useState(0);

  // Auto-advance slides every 3 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrent((prev) => (prev === stores.length - 1 ? 0 : prev + 1));
    }, 3000); // 3000ms = 3 seconds

    // Clean up interval on component unmount
    return () => clearInterval(interval);
  }, [stores.length]);

  const nextSlide = () => {
    setCurrent((prev) => (prev === stores.length - 1 ? 0 : prev + 1));
  };

  const prevSlide = () => {
    setCurrent((prev) => (prev === 0 ? stores.length - 1 : prev - 1));
  };

  return (
    <div>
      <div className="w-full px-4 py-6 flex flex-col items-center">
        <h2 className="text-lg font-semibold mb-4 text-center">Top Selling Stores</h2>
        <div className="relative w-full max-w-4xl">
          <div className="flex justify-center">
            <button
              onClick={prevSlide}
              className="absolute left-0 z-10 bg-white p-2 rounded-full shadow"
            >
              ◀
            </button>
            <button
              onClick={nextSlide}
              className="absolute right-0 z-10 bg-white p-2 rounded-full shadow"
            >
              ▶
            </button>
          </div>
          <div className="flex gap-6 overflow-hidden">
            {stores.map((store, index) => (
              <div
                key={store.id}
                className={`flex flex-col items-center min-w-[80px] transition-transform duration-500 ${index === current ? 'opacity-100' : 'opacity-0'}`}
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
              </div>
            ))}
          </div>
          <div className="absolute bottom-4 w-full flex justify-center space-x-2">
            {stores.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`w-3 h-3 rounded-full ${current === i ? 'bg-orange-500' : 'bg-gray-400'}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomepageCarousel;
