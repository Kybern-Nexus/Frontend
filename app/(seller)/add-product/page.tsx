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

  // Track form validity
  const [formStatus, setFormStatus] = useState<Record<Tab, boolean>>({
    general: false,
    inventory: false,
    image: false,
    pricing: false,
  });

  const tabs: Tab[] = ['general', 'inventory', 'image', 'pricing'];

  const goNext = () => {
    const currentIndex = tabs.indexOf(activeTab);
    if (currentIndex < tabs.length - 1) {
      setActiveTab(tabs[currentIndex + 1]);
    }
  };

  // Check if a tab is unlocked
  const isTabEnabled = (tab: Tab, index: number) => {
    if (index === 0) return true; 
    const prevTab = tabs[index - 1];
    return formStatus[prevTab]; 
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

                  {/* ---------- SMALL SCREEN (TABS + FORMS) ---------- */}
                  <div className="block lg:hidden pt-4">
                    {/* Tabs */}
                    <div className="flex justify-between items-center">
                      {tabs.map((tab, index) => (
                        <button
                          key={tab}
                          type="button"
                          disabled={!isTabEnabled(tab, index)}
                          onClick={() => setActiveTab(tab)}
                          className={`text-[12px] font-[500] inter whitespace-nowrap pb-[5px] 
                            ${
                              activeTab === tab
                                ? 'border-b-[1px] border-(--primary-500) text-(--gray-800)'
                                : 'text-(--gray-600)'
                            }
                            ${!isTabEnabled(tab, index) ? 'cursor-not-allowed' : ''}`}
                        >
                          {tab === 'general'
                            ? 'General Information'
                            : tab === 'inventory'
                              ? 'Inventory'
                              : tab === 'image'
                                ? 'Product Image'
                                : 'Pricing'}
                        </button>
                      ))}
                    </div>

                    {/* Forms */}
                    <div>
                      {activeTab === 'general' && (
                        <GeneralInformation
                          goNext={goNext}
                          onValidityChange={(isValid) =>
                            setFormStatus((prev) => ({ ...prev, general: isValid }))
                          }
                        />
                      )}
                      {activeTab === 'inventory' && (
                        <Inventory
                          goNext={goNext}
                          onValidityChange={(isValid) =>
                            setFormStatus((prev) => ({ ...prev, inventory: isValid }))
                          }
                        />
                      )}
                      {activeTab === 'image' && (
                        <ProductImage
                          goNext={goNext}
                          onValidityChange={(isValid) =>
                            setFormStatus((prev) => ({ ...prev, image: isValid }))
                          }
                        />
                      )}
                      {activeTab === 'pricing' && (
                        <Pricing
                          onValidityChange={(isValid) =>
                            setFormStatus((prev) => ({ ...prev, pricing: isValid }))
                          }
                        />
                      )}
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
