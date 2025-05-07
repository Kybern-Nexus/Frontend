'use client';
import apiClient from "../config/axiosConfig";
import React, { createContext, ReactNode } from 'react';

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
  resetPassword: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}



// Create a client
const queryClient = new QueryClient();

export function AuthProvider({ children }: AuthProviderProps) {
  const router = useRouter();
  
  const registerMutation = useMutation({
    mutationFn: async (userData: Partial<RegisterData>) => {
      const response = await apiClient.post('/api/v1/auth/register', userData);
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

  const resetPassword = async () => {
    console.log('Resending OTP');
  };

  const contextValue: AuthContextType = {
    login,
    logout,
    registerUser,
    verifyEmail,
    resetPassword,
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
