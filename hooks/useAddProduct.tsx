import { AddProductContext } from '@/context/addProductContext';
import { useContext } from 'react';

export const useAddProduct = () => {
  const context = useContext(AddProductContext);
  if (context === undefined) {
    throw new Error('useAddProduct must be used within an AddProductProvider');
  }
  return context;
};
