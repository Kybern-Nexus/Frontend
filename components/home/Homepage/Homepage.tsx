import React from 'react';
import Image from 'next/image';

const Homepage: React.FC = () => {
  return (
    <div>
      {/* New Section Above the Card */}
      <section className="w-full bg-white py-2 border border-gray-300 rounded-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-center">Top Selling Stores</h2>
          <div className="flex justify-center space-x-4 mt-4">
            <Image
              src="/assets/cf036cf2d77e613138a9137d479a1fad622f2ac7.png"
              alt="Top Selling Stores"
              height={64}
              width={64}
              unoptimized
            />
            {/* Add more images as needed */}
          </div>
        </div>
      </section>

      {/* Hero Section */}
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
    </div>
  );
};

export default Homepage;
