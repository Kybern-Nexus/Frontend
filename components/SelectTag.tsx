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
    <div className="relative flex items-center">
      <select
        value={value}
        onChange={onChange}
        className={`appearance-none bg-transparent outline-none ${className}`}
      >
        {children}
      </select>
      <span>
        <svg
          className={`pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 transform text-gray-50`}
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M18 9L12 15L6 9"
            stroke="white"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </span>
    </div>
  );
}
