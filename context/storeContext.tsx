'use client';
import React, { createContext, ReactNode, useState } from 'react';
import { useMutation, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import apiClient from '../config/axiosConfig';

export interface CreateStoreData {
  store_name: string;
  description: string;
  logo_url: string;
  location: {
    address: string;
    state: string;
    lga: string;
    city: string;
  };
  store_status: 'active';
}
interface StoreContextType {
  formData: CreateStoreData;
  setFormData: React.Dispatch<React.SetStateAction<CreateStoreData>>;
  createStore: (data?: CreateStoreData) => Promise<any>;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

interface StoreProviderProps {
  children: ReactNode;
}

const queryClient = new QueryClient();

export function StoreProvider({ children }: StoreProviderProps) {
  const router = useRouter();
  const [formData, setFormData] = useState<CreateStoreData>({
    store_name: '',
    description: '',
    logo_url: '',
    location: {
      address: '',
      state: '',
      lga: '',
      city: '',
    },
    store_status: 'active',
  });

  // creating a store
  const createStoreMutation = useMutation({
    mutationFn: async (data: CreateStoreData) => {
      const response = await apiClient.post('/api/v1/store/create', data);
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.message);
      router.push('/store');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail);
    },
  });
  const createStore = async (data?: CreateStoreData) => {
    return await createStoreMutation.mutateAsync(data ?? formData);
  };

  return (
    <StoreContext.Provider value={{ formData, setFormData, createStore }}>
      {children}
    </StoreContext.Provider>
  );
}

export function StoreProviderWithQueryClient({ children }: StoreProviderProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <StoreProvider>{children}</StoreProvider>
    </QueryClientProvider>
  );
}

export { StoreContext };
