import React from 'react';

const features = [
  'Show case your products',
  'Manage sales and inventory',
  'Get paid quickly nad securely',
];

export default function SellerList() {
  return (
    <div className="text-white pt-6">
      {features.map((feature, index) => (
        <div key={index} className="flex items-center gap-[16px] mb-3 px-4 ">
          <span className="">
            <svg
              width="21"
              height="21"
              viewBox="0 0 21 21"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M6.67001 1.26C7.88508 0.759948 9.18606 0.501792 10.5 0.5C11.81 0.5 13.11 0.76 14.33 1.26C15.54 1.76 16.64 2.5 17.57 3.43C18.5 4.36 19.24 5.46 19.74 6.67C20.24 7.89 20.5 9.19 20.5 10.5C20.5 13.15 19.45 15.7 17.57 17.57C16.6426 18.5 15.5406 19.2376 14.3273 19.7404C13.114 20.2432 11.8134 20.5014 10.5 20.5C9.18606 20.4982 7.88508 20.2401 6.67001 19.74C5.45807 19.2363 4.35714 18.4989 3.43001 17.57C2.50002 16.6426 1.76244 15.5406 1.25962 14.3273C0.756795 13.114 0.498649 11.8134 0.500005 10.5C0.500005 7.85 1.55001 5.3 3.43001 3.43C4.36001 2.5 5.46001 1.76 6.67001 1.26ZM10.5 15.5L12.06 12.08L15.5 10.5L12.06 8.94L10.5 5.5L8.93001 8.94L5.50001 10.5L8.93001 12.08L10.5 15.5Z"
                fill="#D96C06"
              />
            </svg>
          </span>
          <p className="text-[14px] font-[300] leading-[120%] jakarta">
            {feature}
          </p>
        </div>
      ))}
    </div>
  );
}
