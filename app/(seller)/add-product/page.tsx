'use client';
import { useEffect, useState } from 'react';
import { Variation } from '@/components/addProduct/variation';
import { LocalProduct } from '@/app/(seller)/add-product/details/page';
import AddProductHeader from '@/components/addProduct/addProductHeader';
import GeneralInformation from '@/components/addProduct/general-info';
import Inventory from '@/components/addProduct/inventory';
import Pricing from '@/components/addProduct/pricing';
import ProductImage from '@/components/addProduct/productImage';
import SellerNavbar from '@/components/seller/sellerNavbar';
import ProtectedRoute from '@/components/protectedRoute';

type Tab = 'general' | 'inventory' | 'image' | 'pricing';

export default function AddProduct() {
  const [activeTab, setActiveTab] = useState<Tab>('general');
  const [maxStepReached, setMaxStepReached] = useState(0);
  const tabs: Tab[] = ['general', 'inventory', 'image', 'pricing'];
  const [formComplete, setFormComplete] = useState(false);
  const [isDiscarding, setIsDiscarding] = useState(false);
  const [formResetKey, setFormResetKey] = useState(0);

  const [generalFormData, setGeneralFormData] = useState({
    name: '',
    description: '',
    category: '',
  });

  const [inventoryFormData, setInventoryFormData] = useState({
    stock: 0,
    sku: '',
    variations: [] as Variation[],
  });

  const [pricingFormData, setPricingFormData] = useState({
    price: 0,
    negotiable: false,
    least_accepted_price: 0,
  });

  const [images, setImages] = useState<{ id: string; fileName: string }[]>([]);

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('addProductDraft');
    if (saved) {
      const parsed = JSON.parse(saved);
      setGeneralFormData(parsed.generalFormData || {});
      setInventoryFormData(parsed.inventoryFormData || {});
      setPricingFormData(parsed.pricingFormData || {});
      setImages(parsed.images || []);
    }
  }, []);
