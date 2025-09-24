'use client';
import React, { createContext, ReactNode, useState } from 'react';
import { useMutation, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import apiClient from '../config/axiosConfig';
import { isLoggedIn, isMerchant, getAuthToken } from '../utils/auth';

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

  // creating a store with authentication checks
  const createStoreMutation = useMutation({
    mutationFn: async (data: CreateStoreData) => {
      // Check if user is logged in and is a merchant
      if (!isLoggedIn()) {
        throw new Error('You must be logged in to create a store');
      }

      if (!isMerchant()) {
        throw new Error('Only merchants can create stores');
      }

      const token = getAuthToken();
      const locationString = `${data.location.address}, ${data.location.lga}, ${data.location.city}, ${data.location.state}`;
      const payload = {
        ...data,
        location: locationString,
      };

      const response = await apiClient.post('/api/v1/store/create', payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.message || 'Store created successfully!');
      router.push('/store');
    },
    onError: (error: any) => {
      const errorMessage =
        error.response?.data?.detail || error.message || 'Failed to create store';
      toast.error(errorMessage);

      // If unauthorized, redirect to login
      if (error.response?.status === 401) {
        router.push('/login');
      }
      // If forbidden (wrong role), redirect to appropriate page
      else if (error.response?.status === 403) {
        toast.error('You do not have permission to create a store');
        router.push('/unauthorized');
      }
    },
  });
  const createStore = async (data?: CreateStoreData) => {
    // Pre-flight checks before attempting to create store
    if (!isLoggedIn()) {
      toast.error('Please log in to create a store');
      router.push('/login');
      return;
    }

    if (!isMerchant()) {
      toast.error('Only merchants can create stores');
      router.push('/unauthorized');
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
