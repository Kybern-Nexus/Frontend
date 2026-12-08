'use client';

import { queryDefaults } from '@/lib/query-polling';
import { createContext, ReactNode, useContext } from 'react';
import { useMutation, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { notify } from '@/lib/feedback';
import apiClient from '../config/axiosConfig';

export interface AddProductData {
  name: string;
  image_url: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  product_status: 'available';
  sku: string;
  negotiable: boolean;
  least_accepted_price: number;
  auto_counter_enabled: boolean;
  counter_strategy: 'conservative';
}

interface AddProductContextType {
  addProduct: (product: AddProductData) => Promise<any>;
}

const AddProductContext = createContext<AddProductContextType | undefined>(undefined);

interface AddProductProviderProps {
  children: ReactNode;
}

const queryClient = new QueryClient({ defaultOptions: queryDefaults });

export function AddProductProvider({ children }: AddProductProviderProps) {
  const router = useRouter();

  // add product mutation
  const addProductMutation = useMutation({
    mutationFn: async (product: AddProductData) => {
      const response = await apiClient.post('/api/v1/product/upload', product);
      return response.data;
    },
    onSuccess: (data) => {
      notify.success(data.message);
      // router.push('/add-product/details');
    },
    onError: (error: any) => {
      notify.error(error.response?.data?.detail);
    },
  });

  const addProduct = async (product: AddProductData) => {
    return await addProductMutation.mutateAsync(product);
  };

  return <AddProductContext.Provider value={{ addProduct }}>{children}</AddProductContext.Provider>;
}

export function AddProductProviderWithQueryClient({ children }: AddProductProviderProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <AddProductProvider>{children}</AddProductProvider>
    </QueryClientProvider>
  );
}
export { AddProductContext };
