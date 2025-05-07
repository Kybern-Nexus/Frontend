'use client';

import React, { createContext, ReactNode } from 'react';
import { BASE_URL } from '@/config/apiConstant';
import axios from 'axios';
import {
  useMutation,
  useQueryClient,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';

export type UserType = 'buyer' | 'seller' | null;

export interface RegisterData {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  role: 'buyer' | 'seller' | '';
  hashed_password: string;
  confirmPassword: string;
}

interface AuthContextType {
  login: (data: { email: string; password: string }) => void;
  logout: () => void;
  registerUser: (userData: RegisterData) => Promise<void>;
  verifyEmail: (otp: string) => Promise<void>;
  resendOtp: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    accept: 'application/json',
  },
  timeout: 10000, 
});


// Set up response interceptors
apiClient.interceptors.response.use(
  (response) => {
    const showToast = response.config.headers['x-show-toast'] === 'true';
    if (showToast && response.data.message) {
      toast.dismiss();
      toast.success(response.data.message);
    }
    return response;
  },
  (error) => {
    const showToast = error.config?.headers?.['x-show-toast'] === 'true';
    if (showToast && error.response?.data?.message) {
      toast.dismiss();
      toast.error(error.response.data.message);
    }
    return Promise.reject(error);
  }
);

// Create a client
const queryClient = new QueryClient();

export function AuthProvider({ children }: AuthProviderProps) {
  const router = useRouter();
  
  const registerMutation = useMutation({
    mutationFn: async (userData: Partial<RegisterData>) => {
      const response = await apiClient.post('/api/v1/auth/register', userData, {
        headers: {
          'x-show-toast': 'true',
        },
      });
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.message || 'Registration successful!');
      router.push('/verifyemail');
    },
    onError: (error : any) => {
      const message = error.response?.data?.message || "Network error.";
      toast.error(message);
      console.error("Full error:", error.toJSON());
    },
  
  });

  const registerUser = async (userData: RegisterData) => {
    await registerMutation.mutateAsync(userData);
  };

  const login = ({ email, password }: { email: string; password: string }) => {
    console.log('Logging in', email, password);
  };

  const logout = () => {
    console.log('Logging out');
  };

  const verifyEmail = async (otp: string) => {
    console.log('Verifying OTP:', otp);
  };

  const resendOtp = async () => {
    console.log('Resending OTP');
  };

  const contextValue: AuthContextType = {
    login,
    logout,
    registerUser,
    verifyEmail,
    resendOtp,
  };

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
}

// Create a wrapper component that provides the QueryClient
export function AuthProviderWithQueryClient({ children }: AuthProviderProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}

export { AuthContext };
