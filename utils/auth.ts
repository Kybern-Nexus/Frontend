// import { UserType } from '@/context/authContext';

// // JWT token interface for type safety
// interface DecodedToken {
//   exp: number;
//   iat: number;
//   sub: string;
//   role?: UserType;
//   email?: string;
//   [key: string]: any;
// }

// /**
//  * Stores token and user role in localStorage
//  */
// export const setAuthToken = (token: string, userRole?: UserType): void => {
//   if (typeof window === 'undefined') return;

//   try {
//     const decodedToken = decodeJWT(token);
//     localStorage.setItem('token', token);
//     const role = userRole ?? decodedToken.role;
//     if (role) {
//       localStorage.setItem('userRole', role);
//     }
//   } catch (error) {
//     console.error('Invalid token, could not store:', error);
//   }
// };

// /**
//  * Gets the current user's role
//  */
// export const getUserRole = (): UserType | null => {
//   if (typeof window === 'undefined') return null;
//   const storedRole = localStorage.getItem('userRole') as UserType | null;
//   if (storedRole) return storedRole;
//   const token = localStorage.getItem('token');
//   if (!token) return null;

//   try {
//     const decodedToken = decodeJWT(token);
//     if (isTokenExpired(decodedToken)) {
//       localStorage.removeItem('token');
//       return null;
//     }
//     return (decodedToken.role as UserType) || null;
//   } catch (error) {
//     localStorage.removeItem('token');
//     return null;
//   }
// };

// /**
//  * Checks if user is logged in by verifying token existence and validity
//  */
// export const isLoggedIn = (): boolean => {
//   if (typeof window === 'undefined') return false;

//   const token = localStorage.getItem('token');
//   if (!token) return false;

//   try {
//     const decodedToken = decodeJWT(token);
//     return !isTokenExpired(decodedToken);
//   } catch (error) {
//     localStorage.removeItem('token');
//     return false;
//   }
// };

// /**
//  * Gets the current user's email from token
//  */
// export const getUserEmail = (): string | null => {
//   if (typeof window === 'undefined') return null;

//   const token = localStorage.getItem('token');
//   if (!token) return null;

//   try {
//     const decodedToken = decodeJWT(token);
//     if (isTokenExpired(decodedToken)) {
//       localStorage.removeItem('token');
//       return null;
//     }
//     return decodedToken.email || null;
//   } catch (error) {
//     localStorage.removeItem('token');
//     return null;
//   }
// };

// /**
//  * Checks if user has a specific role
//  */
// export const hasRole = (requiredRole: UserType): boolean => {
//   const userRole = getUserRole();
//   return userRole === requiredRole;
// };

// export const isMERCHANT = (): boolean => hasRole('MERCHANT');
// export const isBuyer = (): boolean => hasRole('buyer');

// export const getAuthToken = (): string | null => {
//   if (typeof window === 'undefined') return null;
//   return localStorage.getItem('token');
// };

// export const clearAuth = (): void => {
//   if (typeof window === 'undefined') return;
//   localStorage.removeItem('token');
//   localStorage.removeItem('userRole');
// };
// // Decode JWT payload without verifying
// const decodeJWT = (token: string): DecodedToken => {
//   if (!token || typeof token !== 'string' || !token.includes('.')) {
//     throw new Error('Invalid JWT format');
//   }

//   try {
//     const base64Url = token.split('.')[1];
//     if (!base64Url) throw new Error('Invalid JWT: missing payload');

//     const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
//     const jsonPayload = decodeURIComponent(
//       window
//         .atob(base64)
//         .split('')
//         .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
//         .join('')
//     );

//     return JSON.parse(jsonPayload);
//   } catch (error) {
//     console.error('Failed to decode JWT:', error);
//     throw new Error('Could not decode JWT');
//   }
// };

// const isTokenExpired = (decodedToken: DecodedToken): boolean => {
//   const currentTime = Date.now() / 1000;
//   return decodedToken.exp < currentTime;
// };

import { UserType } from '@/context/authContext';

// JWT token interface for type safety
interface DecodedToken {
  exp: number;
  iat: number;
  sub: string;
  role?: UserType;
  email?: string;
  [key: string]: any;
}