useEffect(() => {
  const editingProduct = localStorage.getItem('editProduct');
  if (editingProduct) {
    const parsed = JSON.parse(editingProduct);
    setGeneralFormData({
      name: parsed.name || '',
      description: parsed.description || '',
      category: parsed.category || '',
    });
    setInventoryFormData({
      stock: parsed.stock || 0,
      sku: parsed.sku || '',
      variations: [],
    });
    setPricingFormData({
      price: parsed.price || 0,
      negotiable: parsed.negotiable || false,
      least_accepted_price: parsed.least_accepted_price || 0,
    });


    if (parsed.image_url && parsed.image_url.trim() !== '') {
      setImages([{ id: parsed.image_url, fileName: parsed.name }]);
    } else {
      setImages([]); 
    }
  }
}, []);

 

  // Save form draft automatically
  useEffect(() => {
    const editingProduct = localStorage.getItem('editProduct');
    if (editingProduct) return;

    const dataToSave = {
      generalFormData,
      inventoryFormData,
      pricingFormData,
      images,
    };
    localStorage.setItem('addProductDraft', JSON.stringify(dataToSave));
  }, [generalFormData, inventoryFormData, pricingFormData, images]);

  // Step control
  const goNext = () => {
    const currentIndex = tabs.indexOf(activeTab);
    if (currentIndex < tabs.length - 1) {
      const nextIndex = currentIndex + 1;
      setActiveTab(tabs[nextIndex]);
      setMaxStepReached((prev) => Math.max(prev, nextIndex));
    }
  };
  const isTabEnabled = (_: Tab, index: number) => index <= maxStepReached;

  // Form validation state
  useEffect(() => {
    const complete =
      generalFormData.name.trim() !== '' &&
      generalFormData.description.trim() !== '' &&
      generalFormData.category.trim() !== '' &&
      inventoryFormData.stock > 0;
    setFormComplete(complete);
  }, [generalFormData, inventoryFormData]);

  // Handle submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const existingProducts = JSON.parse(localStorage.getItem('localProducts') || '[]');
    const editingProduct = localStorage.getItem('editProduct');
    let payload: LocalProduct;

    if (editingProduct) {
      const parsed = JSON.parse(editingProduct);

      payload = {
        ...parsed,
        name: generalFormData.name,
        description: generalFormData.description,
        category: generalFormData.category,
        price: Number(pricingFormData.price),
        negotiable: pricingFormData.negotiable,
        stock: Number(inventoryFormData.stock),
        sku: inventoryFormData.sku,
        product_status: 'available',
        least_accepted_price: Number(pricingFormData.least_accepted_price),
        auto_counter_enabled: true,
        counter_strategy: 'conservative',
        image_url: images.length > 0 ? images[0].id : parsed.image_url,
      };
      // find product by id
      const updatedList = existingProducts.map((p: LocalProduct) =>
        String(p.id) === String(parsed.id) ? payload : p
      );
      // product not found
      const found = existingProducts.some((p: LocalProduct) => String(p.id) === String(parsed.id));
      if (!found) {
        updatedList.push(payload);
      }
      localStorage.setItem('localProducts', JSON.stringify(updatedList));
      localStorage.removeItem('editProduct');
    } else {
      const draft = JSON.parse(localStorage.getItem('addProductDraft') || '{}');
      const generatedId = draft.id || `${generalFormData.name || 'product'}-${Date.now()}`;

      payload = {
        id: generatedId,
        name: generalFormData.name,
        description: generalFormData.description,
        category: generalFormData.category,
        price: Number(pricingFormData.price),
        negotiable: pricingFormData.negotiable,
        stock: Number(inventoryFormData.stock),
        sku: inventoryFormData.sku,
        product_status: 'available',
        least_accepted_price: Number(pricingFormData.least_accepted_price),
        auto_counter_enabled: true,
        counter_strategy: 'conservative',
        image_url: images.length > 0 ? images[0].id : '',
      };

      existingProducts.push(payload);
      localStorage.setItem('localProducts', JSON.stringify(existingProducts));
      existingProducts.push(payload);
      localStorage.setItem('localProducts', JSON.stringify(existingProducts));
    }
    handleDiscard();
  };

  useEffect(() => {
    if (isDiscarding) return;
    const dataToSave = {
      generalFormData,
      inventoryFormData,
      pricingFormData,
      images,
    };
    localStorage.setItem('addProductDraft', JSON.stringify(dataToSave));
  }, [generalFormData, inventoryFormData, pricingFormData, images, isDiscarding]);

  // Handle Discard
  const handleDiscard = () => {
    setIsDiscarding(true);
    setGeneralFormData({ name: '', description: '', category: '' });
    setInventoryFormData({ stock: 0, sku: '', variations: [] });
    setPricingFormData({ price: 0, negotiable: false, least_accepted_price: 0 });
    setImages([]);
    setActiveTab('general');
    setMaxStepReached(0);
    setFormResetKey((prev) => prev + 1);
    setTimeout(() => setIsDiscarding(false), 500);
  };

  return (
    <>
      <ProtectedRoute>
        <SellerNavbar />
        <div className="">
          <div className="background">
            <div className="lg:px-[4rem] xl:px-[7rem] py-[7rem] ">
              <div className="lg:p-10 md:p-4 p-2 bg-white lg:rounded-[24px]">
                <form key={formResetKey} onSubmit={handleSubmit}>
                  <AddProductHeader
                    showSkip={true}
                    isFormComplete={formComplete}
                    onDiscard={handleDiscard}
                  />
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
                      <div className="flex justify-between items-center md:px-6 px-4">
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
                          <ProductImage goNext={goNext} images={images} setImages={setImages} />
                        )}
                        {activeTab === 'pricing' && (
                          <Pricing formData={pricingFormData} setFormData={setPricingFormData} />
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
                        <Inventory
                          formData={inventoryFormData}
                          setFormData={setInventoryFormData}
                        />
                      </div>
                      <div className="w-full">
                        <ProductImage images={images} setImages={setImages} />
                        <Pricing formData={pricingFormData} setFormData={setPricingFormData} />
                      </div>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    </>
  );
}
