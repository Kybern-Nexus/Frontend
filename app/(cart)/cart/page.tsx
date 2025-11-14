'use client';
import { useState } from 'react';
import productImage from '@/assets/man.jpg';
import CartItems from '@/components/cart/cartItems';
import CartSummary from '@/components/cart/cartSummary';
import HomeNavbar from '@/components/homepage/homeNavbar';
import RecentlyViewed from '@/components/sliders/recentlyViewed';
import CustomerView from '@/components/sliders/customerViews';
import SellerFooter from '@/components/seller/sellerFooter';
import FloatingActionBar from '@/components/FloatingActionBar';
import WishList from '@/components/sliders/wishList';

export default function Cart() {
  const [cartItems, setCartItems] = useState([
    {
      id: 1,
      name: 'FeatherLike Tees - Men Tees',
      price: 3500,
      size: 'XL',
      color: 'Grey',
      storeName: 'Jare Stores and Clothings',
      image: productImage,
      tags: ['In stock', 'Verified'],
      quantity: 1,
    },
    {
      id: 2,
      name: 'FeatherLike Tees - Men Tees',
      price: 3500,
      size: 'XL',
      color: 'Grey',
      image: productImage,
      storeName: 'Jare Stores and Clothings',
      tags: ['In stock', 'Verified'],
      quantity: 1,
    },
    {
      id: 3,
      name: 'FeatherLike Tees - Men Tees',
      price: 3500,
      size: 'XL',
      color: 'Grey',
      image: productImage,
      storeName: 'Jare Stores and Clothings',
      tags: ['In stock', 'Verified'],
      quantity: 1,
    },
  ]);

  const handleQuantity = (id: number, type: 'inc' | 'dec') => {
    setCartItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              quantity:
                type === 'inc' ? item.quantity + 1 : item.quantity > 1 ? item.quantity - 1 : 1,
            }
          : item
      )
    );
  };

  const removeItem = (id: number) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  };

  const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const delivery = 3250;
  const total = subtotal + delivery;

  return (
    <>
      <div className="bg-[#f5f5f5]">
        <HomeNavbar />
        {/* <div className=""> */}
          <div className="flex gap-8 pt-[8rem] px-6 xl:px-10">
            {/* Cart Items Section */}
            <CartItems
              cartItems={cartItems}
              handleQuantity={handleQuantity}
              removeItem={removeItem}
            />

            {/* Cart Summary Section */}
            <CartSummary
              cartItems={cartItems}
              subtotal={subtotal}
              delivery={delivery}
              total={total}
            />
          </div>
          <div className="px-6 xl:px-10 pt-6 space-y-6">
            <WishList />
            <RecentlyViewed />
            <CustomerView />
          </div>
          <div className="mt-6">
            <SellerFooter />
          </div>
          <FloatingActionBar />
        </div>
      {/* </div> */}
    </>
  );
}
