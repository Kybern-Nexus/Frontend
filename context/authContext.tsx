// 'use client';
// import apiClient from '../config/axiosConfig';
// import { supabase } from '../lib/supabase';
// import React, { createContext, ReactNode, useEffect, useState } from 'react';
// import { useMutation, QueryClient, QueryClientProvider } from '@tanstack/react-query';
// import { useRouter } from 'next/navigation';
// import { toast } from 'react-toastify';
// import { setAuthToken } from '@/utils/auth';

// export type UserType = 'buyer' | 'MERCHANT' | null;

// export interface RegisterData {
//   first_name: string;
//   last_name: string;
//   email: string;
//   phone: string;
//   role: UserType;
//   password: string;
// }

// export interface LoginData {
//   email: string;
//   password: string;
// }

// export interface ResetPasswordData {
//   password: string;
//   confirm_password: string;
// }

// interface AuthContextType {
//   loginUser: (credentials: LoginData) => Promise<void>;
//   registerUser: (userData: RegisterData) => Promise<void>;
//   resetPassword: (data: ResetPasswordData) => Promise<void>;
//   forgotPassword: (details: { email: string }) => Promise<void>;
//   resendEmail: () => Promise<void>;
//   socialLogin: (provider: 'google' | 'facebook') => Promise<void>;
//   userEmail: string;
//   setUserEmail: (email: string) => void;
// }

// const AuthContext = createContext<AuthContextType | undefined>(undefined);

// interface AuthProviderProps {
//   children: ReactNode;
// }

// function useSocialLoginRedirect() {
//   const router = useRouter();

//   useEffect(() => {
//     const { data } = supabase.auth.onAuthStateChange(async (event, session) => {
//       if (event === 'SIGNED_IN' && session?.user) {
//         try {
//           await apiClient.post('/api/v1/auth/verify_token', {
//             access_token: session.access_token,
//           });

//           router.push('/dashboard');
//         } catch (error: any) {
//           toast.error(error.response?.data?.detail);
//         }
//       }
//       if (event === 'SIGNED_OUT') {
//         router.push('/login');
//       }
//     });

//     return () => data.subscription.unsubscribe();
//   }, [router]);
// }

// // Create a client
// const queryClient = new QueryClient();

// export function AuthProvider({ children }: AuthProviderProps) {
//   const router = useRouter();
//   const [userEmail, setUserEmail] = useState<string>('');
//   useSocialLoginRedirect();

//   // Social Logins
//   const socialLogin = async (provider: 'google' | 'facebook') => {
//     await supabase.auth.signInWithOAuth({
//       provider,
//       options: {
//         scopes: 'email profile',
//         queryParams: {
//           access_type: 'offline',
//           prompt: 'consent',
//         },
//       },
//     });
//   };

//   // register mutation
//   const registerMutation = useMutation({
//     mutationFn: async (userData: Partial<RegisterData>) => {
//       const response = await apiClient.post('/api/v1/auth/register', userData);
//       return response.data;
//     },
//     onSuccess: (data, variables) => {
//       toast.success(data.message);
//       // Store email
//       if (variables?.email) {
//         setUserEmail(variables.email);
//       }
//       router.push('/verify-email');
//     },
//     onError: (error: any) => {
//       toast.error(error.response?.data?.detail);
//     },
//   });

//   const registerUser = async (userData: RegisterData) => {
//     await registerMutation.mutateAsync(userData);
//   };

//   // login mutation
//   const loginMutation = useMutation({
//     mutationFn: async (credentials: Partial<LoginData>) => {
//       const response = await apiClient.post('/api/v1/auth/login', credentials);
//       return response.data;
//     },
//     onSuccess: (data) => {
//       const role = data?.user_data?.user_metadata?.role;
//       setAuthToken(data.session.access_token, role);
//       toast.success(data.message);

//       // Redirect based on role
//       if (role === 'MERCHANT') {
//         router.push('/seller');
//       } else if (role === 'buyer') {
//         router.push('/buyer');
//       } else {
//         router.push('/');
//       }
//     },
//     onError: (error: any) => {
//       toast.error(error.response?.data?.detail || 'Login failed');
//     },
//   });

//   const loginUser = async (credentials: LoginData) => {
//     await loginMutation.mutateAsync(credentials);
//   };

