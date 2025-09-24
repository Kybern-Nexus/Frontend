import { toast } from 'react-toastify';
import { clearAuth } from './auth';

/**
 * Handles unauthenticated errors by clearing auth data and redirecting
 */
export const handleUnauthenticatedError = (error: any, router: any) => {
  if (error?.response?.status === 401) {
    toast.error('Your session has expired. Please log in again.');
    clearAuth();
    router.push('/login');
    return true;
  }
  return false;
};

/**
 * Handles unauthorized/forbidden errors
 */
export const handleUnauthorizedError = (error: any, router: any) => {
  if (error?.response?.status === 403) {
    toast.error('You do not have permission to perform this action.');
    router.push('/unauthorized');
    return true;
  }
  return false;
};

/**
 * Generic error handler that covers common authentication errors
 */
export const handleAuthErrors = (error: any, router: any) => {
  // Handle 401 - Unauthorized (expired/invalid token)
  if (handleUnauthenticatedError(error, router)) {
    return true;
  }

  // Handle 403 - Forbidden (insufficient permissions)
  if (handleUnauthorizedError(error, router)) {
    return true;
  }

  return false;
};

/**
 * Higher-order function to wrap API calls with error handling
 */
export const withAuthErrorHandling = (apiCall: Function, router: any) => {
  return async (...args: any[]) => {
    try {
      return await apiCall(...args);
    } catch (error) {
      if (!handleAuthErrors(error, router)) {
        // Re-throw if not an auth error so it can be handled by the caller
        throw error;
      }
    }
  };
};
