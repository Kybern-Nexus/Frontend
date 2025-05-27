'use client';
import apiClient from '../config/axiosConfig';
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
  role: UserType;
  hashed_password: string;
  confirmPassword: string;
}

export interface LoginData {
  email: string;
  hashed_password: string;
}

export interface ResetPasswordData {
  hashed_password: string;
  confirm_password: string;
}


interface AuthContextType {
  loginUser: (credentials: LoginData) => Promise <void>;
  registerUser: (userData: RegisterData) => Promise<void>;
  resetPassword: (data: ResetPasswordData) => Promise<void>;
  forgotPassword: (details: { email: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

// Create a client
const queryClient = new QueryClient();

export function AuthProvider({ children }: AuthProviderProps) {
  const router = useRouter();

  // register mutation
  const registerMutation = useMutation({
    mutationFn: async (userData: Partial<RegisterData>) => {
      const response = await apiClient.post('/api/v1/auth/register', userData);
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.message);
      router.push('/verifyemail');
    },
    onError: (error: any) => {
      const status = error.response?.status;
      const serverMessage =
        error.response.detail || error.response?.data?.message;

      if (status === 400 || status === 422) {
        toast.error(serverMessage || 'Invalid request');
      } else {
        toast.error(error.message || 'An unexpected error occurred');
      }
    },
  });

  const registerUser = async (userData: RegisterData) => {
    await registerMutation.mutateAsync(userData);
  };

  // login mutation
  const loginMutation = useMutation({
    mutationFn: async (credentials: Partial<LoginData>) => {
      const response = await apiClient.post('/api/v1/auth/login', credentials);
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.message);
      router.push('/dashboard');
    },
    onError: (error: any) => {
      if (error.response?.status === 422) {
        toast.error(error.response.message);
      } else {
        toast.error(error.message || 'An unexpected error occurred');
      }
    },
  });

  const loginUser = async (credentials: LoginData) => {
    await loginMutation.mutateAsync(credentials);
  };

  // ResetPassword mutation
  const ResetPasswordMutation = useMutation({
    mutationFn: async (data: Partial<ResetPasswordData>)=>{
      const response = await apiClient.patch('/api/v1/user/password/reset/new_password', data);
      return response.data;
    },
    onSuccess: (data)=>{
      toast.success(data.message);
      router.push("/login");
    },
    onError: (error: any) => {
      if (error.response?.status === 422) {
        toast.error(error.message);
      } else {
        toast.error(error.message || 'An unexpected error occurred');
      }
    },

  });
  const resetPassword = async (data: Partial<ResetPasswordData>) => {
    await ResetPasswordMutation.mutateAsync(data);
  }

  // forgotPassword mutation
  const forgotPasswordMutation = useMutation({
    mutationFn: async (details: { email: string }) => {
      const response = await apiClient.post(
        '/api/v1/auth/reset_password',
        details
      );
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.message);
      router.push('/login');
    },
    onError: (error: any) => {
      if (error.message === 422) {
        toast.error(error.message);
      } else {
        toast.error(error.message || 'An unexpected error occurred');
      }
    },
  });
  const forgotPassword = async (details: { email: string }) => {
    await forgotPasswordMutation.mutateAsync(details);
  };

  const contextValue: AuthContextType = {
    loginUser,
    registerUser,
    resetPassword,
    forgotPassword,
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
