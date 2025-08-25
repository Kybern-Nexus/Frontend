'use client';
import React, { useState, useEffect } from 'react';
import Image from 'next/image';

const Homepage: React.FC = () => {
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
          <div className="flex justify-center relative">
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
          <div className="flex gap-6 overflow-hidden">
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

      <section className="w-full bg-gray-100 pt-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-center">
            <div className="w-full max-w-2xl">
              <div className="relative bg-white rounded-lg shadow-lg p-6 text-gray-800 overflow-hidden">
                <Image
                  src="/assets/Hero.png"
                  alt="Featured Product"
                  height={400}
                  width={400}
                  className="w-full h-auto rounded-lg mb-4"
                  unoptimized
                />
                <h3 className="text-3xl font-bold mb-2">FeatherLike Tees</h3>
                <p className="text-lg mb-4">Stylish and comfortable t-shirt for everyday wear.</p>
                <div className="text-2xl font-semibold mb-4">₦3,750.00</div>
                <div className="flex space-x-4">
                  <button className="bg-orange-500 text-white px-4 py-2 rounded-full hover:bg-orange-600">
                    Buy Now
                  </button>
                  <button className="border border-orange-500 text-orange-500 px-4 py-2 rounded-full hover:bg-orange-500 hover:text-white">
                    Make an Offer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="w-full bg-gray-100 pt-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-center">
            <div className="w-full max-w-2xl">
              <div className="relative bg-white rounded-lg shadow-lg p-6 text-gray-800 overflow-hidden">
                <Image
                  src="/assets/Hero.png"
                  alt="Featured Product"
                  height={400}
                  width={400}
                  className="w-full h-auto rounded-lg mb-4"
                  unoptimized
                />
                <h3 className="text-3xl font-bold mb-2">FeatherLike Tees</h3>
                <p className="text-lg mb-4">Stylish and comfortable t-shirt for everyday wear.</p>
                <div className="text-2xl font-semibold mb-4">₦3,750.00</div>
                <div className="flex space-x-4">
                  <button className="bg-orange-500 text-white px-4 py-2 rounded-full hover:bg-orange-600">
                    Buy Now
                  </button>
                  <button className="border border-orange-500 text-orange-500 px-4 py-2 rounded-full hover:bg-orange-500 hover:text-white">
                    Make an Offer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="w-full  pt-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-center">
            <div className="w-full max-w-2xl">
              <div className="relative bg-white rounded-lg shadow-lg p-6 text-gray-800 overflow-hidden">
                <Image
                  src="/assets/Hero.png"
                  alt="Featured Product"
                  height={400}
                  width={400}
                  className="w-full h-auto rounded-lg mb-4"
                  unoptimized
                />
                <h3 className="text-3xl font-bold mb-2">FeatherLike Tees</h3>
                <p className="text-lg mb-4">Stylish and comfortable t-shirt for everyday wear.</p>
                <div className="text-2xl font-semibold mb-4">₦3,750.00</div>
                <div className="flex space-x-4">
                  <button className="bg-orange-500 text-white px-4 py-2 rounded-full hover:bg-orange-600">
                    Buy Now
                  </button>
                  <button className="border border-orange-500 text-orange-500 px-4 py-2 rounded-full hover:bg-orange-500 hover:text-white">
                    Make an Offer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="w-full bg-gray-100 pt-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-center">
            <div className="w-full max-w-2xl">
              <div className="relative bg-white rounded-lg shadow-lg p-6 text-gray-800 overflow-hidden">
                <Image
                  src="/assets/Hero.png"
                  alt="Featured Product"
                  height={400}
                  width={400}
                  className="w-full h-auto rounded-lg mb-4"
                  unoptimized
                />
                <h3 className="text-3xl font-bold mb-2">FeatherLike Tees</h3>
                <p className="text-lg mb-4">Stylish and comfortable t-shirt for everyday wear.</p>
                <div className="text-2xl font-semibold mb-4">₦3,750.00</div>
                <div className="flex space-x-4">
                  <button className="bg-orange-500 text-white px-4 py-2 rounded-full hover:bg-orange-600">
                    Buy Now
                  </button>
                  <button className="border border-orange-500 text-orange-500 px-4 py-2 rounded-full hover:bg-orange-500 hover:text-white">
                    Make an Offer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* New Section for Top Selling */}
      <section className="w-full bg-white py-6 border border-gray-300 rounded-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-center">Top Selling</h2>
          <div className="flex justify-center space-x-4 mt-4">
            <div className="bg-white rounded-lg shadow-lg p-4 text-gray-800 overflow-hidden">
              <Image
                src="/assets/images/image 26.png" // Replace with actual image path
                alt="Quality IPHONE 16 Pro"
                height={200}
                width={200}
                className="w-full h-auto rounded-lg mb-2"
                unoptimized
              />
              <h3 className="text-xl font-bold mb-1">Quality IPHONE 16 Pro</h3>
              <div className="text-lg font-semibold mb-2">₦3,300</div>
              <span className="text-sm text-orange-500">Negotiable</span>
            </div>
            <div className="bg-white rounded-lg shadow-lg p-4 text-gray-800 overflow-hidden">
              <Image
                src="/assets/images/image 27.png" // Replace with actual image path
                alt="Electric Kettle"
                height={200}
                width={200}
                className="w-full h-auto rounded-lg mb-2"
                unoptimized
              />
              <h3 className="text-xl font-bold mb-1">Electric Kettle</h3>
              <div className="text-lg font-semibold mb-2">₦3,300</div>
              <span className="text-sm text-orange-500">Negotiable</span>
            </div>
            <div className="bg-white rounded-lg shadow-lg p-4 text-gray-800 overflow-hidden">
              <Image
                src="/assets/images/image 29.png" // Replace with actual image path
                alt="Men's White Sneakers"
                height={200}
                width={200}
                className="w-full h-auto rounded-lg mb-2"
                unoptimized
              />
              <h3 className="text-xl font-bold mb-1">Men&apos;s White Sneakers</h3>
              <div className="text-lg font-semibold mb-2">₦3,300</div>
              <span className="text-sm text-orange-500">Negotiable</span>
            </div>
          </div>
        </div>
      </section>
      <section className="w-full bg-gray-100 pt-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-center">
            <div className="w-full max-w-2xl">
              <div className="relative bg-white rounded-lg shadow-lg p-6 text-gray-800 overflow-hidden">
                <Image
                  src="/assets/Hero.png"
                  alt="Featured Product"
                  height={400}
                  width={400}
                  className="w-full h-auto rounded-lg mb-4"
                  unoptimized
                />
                <h3 className="text-3xl font-bold mb-2">FeatherLike Tees</h3>
                <p className="text-lg mb-4">Stylish and comfortable t-shirt for everyday wear.</p>
                <div className="text-2xl font-semibold mb-4">₦3,750.00</div>
                <div className="flex space-x-4">
                  <button className="bg-orange-500 text-white px-4 py-2 rounded-full hover:bg-orange-600">
                    Buy Now
                  </button>
                  <button className="border border-orange-500 text-orange-500 px-4 py-2 rounded-full hover:bg-orange-500 hover:text-white">
                    Make an Offer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="w-full bg-gray-100 pt-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-center">
            <div className="w-full max-w-2xl">
              <div className="relative bg-white rounded-lg shadow-lg p-6 text-gray-800 overflow-hidden">
                <Image
                  src="/assets/Hero.png"
                  alt="Featured Product"
                  height={400}
                  width={400}
                  className="w-full h-auto rounded-lg mb-4"
                  unoptimized
                />
                <h3 className="text-3xl font-bold mb-2">FeatherLike Tees</h3>
                <p className="text-lg mb-4">Stylish and comfortable t-shirt for everyday wear.</p>
                <div className="text-2xl font-semibold mb-4">₦3,750.00</div>
                <div className="flex space-x-4">
                  <button className="bg-orange-500 text-white px-4 py-2 rounded-full hover:bg-orange-600">
                    Buy Now
                  </button>
                  <button className="border border-orange-500 text-orange-500 px-4 py-2 rounded-full hover:bg-orange-500 hover:text-white">
                    Make an Offer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="w-full bg-gray-100 pt-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-center">
            <div className="w-full max-w-2xl">
              <div className="relative bg-white rounded-lg shadow-lg p-6 text-gray-800 overflow-hidden">
                <Image
                  src="/assets/Hero.png"
                  alt="Featured Product"
                  height={400}
                  width={400}
                  className="w-full h-auto rounded-lg mb-4"
                  unoptimized
                />
                <h3 className="text-3xl font-bold mb-2">FeatherLike Tees</h3>
                <p className="text-lg mb-4">Stylish and comfortable t-shirt for everyday wear.</p>
                <div className="text-2xl font-semibold mb-4">₦3,750.00</div>
                <div className="flex space-x-4">
                  <button className="bg-orange-500 text-white px-4 py-2 rounded-full hover:bg-orange-600">
                    Buy Now
                  </button>
                  <button className="border border-orange-500 text-orange-500 px-4 py-2 rounded-full hover:bg-orange-500 hover:text-white">
                    Make an Offer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="w-full bg-gray-100 pt-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-center">
            <div className="w-full max-w-2xl">
              <div className="relative bg-white rounded-lg shadow-lg p-6 text-gray-800 overflow-hidden">
                <Image
                  src="/assets/Hero.png"
                  alt="Featured Product"
                  height={400}
                  width={400}
                  className="w-full h-auto rounded-lg mb-4"
                  unoptimized
                />
                <h3 className="text-3xl font-bold mb-2">FeatherLike Tees</h3>
                <p className="text-lg mb-4">Stylish and comfortable t-shirt for everyday wear.</p>
                <div className="text-2xl font-semibold mb-4">₦3,750.00</div>
                <div className="flex space-x-4">
                  <button className="bg-orange-500 text-white px-4 py-2 rounded-full hover:bg-orange-600">
                    Buy Now
                  </button>
                  <button className="border border-orange-500 text-orange-500 px-4 py-2 rounded-full hover:bg-orange-500 hover:text-white">
                    Make an Offer
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <button>Load More</button>
    </div>
  );
};

export default Homepage;
