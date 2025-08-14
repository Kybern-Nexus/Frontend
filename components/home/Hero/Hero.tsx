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
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
              {/* Large Banner - takes 3 columns on large screens */}
              <div className="lg:col-span-3">
                <div className="relative bg-orange-400 rounded-lg flex items-center p-6 text-white overflow-hidden h-full">
                  <div className="z-10 max-w-md">
                    <h3 className="text-3xl font-bold mb-2">Featured Product</h3>
                    <p className="mb-4">Stylish and comfortable t-shirt for everyday wear.</p>
                    <div className="inline-block bg-white text-orange-500 font-semibold px-4 py-2 rounded-full">
                      Up to <span className="text-2xl">30%</span> discount
                    </div>
                  </div>
                  {/* Placeholder for image */}
                  <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-[url('/assets/Hero.png')] bg-cover bg-center rounded-r-lg opacity-90" />
                  {/* Carousel dots */}
                  <div className="absolute bottom-4 left-6 flex space-x-2 z-20">
                    {[0, 1, 2, 3].map((dot) => (
                      <span
                        key={dot}
                        className={`w-3 h-3 rounded-full ${
                          dot === 0 ? 'bg-white' : 'bg-white/50'
                        } cursor-pointer`}
                      />
                    ))}
                  </div>
                </div>
              </div>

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