//   // ResetPassword mutation
//   const ResetPasswordMutation = useMutation({
//     mutationFn: async (data: Partial<ResetPasswordData>) => {
//       const response = await apiClient.patch('/api/v1/user/password/reset/new_password', data);
//       return response.data;
//     },
//     onSuccess: (data) => {
//       toast.success(data.message);
//       router.push('/login');
//     },
//     onError: (error: any) => {
//       toast.error(error.response?.data?.detail);
//     },
//   });
//   const resetPassword = async (data: Partial<ResetPasswordData>) => {
//     await ResetPasswordMutation.mutateAsync(data);
//   };

//   // resend email mutation
//   const ResendEmailMutation = useMutation({
//     mutationFn: async (email: string) => {
//       const response = await apiClient.post('/api/v1/auth/resend_verification_email', { email });
//       return response.data;
//     },
//     onSuccess: (data) => {
//       toast.success(data.message);
//     },
//     onError: (error: any) => {
//       toast.error(error.response?.data?.detail);
//     },
//   });
//   const resendEmail = async () => {
//     if (!userEmail) {
//       toast.error('Email not found. Please');
//       return;
//     }
//     await ResendEmailMutation.mutateAsync(userEmail);
//   };

//   // forgotPassword mutation
//   const forgotPasswordMutation = useMutation({
//     mutationFn: async (details: { email: string }) => {
//       const response = await apiClient.post(
//         `/api/v1/user/password/reset?email=${encodeURIComponent(details.email)}`
//       );
//       return response.data;
//     },
//     onSuccess: (data) => {
//       toast.success(data.message);
//       router.push('/reset-password');
//     },
//     onError: (error: any) => {
//       toast.error(error.response?.data?.detail);
//     },
//   });

//   const forgotPassword = async (details: { email: string }) => {
//     await forgotPasswordMutation.mutateAsync(details);
//   };

//   const contextValue: AuthContextType = {
//     loginUser,
//     registerUser,
//     resetPassword,
//     forgotPassword,
//     socialLogin,
//     resendEmail,
//     userEmail,
//     setUserEmail,
//   };

//   return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
// }

// // Create a wrapper component that provides the QueryClient
// export function AuthProviderWithQueryClient({ children }: AuthProviderProps) {
//   return (
//     <QueryClientProvider client={queryClient}>
//       <AuthProvider>{children}</AuthProvider>
//     </QueryClientProvider>
//   );
// }

// export { AuthContext };

'use client';

