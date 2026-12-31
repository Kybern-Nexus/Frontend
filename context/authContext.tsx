'use client';

import { queryDefaults } from '@/lib/query-polling';

if (
  typeof window !== 'undefined' &&
  window.crypto &&
  typeof window.crypto.randomUUID !== 'function'
) {
  window.crypto.randomUUID = function randomUUID() {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}` as `${string}-${string}-${string}-${string}-${string}`;
  };
}

import { createContext, ReactNode, useState, useEffect, useCallback, useRef } from 'react';
import { useMutation, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { isAxiosError } from 'axios';
import { notify } from '@/lib/feedback';
import { passwordSignInError } from '@/lib/auth-redirect-errors';
import apiClient from '../config/axiosConfig';
import { setSessionUser, clearAuthTokens } from '@/utils/auth';
import { invalidateCSRF } from '@/config/axiosConfig';
import { getUserProfile } from '@/utils/api';
import { pendingConversation, clearConversationReturn } from '@/lib/conversation-return';
import { SellerUpgradeProvider } from '@/components/account/SellerUpgradeModal';

export type UserType = 'BUYER' | 'MERCHANT' | 'UNSET';

export interface User {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  role?: 'BUYER' | 'MERCHANT' | 'UNSET';
  has_store?: boolean;
  store_id?: string | null;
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
  resendEmail: (email?: string) => Promise<void>;
  verifyEmail: (token: string) => Promise<any>;
  googleLogin: (provider: 'google' | 'facebook') => Promise<void>;
  logoutUser: () => Promise<void>;
  userEmail: string;
  setUserEmail: (email: string) => void;
  isLoading: boolean;
  isInitializing: boolean;
  selectUserType: (user_id: string, role: UserType) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

const queryClient = new QueryClient({ defaultOptions: queryDefaults });

export function AuthProvider({ children }: AuthProviderProps) {
  const router = useRouter();
  const generation = useRef(0);
  const [user, setUserState] = useState<User | null>(null);
  const [isInitializing, setInitializing] = useState(true);
  const setUser = useCallback((value: User | null) => {
    generation.current += 1;
    setSessionUser(value);
    setUserState(value);
  }, []);
  useEffect(() => {
    clearAuthTokens();
    let active = true;
    const reload = () => {
      const startedAt = generation.current;
      return getUserProfile()
        .then((value) => {
          if (active && startedAt === generation.current) setUser(value);
        })
        .catch(() => {
          if (active && startedAt === generation.current) setUser(null);
        })
        .finally(() => {
          if (active) setInitializing(false);
        });
    };
    void reload();
    const channel =
      typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('martsplaza-session');
    if (channel)
      channel.onmessage = () => {
        invalidateCSRF();
        queryClient.clear();
        void reload();
      };
    return () => {
      active = false;
      channel?.close();
    };
  }, [setUser]);
  const announce = () => {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel('martsplaza-session');
      channel.postMessage('changed');
      channel.close();
    }
  };
  const [userEmail, setUserEmail] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  // Google OAuth login
  const googleLogin = async (provider: 'google' | 'facebook') => {
    if (provider !== 'google') {
      notify.error('This sign-in provider is not available yet');
      return;
    }
    try {
      const { data } = await apiClient.post('/api/v1/auth/google/start');
      window.location.assign(data.authorization_url);
    } catch {
      notify.error('Google sign-in is unavailable right now. Try again or use your email.');
    }
  };

  // Logout
  const logoutMutation = useMutation({
    mutationFn: async () => {
      const response = await apiClient.post('/api/v1/auth/logout');
      return response.data;
    },
    onSuccess: () => {
      clearAuthTokens();
      setUser(null);
      queryClient.clear();
      invalidateCSRF();
      announce();
      clearConversationReturn();
      notify.success('Logged out successfully');
      router.push('/');
    },
    onError: (error: any) => {
      notify.error(error.response?.data?.detail || 'Could not confirm sign-out. Please retry.');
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
      notify.success(data.message || 'Registration successful! Verify your email.');
      if (variables?.email) setUserEmail(variables.email);
      router.push('/verify-email');
    },
    onError: (error: any) => {
      notify.error(error.response?.data?.detail || error.message || 'Registration failed');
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
      const { user_data } = data;
      if (!user_data) throw new Error('Invalid sign-in response');
      clearAuthTokens();
      queryClient.clear();
      invalidateCSRF();
      announce();
      setUser(user_data);

      notify.dismiss('martsplaza-password-sign-in-error');
      notify.success(data.message || 'Login successful!');

      if (user_data.role === 'MERCHANT') router.push('/seller');
      else if (user_data.role === 'BUYER')
        router.push(
          pendingConversation(new URLSearchParams(window.location.search).get('next')) || '/'
        );
      else {
        const next = pendingConversation(new URLSearchParams(window.location.search).get('next'));
        router.push(next ? '/user-type?next=' + encodeURIComponent(next) : '/user-type');
      }
      if (user_data.role !== 'UNSET') clearConversationReturn();
    },
    onError: (error: unknown, variables) => {
      const verificationRequired =
        isAxiosError(error) &&
        error.response?.status === 403 &&
        error.response?.data?.detail === 'Verify your email before signing in';
      if (verificationRequired) {
        if (variables.email) setUserEmail(variables.email);
        router.push('/verify-email');
      }
      const message = verificationRequired
        ? 'Please verify your email before signing in.'
        : passwordSignInError(isAxiosError(error) ? error.response?.status : undefined);
      const toastId = 'martsplaza-password-sign-in-error';
      notify.error(message, { id: toastId });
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
      notify.success(data.message || 'Password reset successfully!');
      router.push(data.email_verification_required ? '/verify-email' : '/login');
    },
    onError: (error: any) => {
      notify.error(error.response?.data?.detail || 'Password reset failed');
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
      notify.success(data.message || 'Password reset email sent!');
      setUserEmail('');
      router.push('/check-email');
    },
    onError: (error: any) => {
      notify.error(error.response?.data?.detail || 'Failed to send reset email');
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
      notify.success(data.message || 'Verification email sent!');
    },
    onError: (error: any) => {
      notify.error(error.response?.data?.detail || 'Failed to resend verification email');
    },
  });

  const resendEmail = async (email?: string) => {
    const targetEmail = email || userEmail;
    if (!targetEmail) {
      notify.error('Email address not specified.');
      return;
    }
    setIsLoading(true);
    try {
      await resendEmailMutation.mutateAsync(targetEmail);
    } finally {
      setIsLoading(false);
    }
  };

  // Verify email link
  const verifyEmailMutation = useMutation({
    mutationFn: async (token: string) => {
      const res = await apiClient.post('/api/v1/auth/verify_email', { token });
      return res.data;
    },
  });

  const verifyEmail = async (token: string) => {
    setIsLoading(true);
    try {
      const res = await verifyEmailMutation.mutateAsync(token);
      return res;
    } finally {
      setIsLoading(false);
    }
  };

  // Select user type
  const selectUserTypeMutation = useMutation({
    mutationFn: async (data: { user_id?: string; role: UserType }) => {
      const res =
        user?.role === 'BUYER' && data.role === 'MERCHANT'
          ? await apiClient.post('/api/v1/auth/role/upgrade')
          : await apiClient.post('/api/v1/auth/role/select', { role: data.role });
      return res.data;
    },
    onSuccess: (data) => {
      if (!data.user_data) throw new Error('Could not confirm the updated role');
      notify.success(data.message || 'Role updated successfully!');
      queryClient.clear();
      invalidateCSRF();
      setUser(data.user_data);
      announce();
      if (data.user_data?.role === 'MERCHANT') {
        router.push('/seller');
      } else {
        router.push(
          pendingConversation(new URLSearchParams(window.location.search).get('next')) || '/'
        );
      }
      clearConversationReturn();
    },
    onError: (error: any) => {
      notify.error(error.response?.data?.detail || 'Failed to select user type');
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
    verifyEmail,
    googleLogin,
    logoutUser,
    userEmail,
    setUserEmail,
    isLoading,
    isInitializing,
    selectUserType,
  };

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}

export function AuthProviderWithQueryClient({ children }: AuthProviderProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SellerUpgradeProvider>{children}</SellerUpgradeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export { AuthContext };
