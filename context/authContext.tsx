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
import apiClient from '../config/axiosConfig';
import React, { createContext, ReactNode, useEffect, useState } from 'react';
import { useMutation, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'react-toastify';
import { setAuthToken, clearAuthTokens, getAccessToken } from '@/utils/auth';

export type UserType = 'BUYER' | 'MERCHANT' | null;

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
  password: string;
  confirm_password: string;
}

interface AuthContextType {
  loginUser: (credentials: LoginData) => Promise<void>;
  registerUser: (userData: RegisterData) => Promise<void>;
  resetPassword: (data: ResetPasswordData, token: string) => Promise<void>;
  forgotPassword: (details: { email: string }) => Promise<void>;
  resendEmail: () => Promise<void>;
  googleLogin: (provider: 'google' | 'facebook') => void;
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

// OAuth Callback Handler Component
export function GoogleAuthCallback() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const accessToken = searchParams.get('access_token');
    const refreshToken = searchParams.get('refresh_token');
    const tokenType = searchParams.get('token_type');

    if (accessToken && refreshToken) {
      try {
        // Store tokens
        setAuthToken(accessToken, refreshToken);

        // Update API client headers
        apiClient.defaults.headers.common['Authorization'] =
          `${tokenType || 'Bearer'} ${accessToken}`;

        toast.success('Successfully authenticated with Google!');

        // Redirect to dashboard after a short delay
        setTimeout(() => {
          router.push('/dashboard');
        }, 1000);
      } catch (error: any) {
        console.error('Auth callback error:', error);
        toast.error('Authentication failed: ' + (error?.message || 'Unknown error'));
        router.push('/login');
      }
    } else {
      // Check for error in URL
      const error = searchParams.get('error');
      if (error) {
        toast.error(`Authentication error: ${error}`);
      }
      router.push('/login');
    }
  }, [searchParams, router]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-r from-blue-500 to-purple-600">
      <div className="bg-white rounded-lg shadow-lg p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <h1 className="text-2xl font-bold mb-2">Completing Authentication...</h1>
        <p className="text-gray-600">Please wait while we set up your session.</p>
      </div>
    </div>
  );
}

// Create a client
const queryClient = new QueryClient();

export function AuthProvider({ children }: AuthProviderProps) {
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  // Google OAuth Login
  const googleLogin = () => {
    try {
      const backendUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:8000';
      window.location.href = `${backendUrl}/api/v1/auth/google/login`;
    } catch (error: any) {
      console.error('Google login error:', error);
      toast.error('Failed to initiate Google login');
    }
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
      toast.success('Logged out successfully');
      router.push('/login');
    },
    onError: (error: any) => {
      // Clear tokens anyway, even if logout fails
      clearAuthTokens();
      delete apiClient.defaults.headers.common['Authorization'];
      toast.error(error.response?.data?.detail || 'Logout failed');
      router.push('/login');
    },
  });

  const logoutUser = async () => {
    await logoutMutation.mutateAsync();
  };

  // Register mutation
  const registerMutation = useMutation({
    mutationFn: async (userData: Partial<RegisterData>) => {
      const response = await apiClient.post('/api/v1/auth/register', userData);
      return response.data;
    },
    onSuccess: (data, variables) => {
      toast.success(data.message || 'Registration successful! Please verify your email.');
      // Store email for verification step
      if (variables?.email) {
        setUserEmail(variables.email);
      }
      router.push('/verify-email');
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.detail || error.message || 'Registration failed';
      toast.error(errorMessage);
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

  // Login mutation
  const loginMutation = useMutation({
    mutationFn: async (credentials: Partial<LoginData>) => {
      const response = await apiClient.post('/api/v1/auth/login', credentials);
      return response.data;
    },
    onSuccess: (data) => {
      // Backend returns: { access_token, refresh_token, token_type, user_data }
      const { access_token, refresh_token, user_data } = data;

      if (access_token && refresh_token) {
        // Store tokens
        setAuthToken(access_token, refresh_token);

        // Update API client headers
        apiClient.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;

        toast.success(data.message || 'Login successful!');

        // Redirect based on user role
        const role = user_data?.role;
        if (role === 'MERCHANT') {
          router.push('/seller');
        } else router.push('/');
      } else {
        throw new Error('No tokens received from backend');
      }
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.detail || error.message || 'Login failed';
      toast.error(errorMessage);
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

  // Reset Password mutation
  const resetPasswordMutation = useMutation({
    mutationFn: async (data: { password: string; token: string }) => {
      const response = await apiClient.post('/api/v1/auth/reset_password', {
        new_password: data.password,
        token: data.token,
      });
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.message || 'Password reset successfully!');
      router.push('/login');
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.detail || 'Password reset failed';
      toast.error(errorMessage);
    },
  });

  const resetPassword = async (data: ResetPasswordData, token: string) => {
    setIsLoading(true);
    try {
      await resetPasswordMutation.mutateAsync({
        password: data.password,
        token,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Resend Email verification mutation
  const resendEmailMutation = useMutation({
    mutationFn: async (email: string) => {
      const response = await apiClient.post('/api/v1/auth/resend_verification_email', {
        email,
      });
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.message || 'Verification email sent!');
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.detail || 'Failed to resend verification email';
      toast.error(errorMessage);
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

  // Forgot Password mutation
  const forgotPasswordMutation = useMutation({
    mutationFn: async (details: { email: string }) => {
      const response = await apiClient.post('/api/v1/auth/forgot_password', {
        email: details.email,
      });
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.message || 'Password reset email sent!');
      setUserEmail(''); // Clear stored email
      router.push('/reset-password');
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.detail || 'Failed to send reset email';
      toast.error(errorMessage);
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

  // Select UserType
  const selectUserTypeMutation = useMutation({
    mutationFn: async (data: { user_id: string; role: UserType }) => {
      const response = await apiClient.patch('/api/v1/user/select_role', data);
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.message || 'User type selected successfully!');
      router.push('/login');
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.detail || 'Failed to select user type';
      toast.error(errorMessage);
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

// Create a wrapper component that provides the QueryClient
export function AuthProviderWithQueryClient({ children }: AuthProviderProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}

export { AuthContext };