import React, { createContext, ReactNode, useState, useEffect } from 'react';
import { useMutation, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import apiClient from '../config/axiosConfig';
import { setAuthToken, clearAuthTokens, getAccessToken } from '@/utils/auth';
import { getUserProfile } from '@/utils/api';

export type UserType = 'BUYER' | 'MERCHANT' | 'UNSET';

export interface User {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  role?: 'BUYER' | 'MERCHANT' | 'UNSET';
}

export interface RegisterData {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  password: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface ResetPasswordData {
  hashed_password: string;
  confirm_password: string;
}

interface AuthContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  loginUser: (credentials: LoginData) => Promise<void>;
  registerUser: (userData: RegisterData) => Promise<void>;
  resetPassword: (data: ResetPasswordData, token: string) => Promise<void>;
  forgotPassword: (details: { email: string }) => Promise<void>;
  resendEmail: () => Promise<void>;
  googleLogin: (provider: 'google' | 'facebook') => Promise<void>;
  logoutUser: () => Promise<void>;
  userEmail: string;
  setUserEmail: (email: string) => void;
  isLoading: boolean;
  selectUserType: (user_id: string, role: UserType) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

const queryClient = new QueryClient();

export function AuthProvider({ children }: AuthProviderProps) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [userEmail, setUserEmail] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  // Google OAuth login
  const googleLogin = async (provider: 'google' | 'facebook') => {
    const backendUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:8000';
    window.location.href = `${backendUrl}/api/v1/auth/google/login`;
  };

  // Logout
  const logoutMutation = useMutation({
    mutationFn: async () => {
      const response = await apiClient.post('/api/v1/auth/sign_out');
      return response.data;
    },
    onSuccess: () => {
      clearAuthTokens();
      delete apiClient.defaults.headers.common['Authorization'];
      setUser(null);
      toast.success('Logged out successfully');
      router.push('/login');
    },
    onError: (error: any) => {
      clearAuthTokens();
      delete apiClient.defaults.headers.common['Authorization'];
      setUser(null);
      toast.error(error.response?.data?.detail || 'Logout failed');
      router.push('/login');
    },
  });

  const logoutUser = async () => await logoutMutation.mutateAsync();

  // Register
  const registerMutation = useMutation({
    mutationFn: async (data: Partial<RegisterData>) => {
      const res = await apiClient.post('/api/v1/auth/register', data);
      return res.data;
    },
    onSuccess: (data, variables) => {
      toast.success(data.message || 'Registration successful! Verify your email.');
      if (variables?.email) setUserEmail(variables.email);
      router.push('/verify-email');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || error.message || 'Registration failed');
    },
  });

  const registerUser = async (userData: RegisterData) => {
    setIsLoading(true);
    try {
      await registerMutation.mutateAsync(userData);
    } finally {
      setIsLoading(false);
    }
  };

  // Login
  const loginMutation = useMutation({
    mutationFn: async (credentials: Partial<LoginData>) => {
      const res = await apiClient.post('/api/v1/auth/login', credentials);
      return res.data;
    },
    onSuccess: async (data) => {
      const { access_token, refresh_token, user_data } = data;
      if (!access_token || !refresh_token) throw new Error('No tokens received');

      setAuthToken(access_token, refresh_token);
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
      setUser(user_data);

      toast.success(data.message || 'Login successful!');

      if (user_data.role === 'MERCHANT') router.push('/dashboard');
      else if (user_data.role === 'BUYER') router.push('/');
      else router.push('/user-type');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || error.message || 'Login failed');
    },
  });

  const loginUser = async (credentials: LoginData) => {
    setIsLoading(true);
    try {
      await loginMutation.mutateAsync(credentials);
    } finally {
      setIsLoading(false);
    }
  };

  // Reset password
  const resetPasswordMutation = useMutation({
    mutationFn: async (params: { data: ResetPasswordData; token: string }) => {
      const res = await apiClient.post('/api/v1/auth/reset_password', {
        hashed_password: params.data.hashed_password,
        confirm_password: params.data.confirm_password,
        token: params.token,
      });
      return res.data;
    },
    onSuccess: (data) => {
      toast.success(data.message || 'Password reset successfully!');
      router.push('/login');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Password reset failed');
    },
  });

  const resetPassword = async (data: ResetPasswordData, token: string) => {
    setIsLoading(true);
    try {
      await resetPasswordMutation.mutateAsync({ data, token });
    } finally {
      setIsLoading(false);
    }
  };

  // Forgot password
  const forgotPasswordMutation = useMutation({
    mutationFn: async (details: { email: string }) => {
      const res = await apiClient.post('/api/v1/auth/forgot_password', details);
      return res.data;
    },
    onSuccess: (data) => {
      toast.success(data.message || 'Password reset email sent!');
      setUserEmail('');
      router.push('/reset-password');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to send reset email');
    },
  });

  const forgotPassword = async (details: { email: string }) => {
    setIsLoading(true);
    try {
      await forgotPasswordMutation.mutateAsync(details);
    } finally {
      setIsLoading(false);
    }
  };

  // Resend email verification
  const resendEmailMutation = useMutation({
    mutationFn: async (email: string) => {
      const res = await apiClient.post('/api/v1/auth/resend_verification_email', { email });
      return res.data;
    },
    onSuccess: (data) => {
      toast.success(data.message || 'Verification email sent!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to resend verification email');
    },
  });

  const resendEmail = async () => {
    if (!userEmail) {
      toast.error('Email not found. Please register again.');
      return;
    }
    setIsLoading(true);
    try {
      await resendEmailMutation.mutateAsync(userEmail);
    } finally {
      setIsLoading(false);
    }
  };

  // Select user type
  const selectUserTypeMutation = useMutation({
    mutationFn: async (data: { user_id: string; role: UserType }) => {
      const res = await apiClient.patch('/api/v1/user/select_role', data);
      return res.data;
    },
    onSuccess: (data) => {
      toast.success(data.message || 'User type selected successfully!');
      router.push('/login');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || 'Failed to select user type');
    },
  });

  const selectUserType = async (user_id: string, role: UserType) => {
    setIsLoading(true);
    try {
      await selectUserTypeMutation.mutateAsync({ user_id, role });
    } finally {
      setIsLoading(false);
    }
  };

  const contextValue: AuthContextType = {
    user,
    setUser,
    loginUser,
    registerUser,
    resetPassword,
    forgotPassword,
    resendEmail,
    googleLogin,
    logoutUser,
    userEmail,
    setUserEmail,
    isLoading,
    selectUserType,
  };

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}

export function AuthProviderWithQueryClient({ children }: AuthProviderProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}

export { AuthContext };
