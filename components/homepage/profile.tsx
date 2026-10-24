'use client';
import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';

export default function Profile() {
  const { user, logoutUser } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <>
      <div className="flex items-center gap-[18px]">
        {/* Direct Messages link */}
        <Link
          href="/messages"
          className="flex items-center gap-[6px] text-white hover:text-(--secondary-400) transition-colors text-[15px] font-[500] px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20"
          title="Open buyer-store conversations and PricePal negotiations"
        >
          <span>💬</span>
          <span>Messages &amp; PricePal</span>
        </Link>

        {/* profile dropdown */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="flex items-center gap-[8px] cursor-pointer text-white hover:opacity-90"
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M20 21V19C20 17.9391 19.5786 16.9217 18.8284 16.1716C18.0783 15.4214 17.0609 15 16 15H8C6.93913 15 5.92172 15.4214 5.17157 16.1716C4.42143 16.9217 4 17.9391 4 19V21M16 7C16 9.20914 14.2091 11 12 11C9.79086 11 8 9.20914 8 7C8 4.79086 9.79086 3 12 3C14.2091 3 16 4.79086 16 7Z"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <h2 className="text-[16px] jakarta font-[600] leading-[120%]">
              {user ? user.first_name || 'My Account' : 'Account'}
            </h2>
            <svg
              width="14"
              height="8"
              viewBox="0 0 14 8"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
            >
              <path
                d="M13 1L7 7L1 1"
                stroke="white"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {/* Dropdown popup */}
          {open && (
            <div className="absolute right-0 mt-3 w-72 bg-white rounded-xl shadow-2xl border border-gray-200 py-3 z-50 text-gray-800 text-sm">
              {user ? (
                <>
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="font-semibold text-gray-900 truncate">{user.email}</p>
                    <span className="inline-block mt-1 text-[11px] font-medium bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">
                      Role: {user.role || 'User'}
                    </span>
                  </div>
                  <div className="py-1">
                    <Link
                      href="/messages"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 font-medium text-emerald-800"
                    >
                      💬 Messages &amp; Negotiations (PricePal)
                    </Link>
                    <Link
                      href="/selling-preferences"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100"
                    >
                      ⚙️ Merchant Selling Preferences (PricePal)
                    </Link>
                    <Link
                      href="/fulfilment"
                      onClick={() => setOpen(false)}
                      className="block px-4 py-2 hover:bg-gray-100"
                    >
                      Delivery and pickup
                    </Link>
                    <Link
                      href="/inventory"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100"
                    >
                      📦 Inventory &amp; Restock
                    </Link>
                    <Link
                      href="/create-store"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100"
                    >
                      🏬 Merchant Store Setup
                    </Link>
                    <Link
                      href="/seller"
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100"
                    >
                      📊 Seller Dashboard
                    </Link>
                  </div>
                  <div className="border-t border-gray-100 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        void logoutUser();
                      }}
                      className="w-full text-left px-4 py-2 text-rose-600 hover:bg-rose-50"
                    >
                      Sign Out
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="font-semibold text-gray-900">Welcome to MartsPlaza</p>
                    <p className="text-xs text-gray-500">
                      Sign in to test buyer/seller negotiation
                    </p>
                  </div>
                  <div className="py-1">
                    <Link
                      href="/login"
                      onClick={() => setOpen(false)}
                      className="block px-4 py-2 font-semibold text-(--primary-600) hover:bg-gray-100"
                    >
                      Sign In
                    </Link>
                    <Link
                      href="/sign-up"
                      onClick={() => {
                        localStorage.setItem('selectedRole', 'BUYER');
                        setOpen(false);
                      }}
                      className="block px-4 py-2 hover:bg-gray-100"
                    >
                      Create Buyer Account
                    </Link>
                    <Link
                      href="/sign-up"
                      onClick={() => {
                        localStorage.setItem('selectedRole', 'MERCHANT');
                        setOpen(false);
                      }}
                      className="block px-4 py-2 hover:bg-gray-100"
                    >
                      Create Seller Account
                    </Link>
                    <div className="border-t border-gray-100 my-1"></div>
                    <Link
                      href="/messages"
                      onClick={() => setOpen(false)}
                      className="block px-4 py-2 text-emerald-800 hover:bg-gray-100 font-medium"
                    >
                      💬 Test Messages &amp; PricePal
                    </Link>
                    <Link
                      href="/create-store"
                      onClick={() => setOpen(false)}
                      className="block px-4 py-2 hover:bg-gray-100"
                    >
                      🏬 Merchant Store Setup
                    </Link>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* help */}
        <div className="flex items-center gap-[8px]">
          <svg
            width="25"
            height="24"
            viewBox="0 0 25 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M9.59 9C9.8251 8.33167 10.2892 7.76811 10.9 7.40913C11.5108 7.05016 12.2289 6.91894 12.9272 7.03871C13.6255 7.15849 14.2588 7.52152 14.7151 8.06353C15.1713 8.60553 15.4211 9.29152 15.42 10C15.42 12 12.42 13 12.42 13M12.5 17H12.51M22.5 12C22.5 17.5228 18.0228 22 12.5 22C6.97715 22 2.5 17.5228 2.5 12C2.5 6.47715 6.97715 2 12.5 2C18.0228 2 22.5 6.47715 22.5 12Z"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <h2 className="text-[16px] jakarta font-[600] leading-[120%] text-white">Help</h2>
        </div>

        {/* cart */}
        <Link
          href="/cart"
          className="flex items-center justify-center gap-[14px] w-[152px] h-[48px] rounded-[10px] border-[1px] border-(--secondary-500) "
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M1 1H5L7.68 14.39C7.77144 14.8504 8.02191 15.264 8.38755 15.5583C8.75318 15.8526 9.2107 16.009 9.68 16H19.4C19.8693 16.009 20.3268 15.8526 20.6925 15.5583C21.0581 15.264 21.3086 14.8504 21.4 14.39L23 6H6M10 21C10 21.5523 9.55228 22 9 22C8.44772 22 8 21.5523 8 21C8 20.4477 8.44772 20 9 20C9.55228 20 10 20.4477 10 21ZM21 21C21 21.5523 20.5523 22 20 22C19.4477 22 19 21.5523 19 21C19 20.4477 19.4477 20 20 20C20.5523 20 21 20.4477 21 21Z"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <h2 className="text-[16px] jakarta font-[600] leading-[120%] text-white">My Cart</h2>
        </Link>
      </div>
    </>
  );
}
