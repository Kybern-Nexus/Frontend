"use client";
import { UserType } from './authContext';
import { createContext, ReactNode, useState, useContext } from 'react';

export interface RegistrationData {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  role: 'buyer' | 'seller' | '';
  hashed_password: string;
  confirmPassword: string;
}

interface RegistrationContextType {
  registrationData: RegistrationData;
  setRegistrationData: (data: RegistrationData) => void;
}

// Create the context
const RegistrationContext = createContext<RegistrationContextType | undefined>(undefined);

// Provider props
interface RegistrationProviderProps {
  children: ReactNode;
}

export function RegistrationProvider({ children }: RegistrationProviderProps) {
  const [registrationData, setRegistrationData] = useState<RegistrationData>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    role: '',
    hashed_password: '',
    confirmPassword: '',
  });

  const value: RegistrationContextType = {
    registrationData,
    setRegistrationData,
  };

  return (
    <RegistrationContext.Provider value={value}>
      {children}
    </RegistrationContext.Provider>
  );
}

// Custom hook for easier context usage
export function useRegistration() {
  const context = useContext(RegistrationContext);
  if (context === undefined) {
    throw new Error('useRegistration must be used within a RegistrationProvider');
  }
  return context;
}
