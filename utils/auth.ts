import { UserType } from '@/context/authContext';

// JWT token interface for type safety
interface DecodedToken {
  exp: number;
  iat: number;
  sub: string;
  role: UserType;
  email?: string;
  [key: string]: any;
}

/**
 * Checks if user is logged in by verifying token existence and validity
 */
export const isLoggedIn = (): boolean => {
  if (typeof window === 'undefined') return false;

  const token = localStorage.getItem('token');
  if (!token) return false;

  try {
    const decodedToken = decodeJWT(token);
    return !isTokenExpired(decodedToken);
  } catch (error) {
    // If token is malformed, remove it
    localStorage.removeItem('token');
    return false;
  }
};

/**
 * Gets the current user's role from token or fallback to stored role
 */
export const getUserRole = (): UserType => {
  if (typeof window === 'undefined') return null;

  const storedRole = localStorage.getItem('userRole') as UserType;
  if (storedRole) return storedRole;

  const token = localStorage.getItem('token');
  if (!token) return null;

  try {
    const decodedToken = decodeJWT(token);
    if (isTokenExpired(decodedToken)) {
      localStorage.removeItem('token');
      return null;
    }
    return decodedToken.role || null;
  } catch (error) {
    localStorage.removeItem('token');
    return null;
  }
};

/**
 * Gets the current user's email from token
 */
export const getUserEmail = (): string | null => {
  if (typeof window === 'undefined') return null;

  const token = localStorage.getItem('token');
  if (!token) return null;

  try {
    const decodedToken = decodeJWT(token);
    if (isTokenExpired(decodedToken)) {
      localStorage.removeItem('token');
      return null;
    }
    return decodedToken.email || null;
  } catch (error) {
    localStorage.removeItem('token');
    return null;
  }
};

/**
 * Checks if user has a specific role
 */
export const hasRole = (requiredRole: UserType): boolean => {
  const userRole = getUserRole();
  return userRole === requiredRole;
};

/**
 * Checks if user is a merchant
 */
export const isMerchant = (): boolean => {
  return hasRole('merchant');
};

/**
 * Checks if user is a buyer
 */
export const isBuyer = (): boolean => {
  return hasRole('buyer');
};

/**
 * Gets the authentication token
 */
export const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
};

/**
 * Removes token and clears user session
 */
export const clearAuth = (): void => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('token');
  localStorage.removeItem('userRole');
};

/**
 * Simple JWT decoder (without verification for client-side use)
 */
const decodeJWT = (token: string): DecodedToken => {
  const base64Url = token.split('.')[1];
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const jsonPayload = decodeURIComponent(
    window
      .atob(base64)
      .split('')
      .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
      .join('')
  );
  return JSON.parse(jsonPayload);
};

/**
 * Checks if token is expired
 */
const isTokenExpired = (decodedToken: DecodedToken): boolean => {
  const currentTime = Date.now() / 1000;
  return decodedToken.exp < currentTime;
};
