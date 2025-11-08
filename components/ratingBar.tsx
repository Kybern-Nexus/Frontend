import React from 'react';

interface RatingBarProps {
  label: string;
  percentage: number;
}

const RatingBar: React.FC<RatingBarProps> = ({ label, percentage }) => {
  return (
    <div className="w-full jakarta leading-[120%]">
      <p className="text-(--gray-700) font-[400] text-[8px] mb-1">{label}</p>

      <div className="relative w-full h-[16px] bg-(--gray-50) rounded-[4px] overflow-hidden">
        <div
          className="h-full bg-(--primary-500) rounded-[4px] flex items-center justify-center text-white text-[8px] font-[500] leading-[120%]"
          style={{ width: `${percentage}%` }}
        >
          {percentage}%
        </div>
      </div>
    </div>
  );
};

export default RatingBar;
