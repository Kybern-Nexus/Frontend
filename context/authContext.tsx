'use client';

import apiClient from '../config/axiosConfig';
import { supabase } from '../lib/supabase';
import React, { createContext, ReactNode, use, useEffect } from 'react';
import { useMutation, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';

export type UserType = 'buyer' | 'merchant' | null;

export interface RegisterData {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  role: UserType;
  hashed_password: string;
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
  loginUser: (credentials: LoginData) => Promise<void>;
  registerUser: (userData: RegisterData) => Promise<void>;
  resetPassword: (data: ResetPasswordData) => Promise<void>;
  forgotPassword: (details: { email: string }) => Promise<void>;
  resendEmail: (resendEmail: { email: string }) => Promise<void>;
  socialLogin: (provider: 'google' | 'facebook') => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

// Supabase OAuth Login Handler
function useSocialLoginRedirect() {
  const router = useRouter();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        console.log('User signed in:', session.user);

        try {
          await apiClient.post('/api/v1/auth/verify_token', {
            access_token: session.access_token,
            state: session.provider_token,
          });
        } catch (error: any) {
          console.error('Token verification failed:', error.response?.data || error.message);
        }

        router.push('/dashboard');
      } else if (event === 'SIGNED_OUT') {
        router.push('/login');
      }
    });

    return () => data.subscription.unsubscribe();
  }, [router]);
}

// Create a client
const queryClient = new QueryClient();

export function AuthProvider({ children }: AuthProviderProps) {
  const router = useRouter();
  useSocialLoginRedirect(); // Initialize the social login redirect handler

  // Social Logins

  const socialLogin = async (provider: 'google' | 'facebook') => {
    const redirectTo = `${process.env.NEXT_PUBLIC_BASE_URL}/api/v1/auth/login/${provider}`;
    await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo,
      },
    });
  };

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
      toast.error(error.response?.data?.detail);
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
      toast.error(error.response?.data?.detail);
    },
  });

  const loginUser = async (credentials: LoginData) => {
    await loginMutation.mutateAsync(credentials);
  };

  // ResetPassword mutation
  const ResetPasswordMutation = useMutation({
    mutationFn: async (data: Partial<ResetPasswordData>) => {
      const response = await apiClient.patch('/api/v1/user/password/reset/new_password', data);
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.message);
      router.push('/login');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail);
    },
  });
  const resetPassword = async (data: Partial<ResetPasswordData>) => {
    await ResetPasswordMutation.mutateAsync(data);
  };

  // resend email mutation
  const ResendEmailMutation = useMutation({
    mutationFn: async (resendEmail: { email: string }) => {
      const response = await apiClient.post('/api/v1/auth/resend_verification_email', resendEmail);
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.message);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail);
    },
  });
  const resendEmail = async (details: { email: string }) => {
    await ResendEmailMutation.mutateAsync(details);
  };

  // forgotPassword mutation
  const forgotPasswordMutation = useMutation({
    mutationFn: async (details: { email: string }) => {
      const response = await apiClient.post(
        `/api/v1/user/password/reset?email=${encodeURIComponent(details.email)}`
      );
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.message);
      router.push('/resetpassword');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail);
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
    socialLogin,
    resendEmail,
  };

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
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
