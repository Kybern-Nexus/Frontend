import React from 'react';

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
            <div className="w-full flex flex-cols-1 lg:grid-cols-4 gap-4">
              {/* Large Banner - takes 3 columns on large screens */}
              <section className="relative w-full bg-orange-500 overflow-hidden">
                <div className="grid md:grid-cols-2">
                  {/* Left Content */}
                  <div className="relative flex flex-col justify-center px-8 py-12 text-white bg-orange-500">
                    {/* Decorative circles */}
                    <div className="absolute inset-0 overflow-hidden">
                      <svg
                        className="absolute top-0 left-0 w-full h-full"
                        xmlns="http://www.w3.org/2000/svg"
                        preserveAspectRatio="none"
                      >
                        <circle
                          cx="30%"
                          cy="40%"
                          r="200"
                          stroke="white"
                          strokeWidth="2"
                          fill="none"
                          opacity="0.2"
                        />
                        <circle
                          cx="80%"
                          cy="10%"
                          r="150"
                          stroke="white"
                          strokeWidth="2"
                          fill="none"
                          opacity="0.2"
                        />
                      </svg>
                    </div>

                    {/* Text */}
                    <span className="text-sm font-semibold z-10">MartsPlaza</span>
                    <h1 className="text-4xl font-bold mt-2 z-10">Last Price?</h1>
                    <p className="mt-2 text-sm z-10">Get the best prices on the things you love</p>

                    {/* Discount Tag */}
                    <div className="mt-4 inline-flex items-center bg-white rounded-full px-4 py-2 z-10">
                      <span className="text-green-600 font-medium text-lg mr-2">Up to</span>
                      <span className="text-orange-500 font-bold text-xl">30% discount</span>
                    </div>
                  </div>

                  {/* Right Image */}
                  <div className="relative bg-lime-400 flex items-center justify-center p-4">
                    {/* <Image
            src="/images/banner-people.png" // Place your image in public/images
            alt="Two people bargaining"
            width={500}
            height={400}
            className="object-contain"
          /> */}
                  </div>
                </div>

                {/* Pagination dots */}
                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
                  <span className="w-2 h-2 bg-white rounded-full"></span>
                  <span className="w-2 h-2 bg-white opacity-50 rounded-full"></span>
                  <span className="w-2 h-2 bg-white opacity-50 rounded-full"></span>
                </div>
              </section>
              {/* Smaller Banners - takes 1 column on large screens */}
              <div className="lg:col-span-1 flex flex-col gap-4">
                {[0, 1].map((_, idx) => (
                  <div
                    key={idx}
                    className="relative flex-1 bg-lime-400 rounded-lg p-4 text-white overflow-hidden"
                  >
                    <div className="z-10">
                      <h4 className="font-semibold mb-1">Last Price?</h4>
                      <p className="mb-2 text-sm">Get the best prices on the things you love</p>
                      <div className="inline-block bg-white text-lime-700 font-semibold px-3 py-1 rounded-full text-xs">
                        Up to 30% discount
                      </div>
                    </div>
                    {/* Placeholder for image */}
                    <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-[url('/assets/Hero.png')] bg-cover bg-center rounded-r-lg opacity-90" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
