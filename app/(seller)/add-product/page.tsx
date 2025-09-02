'use client';
import { useState } from 'react';
import { Variation } from '@/components/addProduct/variation';
import AddProductHeader from '@/components/addProduct/addProductHeader';
import GeneralInformation from '@/components/addProduct/general-info';
import Inventory from '@/components/addProduct/inventory';
import Pricing from '@/components/addProduct/pricing';
import ProductImage from '@/components/addProduct/productImage';
import SellerNavbar from '@/components/sections/sellerNavbar';

type Tab = 'general' | 'inventory' | 'image' | 'pricing';

export default function AddProduct() {
  const [activeTab, setActiveTab] = useState<Tab>('general');
  const [maxStepReached, setMaxStepReached] = useState(0);
  const tabs: Tab[] = ['general', 'inventory', 'image', 'pricing'];
  const [generalFormData, setGeneralFormData] = useState({
    productName: '',
    description: '',
    category: '',
  });
  const [images, setImages] = useState<{ id: string; file: File }[]>([]);

  const [inventoryFormData, setInventoryFormData] = useState({
    quantity: '',
    sku: '',
    variations: [] as Variation[],
  });

  const [pricingFormData, setPricingFormData] = useState({
    price: '',
    negotiable: false,
  });

  const goNext = () => {
    const currentIndex = tabs.indexOf(activeTab);
    if (currentIndex < tabs.length - 1) {
      const nextIndex = currentIndex + 1;
      setActiveTab(tabs[nextIndex]);
      setMaxStepReached((prev) => Math.max(prev, nextIndex));
    }
  };

  const isTabEnabled = (_: Tab, index: number) => index <= maxStepReached;

  // Handle submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...generalFormData,
      ...inventoryFormData,
      ...pricingFormData,
      images,
    };
    console.log('Final Submitted Data:', payload);

    // clear all forms after submit
    setGeneralFormData({ productName: '', description: '', category: '' });
    setInventoryFormData({ quantity: '', sku: '', variations: [] });
    setPricingFormData({ price: '', negotiable: false });
    setImages([]);
    setActiveTab('general');
    setMaxStepReached(0);
  };

  return (
    <>
      <SellerNavbar />
      <div className="">
        <div className="background">
          <div className="lg:px-[4rem] xl:px-[7rem] py-[7rem] ">
            <div className="md:p-10 p-2 bg-white lg:rounded-[24px]">
              <form onSubmit={handleSubmit}>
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

                  {/* SMALL SCREEN */}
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
                          formData={generalFormData}
                          setFormData={setGeneralFormData}
                        />
                      )}
                      {activeTab === 'inventory' && (
                        <Inventory
                          goNext={goNext}
                          formData={inventoryFormData}
                          setFormData={setInventoryFormData}
                        />
                      )}
                      {activeTab === 'image' && (
                        <ProductImage
                          goNext={goNext}
                          images={images}
                          setImages={setImages}
                        />
                      )}
                      {activeTab === 'pricing' && (
                        <Pricing
                          formData={pricingFormData}
                          setFormData={setPricingFormData}
                        />
                      )}
                    </div>
                  </div>

                  {/*LARGE SCREEN */}
                  <div className="hidden lg:flex mx-6 gap-[24px]">
                    <div className="w-full">
                      <GeneralInformation
                        formData={generalFormData}
                        setFormData={setGeneralFormData}
                      />
                      <Inventory formData={inventoryFormData} setFormData={setInventoryFormData} />
                    </div>
                    <div className="w-full">
                      <ProductImage images={images} setImages={setImages} />
                      <Pricing formData={pricingFormData} setFormData={setPricingFormData} />
                    </div>
                  </div>

                  {/* <div className="hidden lg:flex justify-end mt-6">
                    <button
                      type="submit"
                      className="bg-(--primary-500) text-white px-6 py-2 rounded-[8px] font-medium"
                    >
                      Submit Product
                    </button>
                  </div> */}
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
