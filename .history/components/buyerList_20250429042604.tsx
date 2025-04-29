import React from 'react';

const features = [
  'Discover products with ease',
  'Secure and fast transactions',
  'Track your orders effortlessly',
];

export default function BuyerList() {
  return (
    <div className="bg-orange-600 text-white p-6 rounded-[20px] w-fit">
      {features.map((feature, index) => (
        <div key={index} className="flex items-center gap-3 mb-3">
          <div className="w-5 h-5 bg-yellow-400 flex items-center justify-center rounded-full">
            <span>
              <svg
                width="20"
                height="21"
                viewBox="0 0 20 21"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M6.17001 1.26C7.38508 0.759948 8.68606 0.501792 10 0.5C11.31 0.5 12.61 0.76 13.83 1.26C15.04 1.76 16.14 2.5 17.07 3.43C18 4.36 18.74 5.46 19.24 6.67C19.74 7.89 20 9.19 20 10.5C20 13.15 18.95 15.7 17.07 17.57C16.1426 18.5 15.0406 19.2376 13.8273 19.7404C12.614 20.2432 11.3134 20.5014 10 20.5C8.68606 20.4982 7.38508 20.2401 6.17001 19.74C4.95807 19.2363 3.85714 18.4989 2.93001 17.57C2.00002 16.6426 1.26244 15.5406 0.759617 14.3273C0.256795 13.114 -0.00135141 11.8134 5.32016e-06 10.5C5.32016e-06 7.85 1.05001 5.3 2.93001 3.43C3.86001 2.5 4.96001 1.76 6.17001 1.26ZM10 15.5L11.56 12.08L15 10.5L11.56 8.94L10 5.5L8.43001 8.94L5.00001 10.5L8.43001 12.08L10 15.5Z"
                  fill="#BDBF09"
                />
              </svg>
            </span>
            <FaStar className="text-orange-700 text-[12px]" />
          </div>
          <p className="text-[16px] font-medium">{feature}</p>
        </div>
      ))}
    </div>
  );
}
