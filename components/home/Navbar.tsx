'use client';
import React, { useState } from 'react';
import Image from 'next/image';
import { FaUserCircle, FaQuestionCircle, FaShoppingCart } from 'react-icons/fa';

const Navbar: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearch = () => {
    if (searchTerm.trim()) {
      console.log('Search for:', searchTerm);
    }
  };

  return (
    <div className="bg-[#D96C06] px-6 py-5 flex items-center justify-between">
      {/* Left: Logo */}
      <div className="flex items-center space-x-2 text-white font-semibold font-poppins text-lg cursor-pointer select-none">
        <Image
          src="/assets/logo.svg"
          alt="Logo"
          width={32}
          height={32}
          className="w-8 h-8 rounded-full"
        />
        <span>MartsPlaza</span>
      </div>

      {/* Center: Search Bar */}
      <div className="flex flex-1 max-w-xl mx-6">
        <input
          type="text"
          placeholder="Search for products, brands and categories"
          className="flex-grow rounded-l-md px-4 py-2 focus:outline-none bg-white"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <button
          onClick={handleSearch}
          className="bg-[#BDBF09] hover:bg-green-700 text-white px-4 rounded-r-md"
        >
          Search
        </button>
      </div>

      {/* Right: Account, Help, Cart */}
      <div className="flex items-center space-x-6 text-white">
        {/* Account Dropdown */}
        <div className="relative">
          <button className="flex items-center space-x-1 focus:outline-none">
            <FaUserCircle size={20} />
            <span>Account</span>
            <svg
              className="w-3 h-3 ml-1"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
            </svg>
          </button>
        </div>

        {/* Help Dropdown */}
        <div className="relative">
          <button className="flex items-center space-x-1 focus:outline-none">
            <FaQuestionCircle size={20} />
            <span>Help</span>
            <svg
              className="w-3 h-3 ml-1"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
            </svg>
          </button>
        </div>

        {/* Cart Icon */}
        <div className="relative cursor-pointer">
          <FaShoppingCart size={20} />
          <span className="absolute -top-2 -right-2 bg-green-600 text-white rounded-full text-xs w-5 h-5 flex items-center justify-center">
            0
          </span>
        </div>
      </div>
    </div>
  );
};

export default Navbar;
