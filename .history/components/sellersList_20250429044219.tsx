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
            
          </span>
          <p className="text-[14px] font-[300] leading-[120%] jakarta">
            {feature}
          </p>
        </div>
      ))}
    </div>
  );
}
