'use client';

import { Toaster } from 'react-hot-toast';

export function ToastViewport() {
  return (
    <Toaster
      position="top-center"
      reverseOrder={false}
      gutter={8}
      containerStyle={{
        top: 20,
      }}
      toastOptions={{
        duration: 5000,
        style: {
          background: '#363636',
          color: '#fff',
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          fontSize: '13px',
          borderRadius: '8px',
          padding: '12px 16px',
        },
        success: {
          duration: 3000,
          style: {
            background: '#166534',
            color: '#fff',
          },
        },
        error: {
          duration: 5000,
          style: {
            background: '#991b1b',
            color: '#fff',
          },
        },
      }}
    />
  );
}
