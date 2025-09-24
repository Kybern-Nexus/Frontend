'use client';
import { useEffect, ComponentType, useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserType } from '@/context/authContext';
import { isLoggedIn, isMerchant, isBuyer, getUserRole } from '@/utils/auth';

interface WithAuthOptions {
  requireAuth?: boolean;
  requiredRole?: UserType;
  redirectTo?: string;
}

/**
 * Higher-order component that protects routes with authentication and role-based access control
 */
export function withAuth<P extends object>(
  WrappedComponent: ComponentType<P>,
  options: WithAuthOptions = {}
) {
  const { requireAuth = true, requiredRole = null, redirectTo = '/login' } = options;

  const AuthenticatedComponent = (props: P) => {
    const router = useRouter();
    const [isChecking, setIsChecking] = useState(true);

    useEffect(() => {
      const checkAuth = () => {
        // Check authentication requirement
        if (requireAuth && !isLoggedIn()) {
          router.push(redirectTo);
          return;
        }

        // Check role requirement
        if (requiredRole) {
          const hasRequiredRole =
            requiredRole === 'merchant'
              ? isMerchant()
              : requiredRole === 'buyer'
                ? isBuyer()
                : false;

          if (!hasRequiredRole) {
            // Redirect based on user role or to unauthorized page
            const currentRole = getUserRole();
            if (currentRole === 'merchant') {
              router.push('/seller');
            } else if (currentRole === 'buyer') {
              router.push('/buyer');
            } else {
              router.push('/unauthorized');
            }
            return;
          }
        }

        setIsChecking(false);
      };

      checkAuth();
    }, [router, requireAuth, requiredRole, redirectTo]);

    // Show loading while checking authentication
    if (isChecking) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-500"></div>
        </div>
      );
    }

    // Don't render if user doesn't meet requirements
    if (requireAuth && !isLoggedIn()) {
      return null;
    }

    if (requiredRole) {
      const hasRequiredRole =
        requiredRole === 'merchant' ? isMerchant() : requiredRole === 'buyer' ? isBuyer() : false;
      if (!hasRequiredRole) {
        return null;
      }
    }

    return <WrappedComponent {...props} />;
  };

  // Set display name for debugging
  AuthenticatedComponent.displayName = `withAuth(${WrappedComponent.displayName || WrappedComponent.name})`;

  return AuthenticatedComponent;
}

/**
 * Convenience wrapper for merchant-only routes
 */
export const withMerchantAuth = <P extends object>(component: ComponentType<P>) =>
  withAuth(component, { requireAuth: true, requiredRole: 'merchant' });

/**
 * Convenience wrapper for buyer-only routes
 */
export const withBuyerAuth = <P extends object>(component: ComponentType<P>) =>
  withAuth(component, { requireAuth: true, requiredRole: 'buyer' });
