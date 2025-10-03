'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import Button from '@/components/button/button';
import { getUserRole } from '@/utils/auth';

export default function Unauthorized() {
  const router = useRouter();
  const { userData } = useAuth();

  useEffect(() => {
    // If user is not authenticated, redirect to login
    if (!userData.isAuthenticated) {
      router.push('/login');
    }
  }, [userData.isAuthenticated, router]);

  const handleGoHome = () => {
    const userRole = getUserRole();
    if (userRole === 'merchant') {
      router.push('/seller');
    } else if (userRole === 'buyer') {
      router.push('/buyer');
    } else {
      router.push('/');
    }
  };

  const handleGoToLogin = () => {
    router.push('/login');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-8">
        <div className="text-center">
          {/* Icon */}
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
            <svg
              className="h-6 w-6 text-red-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
              />
            </svg>
          </div>

          {/* Title */}
          <h3 className="mt-4 text-lg font-medium text-gray-900">Access Denied</h3>

          {/* Message */}
          <p className="mt-2 text-sm text-gray-500">
            You don&apos;t have permission to access this page.
            {userData.isAuthenticated
              ? ` This page is only available to ${userData.role === 'merchant' ? 'buyers' : 'merchants'}.`
              : ' Please log in to continue.'}
          </p>

          {/* Actions */}
          <div className="mt-6 flex flex-col space-y-3">
            {userData.isAuthenticated ? (
              <>
                <Button
                  onClick={handleGoHome}
                  text="Go to Dashboard"
                  className="w-full h-12"
                  isActive={true}
                />
                <button
                  onClick={() => router.back()}
                  className="text-sm text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Go back to previous page
                </button>
              </>
            ) : (
              <>
                <Button
                  onClick={handleGoToLogin}
                  text="Log In"
                  className="w-full h-12"
                  isActive={true}
                />
                <button
                  onClick={() => router.push('/')}
                  className="text-sm text-gray-600 hover:text-gray-800 transition-colors"
                >
                  Go to Home
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
