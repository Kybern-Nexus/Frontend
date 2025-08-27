'use client';
import { useState } from 'react';
import AddProductHeader from '@/components/addProduct/addProductHeader';
import GeneralInformation from '@/components/addProduct/general-info';
import Inventory from '@/components/addProduct/inventory';
import Pricing from '@/components/addProduct/pricing';
import ProductImage from '@/components/addProduct/productImage';
import SellerNavbar from '@/components/sections/sellerNavbar';

type Tab = 'general' | 'inventory' | 'image' | 'pricing';
export default function AddProduct() {
  const [activeTab, setActiveTab] = useState<Tab>('general');

  const tabs: Tab[] = ['general', 'inventory', 'image', 'pricing'];

  const goNext = () => {
    const currentIndex = tabs.indexOf(activeTab);
    if (currentIndex < tabs.length - 1) {
      setActiveTab(tabs[currentIndex + 1]);
    }
  };

  return (
    <>
      <SellerNavbar />
      <div className="">
        <div className="background">
          <div className="lg:px-[4rem] xl:px-[7rem] py-[7rem] ">
            <div className="md:p-10 p-2 bg-white lg:rounded-[24px]">
              <form action="">
                <AddProductHeader showSkip={true} />
                <div className="lg:border-[1px] border-0 lg:border mt-6 border-(--gray-50) rounded-[16px]">
                  <div className="md:p-6 p-2">
                    <h2 className="md:text-[20px] text-[16px] jakarta font-[600] leading-[120%] text-(--gray-800)">
                      Create Product
                    </h2>
                    <h6 className="md:text-[14px] text-[12px] pt-[5px] inter font-[300] leading-[20px] text-(--gray-400)">
                      Easily showcase your products and reach more customers.
                    </h6>
                  </div>

                  {/* ---------- SMALL SCREEN (TABS) ---------- */}
                  <div className="block lg:hidden pt-4">
                    <div className="flex justify-between items-center ">
                      <button
                        onClick={() => setActiveTab('general')}
                        type="button"
                        className={`text-[12px] font-[500] inter whitespace-nowrap pb-[5px] ${activeTab === 'general' ? 'border-b-[1px] border-(--primary-500) text-(--gray-800)' : 'text-(--gray-600)'}`}
                      >
                        General Information
                      </button>
                      <button
                        onClick={() => setActiveTab('inventory')}
                        type="button"
                        className={`text-[12px] font-[500] inter whitespace-nowrap pb-[5px] ${activeTab === 'inventory' ? 'border-b-[1px] border-(--primary-500) text-(--gray-800)' : 'text-(--gray-600)'}`}
                      >
                        Inventory
                      </button>
                      <button
                        onClick={() => setActiveTab('image')}
                        type="button"
                        className={`text-[12px] font-[500] inter whitespace-nowrap pb-[5px] ${activeTab === 'image' ? 'border-b-[1px] border-(--primary-500) text-(--gray-800)' : 'text-(--gray-600)'}`}
                      >
                        Product Image
                      </button>
                      <button
                        onClick={() => setActiveTab('pricing')}
                        type="button"
                        className={`text-[12px] font-[500] inter pb-[5px] ${
                          activeTab === 'pricing'
                            ? 'border-b-[1px] border-(--primary-500) text-(--gray-800)'
                            : 'text-(--gray-600)'
                        }`}
                      >
                        Pricing
                      </button>
                    </div>

                    <div>
                      {activeTab === 'general' && <GeneralInformation goNext={goNext} />}
                      {activeTab === 'inventory' && <Inventory goNext={goNext} />}
                      {activeTab === 'image' && <ProductImage goNext={goNext} />}
                      {activeTab === 'pricing' && <Pricing />}
                    </div>
                  </div>

                  {/* ---------- LARGE SCREEN  ---------- */}
                  <div className="hidden lg:flex mx-6 gap-[24px]">
                    <div className="w-full">
                      <GeneralInformation />
                      <Inventory />
                    </div>
                    <div className="w-full">
                      <ProductImage />
                      <Pricing />
                    </div>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
