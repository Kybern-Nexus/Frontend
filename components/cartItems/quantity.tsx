'use client';
import { useState } from 'react';
import { FiMinus, FiPlus } from 'react-icons/fi';

export default function Quantity() {
  const [count, setCount] = useState(1);

  const handleIncrement = () => setCount((prev) => prev + 1);
  const handleDecrement = () => {
    if (count > 1) setCount((prev) => prev - 1);
  };

  return (
    <div className="flex items-center gap-3 jakarta">
      {/* Minus Button */}
      <button
        onClick={handleDecrement}
        disabled={count === 1}
        className={`w-[32px] h-[32px] rounded-[8px] flex items-center justify-center 
          ${count === 1 ? 'bg-(--secondary-200) cursor-not-allowed opacity-60' : 'bg-(--secondary-500) hover:bg-(--secondary-600)'}
        `}
      >
        <svg
          width="17"
          height="3"
          viewBox="0 0 17 3"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M1.25 1.25H15.25"
            stroke="white"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {/* Quantity */}
      <span className="font-semibold text-lg">{count}</span>

      {/* Plus Button */}
      <button
        onClick={handleIncrement}
        className="w-[32px] h-[32px] rounded-[8px] flex items-center justify-center bg-(--secondary-500) hover:bg-(--secondary-600)"
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M8 1V15M1 8H15"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
    </div>
  );
}
