'use client';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';

const HomepageUpdated: React.FC = () => {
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
        <div className="relative w-full max-w-4xl mx-auto">
          <div className="flex justify-center">
            <button
              onClick={prevSlide}
              className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white p-2 rounded-full shadow"
            >
              ◀
            </button>
            <button
              onClick={nextSlide}
              className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white p-2 rounded-full shadow"
            >
              ▶
            </button>
          </div>
          <div className="flex justify-center overflow-hidden">
            {stores.map((store, index) => (
              <div
                key={store.id}
                className={`flex flex-col items-center min-w-[80px] transition-all duration-700 ease-in-out transform ${index === current ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0 absolute'}`}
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
        </div>
      </div>
    </div>
  );
};

export default HomepageUpdated;
