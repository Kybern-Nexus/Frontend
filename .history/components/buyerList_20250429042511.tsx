import React from 'react';
import { FaStar } from 'react-icons/fa'; // You can replace this with your image

const features = [
  'Discover products with ease',
  'Secure and fast transactions',
  'Track your orders effortlessly',
];

export default function FeatureList() {
  return (
    <div className="bg-orange-600 text-white p-6 rounded-[20px] w-fit">
      {features.map((feature, index) => (
        <div key={index} className="flex items-center gap-3 mb-3">
          <div className="w-5 h-5 bg-yellow-400 flex items-center justify-center rounded-full">
            <FaStar className="text-orange-700 text-[12px]" />
          </div>
          <p className="text-[16px] font-medium">{feature}</p>
        </div>
      ))}
    </div>
  );
}
