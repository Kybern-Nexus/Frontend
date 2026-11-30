'use client';

import { Toaster } from 'react-hot-toast';

export function ToastViewport() {
  return (
    <Toaster
      position="top-center"
      reverseOrder={false}
      gutter={8}
      toasterId="default"
      toastOptions={{
        duration: 5000,
        removeDelay: 1000,

        style: {
          background: '#363636',
          color: '#fff',
          fontFamily: "'Plus Jakarta Sans', sans-serif",
        },

        // Default accessibility behavior for notifications
        ariaProps: {
          role: 'status',
          'aria-live': 'polite',
        },

        success: {
          duration: 3000,
          iconTheme: {
            primary: 'green',
            secondary: 'black',
          },
          ariaProps: {
            role: 'status',
            'aria-live': 'polite',
          },
        },

        error: {
          duration: 5000,
          ariaProps: {
            role: 'alert',
            'aria-live': 'assertive',
          },
        },
      }}
    />
  );
}
