'use client';

import { useEffect, useContext } from 'react';
import { useRouter } from 'next/navigation';
import { setAuthToken } from '@/utils/auth';
import { getUserProfile } from '@/utils/api';
import { AuthContext } from '@/context/authContext';
import { toast } from 'react-toastify';

export default function CallbackPage() {
  const router = useRouter();
  const authContext = useContext(AuthContext);

  // Add null check
  if (!authContext) {
    throw new Error('AuthContext must be used within AuthProvider');
  }

  // Destructure setUser
  const { setUser } = authContext;

  useEffect(() => {
    const handleOAuthCallback = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const accessToken = urlParams.get('access_token');
      const refreshToken = urlParams.get('refresh_token');

      if (!accessToken || !refreshToken) {
        toast.error('Authentication failed: missing tokens');
        router.replace('/login');
        return;
      }

      try {
        setAuthToken(accessToken, refreshToken);

        const user = await getUserProfile(accessToken);
        console.log('OAuth User:', user); // DEBUG

        setUser(user); // Now valid
        toast.success('Successfully authenticated!');

        // Safe redirect logic
        switch (user.role) {
          case 'MERCHANT':
            router.replace('/dashboard');
            break;
          case 'BUYER':
            router.replace('/');
            break;
          case 'UNSET':
            router.replace('/user-type');
            break;
          default:
            console.warn('Unhandled role, defaulting to /user-type:', user.role);
            router.replace('/user-type');
            break;
        }
      } catch (err: any) {
        console.error('OAuth callback error:', err);
        toast.error(err.message || 'Authentication failed');
        router.replace('/login');
      }
    };

    handleOAuthCallback();
  }, [router]); // Remove setUser from deps

  return (
    <div className="flex h-screen items-center justify-center">
      <p>Completing Google sign-in, please wait...</p>
    </div>
  );
}
