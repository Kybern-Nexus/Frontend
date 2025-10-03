'use client';
import React, { createContext, ReactNode, useState, useEffect } from 'react';
import { useMutation, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import apiClient from '../config/axiosConfig';
import { getUserRole } from '@/utils/auth';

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

  //  Mutation for creating a store
  const createStoreMutation = useMutation({
    mutationFn: async (data: CreateStoreData) => {
      const locationString = `${data.location.address}, ${data.location.lga}, ${data.location.city}, ${data.location.state}`;

      const payload = {
        ...data,
        location: locationString,
      };

      const response = await apiClient.post('/api/v1/store/create', payload);
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.message || 'Store created successfully!');
      router.push('/store');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Something went wrong');
    },
  });

  // unauthenticated users
  const createStore = async (data?: CreateStoreData) => {
    const role = getUserRole();
    if (!role) {
      toast.error('You must be a merchant to create a store');
      router.push('/sign-up');
      return;
    }

    if (role !== 'merchant') {
      toast.error('Only merchants can create a store');
      router.push('/');
      return;
    }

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
