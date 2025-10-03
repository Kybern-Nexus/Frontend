'use client';
import apiClient from '../config/axiosConfig';
import { supabase } from '../lib/supabase';
import React, { createContext, ReactNode, useEffect, useState, useCallback } from 'react';
import { useMutation, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import { isLoggedIn, getUserRole, getUserEmail, clearAuth, getAuthToken } from '../utils/auth';

export type UserType = 'buyer' | 'merchant' | null;

export interface UserData {
  email: string | null;
  role: UserType;
  isAuthenticated: boolean;
}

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
  resendEmail: () => Promise<void>;
  socialLogin: (provider: 'google' | 'facebook') => Promise<void>;
  logout: () => void;
  userEmail: string;
  setUserEmail: (email: string) => void;
  userData: UserData;
  refreshUserData: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

function useSocialLoginRedirect() {
  const router = useRouter();

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        try {
          await apiClient.post('/api/v1/auth/verify_token', {
            access_token: session.access_token,
          });

          // router.push('/dashboard');
        } catch (error: any) {
          toast.error(error.response?.data?.detail);
        }
      }
      if (event === 'SIGNED_OUT') {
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
  const [userEmail, setUserEmail] = useState<string>('');
  const [userData, setUserData] = useState<UserData>({
    email: null,
    role: null,
    isAuthenticated: false,
  });
  useSocialLoginRedirect();

  // Function to refresh user data from token
  const refreshUserData = useCallback(() => {
    const isAuth = isLoggedIn();
    const role = getUserRole();
    const email = getUserEmail();

    setUserData((prev) => {
      // Only update if data has actually changed to prevent infinite loops
      if (prev.isAuthenticated !== isAuth || prev.role !== role || prev.email !== email) {
        return {
          email,
          role,
          isAuthenticated: isAuth,
        };
      }
      return prev;
    });
  }, []);

  // Initialize user data on mount
  useEffect(() => {
    refreshUserData();
  }, []);

  // Logout function
  const logout = () => {
    clearAuth();
    setUserData({
      email: null,
      role: null,
      isAuthenticated: false,
    });
    toast.success('Logged out successfully');
    router.push('/login');
  };

  // Social Logins
  const socialLogin = async (provider: 'google' | 'facebook') => {
    await supabase.auth.signInWithOAuth({
      provider,
      options: {
        scopes: 'email profile',
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });
  };

  // register mutation
  const registerMutation = useMutation({
    mutationFn: async (userData: Partial<RegisterData>) => {
      const response = await apiClient.post('/api/v1/auth/register', userData);
      return response.data;
    },
    onSuccess: (data, variables) => {
      toast.success(data.message);
      if (variables?.email) {
        setUserEmail(variables.email);
      }
      router.push('/verify-email');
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
      if (data?.session?.access_token) {
        localStorage.setItem('token', data.session.access_token);
      }

      // Store user role if provided
      if (data?.user_data?.user_metadata?.role) {
        localStorage.setItem('userRole', data.user_data.user_metadata.role);
      }

      // Refresh user data after successful login
      refreshUserData();

      toast.success(data.message || 'Login successful');

      // Navigate based on user role
      const role = getUserRole();
      if (role === 'merchant') {
        router.push('/seller');
      } else if (role === 'buyer') {
        router.push('/buyer');
      } else {
        router.push('/dashboard');
      }
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Login failed');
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
    mutationFn: async (email: string) => {
      const response = await apiClient.post('/api/v1/auth/resend_verification_email', { email });
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.message);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail);
    },
  });
  const resendEmail = async () => {
    if (!userEmail) {
      toast.error('Email not found. Please');
      return;
    }
    await ResendEmailMutation.mutateAsync(userEmail);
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
      router.push('/reset-password');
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
    logout,
    resendEmail,
    userEmail,
    setUserEmail,
    userData,
    refreshUserData,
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