/**
 * Stores access and refresh tokens in localStorage
 * NEW: Updated for backend OAuth system with separate tokens
 */
export const setAuthToken = (accessToken: string, refreshToken: string): void => {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem('access_token', accessToken);
    localStorage.setItem('refresh_token', refreshToken);

    // Optionally extract and store role from access token
    try {
      const decodedToken = decodeJWT(accessToken);
      if (decodedToken.role) {
        localStorage.setItem('userRole', decodedToken.role);
      }
      if (decodedToken.email) {
        localStorage.setItem('userEmail', decodedToken.email);
      }
    } catch (error) {
      // Token decode failed, but tokens are still stored
      console.warn('Could not decode token for metadata:', error);
    }
  } catch (error) {
    console.error('Failed to store tokens:', error);
  }
};

/**
 * Gets the current access token
 */
export const getAccessToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('access_token');
};

/**
 * Gets the current refresh token
 */
export const getRefreshToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('refresh_token');
};

/**
 * Gets the current user's role
 */
export const getUserRole = (): UserType | null => {
  if (typeof window === 'undefined') return null;

  // First check stored role
  const storedRole = localStorage.getItem('userRole') as UserType | null;
  if (storedRole) return storedRole;

  // Try to extract from access token
  const token = getAccessToken();
  if (!token) return null;

  try {
    const decodedToken = decodeJWT(token);
    if (isTokenExpired(decodedToken)) {
      clearAuthTokens();
      return null;
    }
    return (decodedToken.role as UserType) || null;
  } catch (error) {
    console.error('Failed to get user role:', error);
    return null;
  }
};

/**
 * Gets the current user's email from token
 */
export const getUserEmail = (): string | null => {
  if (typeof window === 'undefined') return null;

  // First check stored email
  const storedEmail = localStorage.getItem('userEmail');
  if (storedEmail) return storedEmail;

  const token = getAccessToken();
  if (!token) return null;

  try {
    const decodedToken = decodeJWT(token);
    if (isTokenExpired(decodedToken)) {
      clearAuthTokens();
      return null;
    }
    return decodedToken.email || null;
  } catch (error) {
    console.error('Failed to get user email:', error);
    return null;
  }
};

/**
 * Checks if user is logged in by verifying access token existence and validity
 */
export const isLoggedIn = (): boolean => {
  if (typeof window === 'undefined') return false;

  const accessToken = getAccessToken();
  if (!accessToken) return false;

  try {
    const decodedToken = decodeJWT(accessToken);
    return !isTokenExpired(decodedToken);
  } catch (error) {
    console.error('Failed to check login status:', error);
    clearAuthTokens();
    return false;
  }
};

/**
 * Checks if access token is expired
 * (Refresh token might still be valid for refreshing)
 */
export const isAccessTokenExpired = (): boolean => {
  const token = getAccessToken();
  if (!token) return true;

  try {
    const decodedToken = decodeJWT(token);
    return isTokenExpired(decodedToken);
  } catch {
    return true;
  }
};

/**
 * Checks if user has a specific role
 */
export const hasRole = (requiredRole: UserType): boolean => {
  const userRole = getUserRole();
  return userRole === requiredRole;
};

export const isMERCHANT = (): boolean => hasRole('MERCHANT');
export const isBuyer = (): boolean => hasRole('BUYER');

/**
 * Clears all authentication tokens and metadata
 */
export const clearAuthTokens = (): void => {
  if (typeof window === 'undefined') return;

  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('userRole');
  localStorage.removeItem('userEmail');
};

/**
 * DEPRECATED: Use clearAuthTokens instead
 */
export const clearAuth = (): void => {
  clearAuthTokens();
};

/**
 * Decode JWT payload without verifying signature
 * Note: This is safe for reading claims but don't trust for security
 * (verification happens on backend)
 */
export const decodeJWT = (token: string): DecodedToken => {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    throw new Error('Invalid JWT format');
  }

  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) throw new Error('Invalid JWT: missing payload');

    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );

    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error('Failed to decode JWT:', error);
    throw new Error('Could not decode JWT');
  }
};

/**
 * Checks if JWT token is expired
 */
const isTokenExpired = (decodedToken: DecodedToken): boolean => {
  const currentTime = Date.now() / 1000;
  return decodedToken.exp < currentTime;
};
