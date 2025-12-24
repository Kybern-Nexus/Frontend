'use client';
import React, { createContext, ReactNode, useState, useContext } from 'react';

// roles
export type UserType = 'BUYER' | 'MERCHANT' | null;

// Registration form
export interface RegistrationData {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  password: string;
}

// Initial values for registration data
const initialRegistrationData: RegistrationData = {
  phone: '',
  first_name: '',
  last_name: '',
  email: '',
  password: '',
};

// Context type
interface RegistrationContextType {
  registrationData: RegistrationData;
  setRegistrationData: React.Dispatch<React.SetStateAction<RegistrationData>>;
}

// Create the context
const RegistrationContext = createContext<RegistrationContextType | undefined>(undefined);

// Provider component
export const RegistrationProvider = ({ children }: { children: ReactNode }) => {
  const [registrationData, setRegistrationData] =
    useState<RegistrationData>(initialRegistrationData);

  return (
    <RegistrationContext.Provider value={{ registrationData, setRegistrationData }}>
      {children}
    </RegistrationContext.Provider>
  );
};

// Custom hook to use the registration context
export function useRegistration(): RegistrationContextType {
  const context = useContext(RegistrationContext);
  if (context === undefined) {
    throw new Error('useRegistration must be used within a RegistrationProvider');
  }
  return context;
}
