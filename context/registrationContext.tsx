'use client';
import { createContext, ReactNode, useState, useContext } from 'react';

// Define user roles
export type UserType = 'buyer' | 'seller' | null;

// Registration form structure
export interface RegistrationData {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  role: UserType;
  hashed_password: string;
  confirmPassword: string;
}

// Initial values for registration data
const initialRegistrationData: RegistrationData = {
  role: null,
  phone: '',
  first_name: '',
  last_name: '',
  email: '',
  hashed_password: '',
  confirmPassword: '',
};

// Context type
interface RegistrationContextType {
  registrationData: RegistrationData;
  setRegistrationData: (data: RegistrationData) => void;
}

// Create the context
const RegistrationContext = createContext<RegistrationContextType | undefined>(
  undefined
);

// Provider component
export const RegistrationProvider = ({ children }: { children: ReactNode }) => {
  const [registrationData, setRegistrationData] = useState<RegistrationData>(
    initialRegistrationData
  );

  return (
    <RegistrationContext.Provider
      value={{ registrationData, setRegistrationData }}
    >
      {children}
    </RegistrationContext.Provider>
  );
};

// Custom hook to use the registration context
export function useRegistration(): RegistrationContextType {
  const context = useContext(RegistrationContext);
  if (context === undefined) {
    throw new Error(
      'useRegistration must be used within a RegistrationProvider'
    );
  }
  return context;
}
