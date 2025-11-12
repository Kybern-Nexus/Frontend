'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { setAuthToken } from '@/utils/auth';
import { getUserProfile } from '@/utils/api';

export default function CallbackPage() {
  const router = useRouter();

  useEffect(() => {
    const handleOAuthCallback = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const accessToken = urlParams.get('access_token');
      const refreshToken = urlParams.get('refresh_token');
      const tokenType = urlParams.get('token_type');

      // 🧩 Step 1 — Validate tokens
      if (!accessToken || !refreshToken) {
        console.error('Missing tokens in callback');
        router.replace('/login');
        return;
      }

      // 🧩 Step 2 — Save tokens locally
      setAuthToken(accessToken, refreshToken);

      try {
        // 🧩 Step 3 — Fetch user profile
        const user = await getUserProfile(accessToken);

        if (!user) {
          console.error('Failed to fetch user profile');
          router.replace('/login');
          return;
        }

        // 🧩 Step 4 — Redirect based on user status
        if (!user.role) {
          // First-time OAuth user → select role
          router.replace('/usertype');
        } else if (user.role === 'merchant') {
          router.replace('/dashboard');
        } else if (user.role === 'buyer') {
          router.replace('/');
        } else {
          // fallback (unknown role)
          router.replace('/login');
        }
      } catch (err) {
        console.error('Error fetching user profile:', err);
        router.replace('/login');
      }
    };

    handleOAuthCallback();
  }, [router]);

  return (
    <div className="flex h-screen items-center justify-center">
      <p>Completing Google sign-in, please wait...</p>
    </div>
  );
}
