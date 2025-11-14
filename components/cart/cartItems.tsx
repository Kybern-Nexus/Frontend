import Image from 'next/image';
import { Minus, Plus, Trash2 } from 'lucide-react';
import Quantity from './quantity';
import { formatPrice } from '../formatPrice';
import InStock from '../icon/inStock';
import Negotiable from '../icon/negotiable';

interface CartItem {
  id: number;
  name: string;
  price: number;
  size: string;
  storeName: string;
  color: string;
  image: any;
  tags: string[];
  quantity: number;
}

interface CartItemsProps {
  cartItems: CartItem[];
  handleQuantity: (id: number, type: 'inc' | 'dec') => void;
  removeItem: (id: number) => void;
}

export default function CartItems({ cartItems, handleQuantity, removeItem }: CartItemsProps) {
  return (
    <div className="w-[70%]">
      <div className="rounded-[16px] border-[1px] border-(--gray-200) w-full jakarta leading-[120%]">
        <h2 className="text-[20px] font-[600] border-b-[1px] border-(--gray-200) text-(--gray-800) p-4">
          Cart ({cartItems.length})
        </h2>
        <div className="space-y-4">
          {cartItems.map((item) => (
            <div
              className="border-[1px] border-(--gray-100) bg-white rounded-[16px] m-4"
              key={item.id}
            >
              <div className="flex justify-between px-4 pt-3">
                <div className="flex gap-4">
                  <div className="relative w-[82px] h-[66px] rounded-lg overflow-hidden bg-gray-100">
                    <Image src={item.image} alt={item.name} width={82} height={66} className="" />
                  </div>
                  <div>
                    <h3 className="text-[14px] font-[400] text-(--gray-800)">{item.name}</h3>
                    <div className="text-[8px] font-[400] text-gray-500">
                      <h2 className="text-(--gray-400)">
                        Size:&nbsp;<span className="uppercase text-(--gray-800)">{item.size}</span>
                      </h2>
                      <h2 className="text-(--gray-400)">
                        Color:&nbsp;<span className="text-(--gray-800)">{item.color}</span>
                      </h2>
                    </div>
                    <p className="text-[8px] text-(--gray-400)">
                      Sold By:&nbsp;<span className="text-(--gray-800)">{item.storeName}</span>
                    </p>
                    <div className="flex gap-[8px] mt-2">
                      <InStock />
                      <Negotiable bgColor="#F3D1B2" textColor="#C56205" width={55} height={14} />
                    </div>
                  </div>
                </div>
                <div className="flex flex-col">
                  <div>
                    <span className="text-[16px] font-[600] text-(--gray-800)">
                      {formatPrice(item.price)}
                    </span>
                    <p className="text-[8px] text-(--gray-400) font-[400]">
                      Subtotal:&nbsp;
                      <span className="text-(--gray-800)">₦3,500.00</span>
                    </p>
                  </div>

                  {/* Keep Quantity fixed-width */}
                  <div className="">
                    <Quantity />
                  </div>
                </div>

                
              </div>
              <button
                onClick={() => removeItem(item.id)}
                className="text-[12px] text-[#E40B37] font-[400] flex px-2 pb-2 items-center gap-[6px] hover:text-red-700"
              >
                <Trash2 className="w-[16px] h-[16px]" />
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
