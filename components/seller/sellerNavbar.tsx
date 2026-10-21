'use client';

import { useState } from 'react';
import Btn from '../button/btn';
import HeaderLogo from '../icon/headerLogo';
import Link from 'next/link';
import { Menu } from 'lucide-react';

export default function SellerNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="relative">
      {/* Navbar */}
      <div className="fixed top-0 left-0 w-full z-50 bg-(--primary-500) lg:h-[88px] h-[72px]">
        <div className="flex items-center justify-between lg:pt-4 pt-6 lg:px-10 px-4">
          <div>
            <HeaderLogo />
          </div>
          <Link href="/inventory" className="text-white underline">
            Products & inventory
          </Link>
          <Link href="/conversations" className="text-white underline">
            Conversations
          </Link>
          <Link href="/selling-preferences" className="text-white underline">
            Selling preferences
          </Link>
          {/* Desktop view */}
          <div className="lg:flex hidden items-center gap-[24px]">
            <h2 className="text-white text-[16px] font-[500] leading-[120%] jakarta">
              About Martsplaza
            </h2>
            <h2 className="text-white text-[16px] font-[500] leading-[120%] jakarta">
              Drop-off Centers
            </h2>
            <div className="flex items-center gap-[8px]">
              <Btn
                type="button"
                className="border-[1px] w-[129px] h-[48px] cursor-pointer border-(--secondary-300) text-(--secondary-300)"
                text="Sign in"
              />
              <Link href="/create-store">
                <Btn
                  type="button"
                  hideIcon={true}
                  className="bg-(--secondary-500) w-[106px] h-[48px] cursor-pointer text-white"
                  text="Sign up"
                />
              </Link>
            </div>
          </div>

          {/* Hamburger Icon */}
          <div className="lg:hidden block">
            <button onClick={() => setMenuOpen(true)}>
              <Menu className="text-white w-6 h-6" />
            </button>
          </div>
        </div>
      </div>

      {/* Overlay */}
      {menuOpen && (
        <div className="fixed inset-0 bg-black/40 z-40" onClick={() => setMenuOpen(false)} />
      )}

      {/* mobile Menu */}
      <div
        className={`fixed top-0 right-0 h-full w-3/4 max-w-[300px] bg-white shadow-lg z-50 transform transition-transform duration-300 ${
          menuOpen ? 'translate-x-0' : 'translate-x-full'
        } overflow-y-auto`}
      >
        <div className="flex justify-between items-center p-4">
          <button onClick={() => setMenuOpen(false)}>
            <svg
              width="19"
              height="19"
              viewBox="0 0 19 19"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <line
                x1="2"
                y1="17.0201"
                x2="16.9907"
                y2="2.02944"
                stroke="#696969"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <line
                x1="1.9799"
                y1="2"
                x2="16.9706"
                y2="16.9907"
                stroke="#696969"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="flex flex-col p-4 gap-4">
          <div className="text-center">
            <h2 className="text-black text-[16px] font-[500] leading-[120%] jakarta border-b-[1px] border-(--gray-100) py-4">
              About Martsplaza
            </h2>
            <h2 className="text-black text-[16px] font-[500] leading-[120%] jakarta border-b-[1px] border-(--gray-100) py-4">
              Drop-off Centers
            </h2>
          </div>

          <div className="flex flex-col justify-center gap-3 pt-2 mx-auto">
            <Btn
              type="button"
              className="border-[1px] w-[204px] h-[44px] border-(--secondary-300) text-(--secondary-300)"
              text="Sign in"
            />
            <Link href="/create-store">
              <Btn
                type="button"
                hideIcon={true}
                className="bg-(--secondary-500) h-[44px] w-[204px] text-white"
                text="Sign up"
              />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
