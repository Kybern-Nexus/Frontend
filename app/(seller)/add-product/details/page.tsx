'use client';
import { useEffect, useState } from 'react';
import { useAddProduct } from '@/hooks/useAddProduct';
import { AddProductData } from '@/context/addProductContext';
import { toast } from 'react-toastify';
import AddProductHeader from '@/components/addProduct/addProductHeader';
import SellerNavbar from '@/components/seller/sellerNavbar';
import AddProductBtn from '@/components/button/addProductBtn';
import Btn from '@/components/button/btn';
import Link from 'next/link';
import ProtectedRoute from '@/components/protectedRoute';
import ProductTable from '@/components/table/productTable';

export interface LocalProduct extends AddProductData {
  id: string;
}
export default function Details() {
  const { addProduct } = useAddProduct();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [products, setProducts] = useState<LocalProduct[]>([]);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // Fetch stored local data
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('localProducts');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          setProducts(parsed);
        } catch (error) {
          console.error('Failed to parse stored products:', error);
        }
      }
    }
  }, []);

  if (!isClient) return null;
  const handleUpload = async () => {
    try {
      const stored = localStorage.getItem('localProducts');
      if (!stored) {
        toast.error('No saved products to upload.');
        return;
      }
      const parsed = JSON.parse(stored);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        toast.error('No valid drafts found.');
        return;
      }
      for (const product of parsed) {
        await addProduct(product);
      }
      localStorage.removeItem('localProducts');
      localStorage.removeItem('addProductDraft');
      setProducts([]);
    } catch (error) {
      console.error('Upload failed:', error);
    }
  };

  const handleSelectionChange = (ids: string[]) => {
    setSelectedIds(ids);
  };

  const handleDeleteProduct = (id: string) => {
    const updated = products.filter((p) => p.id !== id);
    setProducts(updated);
    localStorage.setItem('localProducts', JSON.stringify(updated));
    toast.success('Product Deleted Successfully');
  };

  const handleEditProduct = (product: AddProductData) => {
    localStorage.setItem('editProduct', JSON.stringify(product));
    window.location.href = '/add-product';
  };

  return (
    <>
      <ProtectedRoute>
        <SellerNavbar />
        <div className="background">
          <div className="lg:px-[2rem] xl:px-[7rem] py-[7rem] px-4">
            <div className="lg:p-10 px-4 bg-white rounded-[24px] h-full pb-10">
              <div>
                {/* product header */}
                <div className="flex items-center md:flex-row flex-col justify-between w-full">
                  <AddProductHeader showSkip={false} />
                  <div className="flex flex-col md:flex-row items-center justify-end gap-[21px] pt-6 w-full">
                    <Link href="/add-product" className="w-full lg:w-auto">
                      <AddProductBtn className="h-[56px] w-full lg:w-[240px]" type="button" />
                    </Link>

                    <Btn
                      text="Continue to my store"
                      type="button"
                      className="border-[1px] bg-transparent border-(--primary-600) w-full lg:w-[209px] h-[56px] rounded-[8px] jakarta font-[600] text-[16px] leading-[120%] text-(--primary-600)"
                    />
                  </div>
                </div>

                {/* upload button */}
                <div className="flex items-center gap-[24px] mt-8">
                  <button
                    onClick={handleUpload}
                    className={`jakarta font-[600] text-[16px] flex items-center justify-center gap-[6px] leading-[120%] md:w-[193px] h-[46px] w-full  rounded-[8px] border-[1px] cursor-pointer ${
                      selectedIds.length > 0
                        ? 'bg-gradient-to-r from-[#D96C06] from-50% via-[#D96C06] via-60% to-[#BDBF09] to-100% text-white'
                        : 'bg-transparent border-(--primary-600) text-(--primary-600) cursor-not-allowed'
                    }`}
                    disabled={selectedIds.length === 0}
                  >
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 22 22"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M20 14V18C20 18.5304 19.7893 19.0391 19.4142 19.4142C19.0391 19.7893 18.5304 20 18 20H4C3.46957 20 2.96086 19.7893 2.58579 19.4142C2.21071 19.0391 2 18.5304 2 18V14M16 7L11 2M11 2L6 7M11 2V14"
                        stroke={selectedIds.length > 0 ? '#fff' : '#c56205'}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    Upload Product
                  </button>

                  <Btn
                    hideIcon={true}
                    text="Discard"
                    type="button"
                    className="border-[1px] bg-transparent border-[#E40B37] w-[120px] h-[46px] rounded-[8px] jakarta font-[600] text-[16px] leading-[120%] text-[#E40B37]"
                  />
                </div>
                {/* product Table */}
                <ProductTable
                  products={products}
                  onSelectionChange={handleSelectionChange}
                  onDeleteProduct={handleDeleteProduct}
                  onEditProduct={handleEditProduct}
                />
              </div>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    </>
  );
}
