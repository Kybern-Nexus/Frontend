'use client';
import React, { ReactNode, useState } from 'react';

interface SelectTagProps {
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  children: ReactNode;
  className?: string;
  iconClassName?: string;
}

export default function SelectTag({ value, onChange, children, className }: SelectTagProps) {
  return (
    <div className="relative w-full">
      <select
        value={value}
        onChange={onChange}
        className={`appearance-none font-[300] pl-2 bg-transparent outline-none rounded-[8px] focus:border-(--secondary-600) text-[#1E1E1E] jakarta text-[14px] leading-[120%]  ${className}`}
      >
        {children}
      </select>

      {/* Dropdown Icon */}
      <svg
        className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 transform text-gray-500 `}
        xmlns="http://www.w3.org/2000/svg"
        width="12"
        height="8"
        viewBox="0 0 12 8"
        fill="none"
      >
        <path
          d="M11 1.50004C11 1.50004 7.31756 6.49999 5.99996 6.5C4.68237 6.50001 1 1.5 1 1.5"
          stroke="#696E71"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
