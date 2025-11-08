'use client';
import { useState } from 'react';
import { FaStar } from 'react-icons/fa6';

interface StarRatingProps {
  value?: number;
  onChange?: (rating: number) => void;
  size?: number;
  readOnly?: boolean;
}

export default function StarRating({ value = 0, onChange, readOnly = false }: StarRatingProps) {
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <div className="flex items-center gap-[10px]">
      {Array.from({ length: 5 }).map((_, i) => {
        const ratingValue = i + 1;
        const isFilled = hovered ? ratingValue <= hovered : ratingValue <= Math.round(value);

        return (
          <FaStar
            key={i}
            onMouseEnter={() => !readOnly && setHovered(ratingValue)}
            onMouseLeave={() => !readOnly && setHovered(null)}
            onClick={() => !readOnly && onChange && onChange(ratingValue)}
            className={`cursor-pointer h-[18px] w-[18px] ${
              isFilled ? 'text-[#F6B01E] fill-[#F6B01E]' : 'text-(--gray-100)'
            } ${readOnly ? 'cursor-default' : ''}`}
          />
        );
      })}
    </div>
  );
}
