import React from 'react';
import Image from 'next/image';

const Hero: React.FC = () => {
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
          <div className="flex-1">
            <div className="flex-1">
              <div className="flex flex-col lg:flex-row gap-4">
                {/* Left: Large Advert */}
                <div className="flex-1">
                  <Image
                    src="/assets/advert_card.png"
                    alt="Advert Card"
                    className="w-full h-full rounded-md object-cover"
                    width={100}
                    height={100}
                    unoptimized
                  />
                </div>
                {/* Right: Two Small Adverts Stacked */}
                <div className="flex flex-col gap-4 w-full lg:w-1/2 max-w-xs">
                  <Image
                    src="/assets/advertcard1.png"
                    alt="Advert Card Small 1"
                    className="w-full rounded-md object-cover"
                    width={100}
                    height={100}
                    unoptimized
                  />
                  <Image
                    src="/assets/advertcard2.png"
                    alt="Advert Card Small 2"
                    className="w-full rounded-md object-cover"
                    width={100}
                    height={100}
                    unoptimized
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
