'use client';

import Link from 'next/link';
import Btn from '../button/btn';
import RecentlyViewed from '../sliders/recentlyViewed';

interface CartItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

interface CartSummaryProps {
  cartItems: CartItem[];
  subtotal: number;
  delivery: number;
  total: number;
}

export default function CartSummary({ cartItems, subtotal, delivery, total }: CartSummaryProps) {
  return (
    <div className="w-[30%]">
      <div className="w-full jakarta leading-[120%] border-[1px] border-(--gray-200) rounded-[16px] bg-white">
        <h2 className="text-[16px] font-[400] text-(--gray-900) border-b-[1px] border-(--gray-100) p-3">
          CART SUMMARY
        </h2>
        <div className="space-y-2 text-[14px] text-(--gray-400) border-b-[1px] border-(--gray-100) p-3">
          <div className="flex justify-between">
            <span>Items Total</span>
            <span className="text-(--gray-800)">
              {cartItems.reduce((a, b) => a + b.quantity, 0)}
            </span>
          </div>
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span className="text-(--gray-800)">₦{subtotal.toLocaleString()}</span>
          </div>
          <div className="flex justify-between">
            <span>Delivery</span>
            <span className="text-(--gray-800)">₦{delivery.toLocaleString()}</span>
          </div>
        </div>
        <div className="flex justify-between pt-3 font-[600] text-(--gray-800) text-[16px] px-3">
          <span>Total</span>
          <span>₦{total.toLocaleString()}</span>
        </div>
        <Link href="/checkout">
          <div className="my-6 mx-3">
            <Btn
              text={`Continue to checkout (₦${total.toLocaleString()})`}
              className="h-[48px] w-full text-white text-[16px] bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] to-100%"
              hideIcon={true}
            />
          </div>
        </Link>
      </div>
    </div>
  );
}
