'use client';

import { useState } from 'react';
import Btn from './btn';
import HeaderLogo from './headerLogo';
import Link from 'next/link';
import { Menu, X } from 'lucide-react'; // Using Lucide icons. You can change to any icon library

export default function SellerNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="relative">
      <div className="fixed top-0 left-0 w-full z-50 bg-(--primary-500) lg:h-[88px] h-[72px] shadow-md">
        <div className="flex items-center justify-between lg:pt-4 pt-6 lg:px-10 px-4">
          <div>
            <HeaderLogo />
          </div>

          {/* Desktop Menu */}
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
                className="border-[1px] w-[99px] cursor-pointer border-(--secondary-300) text-(--secondary-300)"
                text="Sign in"
              />
              <Link href="/createstore">
                <Btn
                  type="button"
                  className="bg-(--secondary-500) w-[106px] cursor-pointer text-white"
                  text="Sign up"
                />
              </Link>
            </div>
          </div>

          {/* Hamburger Icon */}
          <div className="lg:hidden block">
            <button onClick={() => setMenuOpen(!menuOpen)}>
              {menuOpen ? (
                <X className="text-white w-6 h-6" />
              ) : (
                <Menu className="text-white w-6 h-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {menuOpen && (
          <div className="lg:hidden absolute top-[72px] w-full bg-(--primary-500) shadow-lg px-4 pb-4 z-40">
            <h2 className="text-white text-[14px] font-[500] py-2 border-b">About Martsplaza</h2>
            <h2 className="text-white text-[14px] font-[500] py-2 border-b">Drop-off Centers</h2>
            <div className="flex flex-col gap-2 pt-2">
              <Btn
                type="button"
                className="border-[1px]  w-full border-(--secondary-300) text-(--secondary-300)"
                text="Sign in"
              />
              <Link href="/createstore">
                <Btn
                  type="button"
                  className="bg-(--secondary-500) w-full text-white"
                  text="Sign up"
                />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
