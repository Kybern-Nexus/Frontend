'use client'
import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';

interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserType;
  hashed_password: string;
  confirmPassword: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  setIsAuthenticated: React.Dispatch<React.SetStateAction<boolean>>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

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
    <AuthContext.Provider 
      value={{ 
        user, 
        isAuthenticated, 
        isLoading,
        setUser,
        setIsAuthenticated,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
