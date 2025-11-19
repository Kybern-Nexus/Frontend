'use client';
import { useEffect, useState, useCallback } from 'react';
import { useAddProduct } from '@/hooks/useAddProduct';
import { AddProductData } from '@/context/addProductContext';
import { toast } from 'react-toastify';
import AddProductHeader from '@/components/addProduct/addProductHeader';
import SellerNavbar from '@/components/navbar/sellerNavbar';
import AddProductBtn from '@/components/button/addProductBtn';
import Btn from '@/components/button/btn';
import Link from 'next/link';
import ProtectedRoute from '@/components/protectedRoute';
import ProductTable from '@/components/table/productTable';
import DeleteModal from '@/components/modal/deleteModal';

export interface LocalProduct extends AddProductData {
  id: string;
}

export default function Details() {
  const { addProduct } = useAddProduct();
  const [selectedProducts, setSelectedProducts] = useState<LocalProduct[]>([]);
  const [products, setProducts] = useState<LocalProduct[]>([]);
  const [isClient, setIsClient] = useState(false);
  const [isAllSelected, setIsAllSelected] = useState(false);
  const [resetSelection, setResetSelection] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [bulkDelete, setBulkDelete] = useState(false);
  const [productToDelete, setProductToDelete] = useState<LocalProduct | null>(null);

  useEffect(() => {
    setIsClient(true);
  }, []);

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

  const handleUpload = async () => {
    if (selectedProducts.length === 0) {
      toast.error('No products selected to upload.');
      return;
    }

    try {
      for (const product of selectedProducts) {
        const { id, ...productWithoutId } = product;
        await addProduct(productWithoutId);
      }
      const remaining = products.filter((p) => !selectedProducts.some((sp) => sp.id === p.id));
      localStorage.setItem('localProducts', JSON.stringify(remaining));
      setProducts(remaining);
      setSelectedProducts([]);
      setResetSelection((prev) => !prev);
      setIsAllSelected(false);
    } catch (error) {
      console.error('Bulk Upload Failed:', error);
      toast.error('Failed to Upload Products.');
    }
  };

  const handleSelectionChange = useCallback((selected: LocalProduct[]) => {
    setSelectedProducts(selected);
  }, []);

  const handleSelectAllChange = useCallback((isSelected: boolean) => {
    setIsAllSelected(isSelected);
  }, []);

  // single delete
  const handleDeleteProduct = useCallback(
    (id: string) => {
      setProductToDelete(products.find((p) => p.id === id) || null);
      setBulkDelete(false);
      setDeleteModalOpen(true);
    },
    [products]
  );
  // Bulk delete
  const handleDiscardClick = () => {
    if (selectedProducts.length === 0) return alert('No products selected.');
    setBulkDelete(true);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = useCallback(() => {
    if (bulkDelete) {
      const remaining = products.filter((p) => !selectedProducts.some((sp) => sp.id === p.id));
      setProducts(remaining);
      localStorage.setItem('localProducts', JSON.stringify(remaining));
      setSelectedProducts([]);
      setResetSelection((prev) => !prev);
      setIsAllSelected(false);
      toast.success('Products Deleted Successfully');
    } else if (productToDelete) {
      const remaining = products.filter((p) => p.id !== productToDelete.id);
      setProducts(remaining);
      localStorage.setItem('localProducts', JSON.stringify(remaining));
      toast.success('Product Deleted Successfully');
    }
    setDeleteModalOpen(false);
    setProductToDelete(null);
    setBulkDelete(false);
  }, [bulkDelete, products, selectedProducts, productToDelete]);

  const handleEditProduct = (product: AddProductData) => {
    localStorage.setItem('editProduct', JSON.stringify(product));
    window.location.href = '/add-product';
  };

  const isAnySelected = selectedProducts.length > 0;

  if (!isClient) return null;

  return (
    <>
      <ProtectedRoute>
        <SellerNavbar />
        <div className="background">
          <div className="lg:px-[2rem] xl:px-[7rem] py-[7rem] px-4">
            <div className="lg:p-10 px-4 bg-white rounded-[24px] h-full pb-10">
              <div>
                {/* Header */}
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

                {/* Upload Buttons */}
                <div className="flex items-center gap-[24px] mt-8 transition-all duration-300">
                  <button
                    onClick={handleUpload}
                    className={`jakarta font-[600] text-[16px] flex items-center justify-center gap-[6px] leading-[120%] md:w-[193px] h-[46px] w-full rounded-[8px] border-[1px] ${
                      isAnySelected
                        ? 'bg-gradient-to-r from-[#D96C06] via-[#D96C06] to-[#BDBF09] text-white border-none'
                        : 'bg-transparent border-(--primary-600) text-(--primary-600) cursor-not-allowed'
                    }`}
                    disabled={!isAnySelected}
                  >
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 22 22"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      {' '}
                      <path
                        d="M20 14V18C20 18.5304 19.7893 19.0391 19.4142 19.4142C19.0391 19.7893 18.5304 20 18 20H4C3.46957 20 2.96086 19.7893 2.58579 19.4142C2.21071 19.0391 2 18.5304 2 18V14M16 7L11 2M11 2L6 7M11 2V14"
                        stroke={isAnySelected ? '#fff' : '#c56205'}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    Upload Product
                  </button>

                  {/* Discard Button */}
                  <Btn
                    hideIcon={true}
                    onClick={handleDiscardClick}
                    disabled={!isAllSelected}
                    text="Discard"
                    type="button"
                    className={` w-[120px] h-[46px] rounded-[8px] jakarta font-[600] text-[16px] leading-[120%]  ${
                      isAllSelected
                        ? 'bg-[#E40B37] text-white'
                        : 'border-[1px] bg-transparent border-[#E40B37] text-[#E40B37]'
                    }`}
                  />
                </div>

                {/* Product Table */}
                <ProductTable
                  products={products}
                  onSelectionChange={handleSelectionChange}
                  onSelectAllChange={handleSelectAllChange}
                  onDeleteProduct={handleDeleteProduct}
                  onEditProduct={handleEditProduct}
                  resetSelection={resetSelection}
                />

                {/* Delete Modal */}
                <DeleteModal
                  open={deleteModalOpen}
                  onClose={() => setDeleteModalOpen(false)}
                  onConfirm={handleConfirmDelete}
                  product={bulkDelete ? null : productToDelete}
                />
              </div>
            </div>
          </div>
        </div>
      </ProtectedRoute>
    </>
  );
}
