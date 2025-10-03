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
 * Stores token and user role in localStorage
 */
export const setAuthToken = (token: string, userRole?: UserType): void => {
  if (typeof window === 'undefined') return;

  try {
    const decodedToken = decodeJWT(token);
    localStorage.setItem('token', token);
    const role = userRole ?? decodedToken.role;
    if (role) {
      localStorage.setItem('userRole', role);
    }
  } catch (error) {
    console.error('Invalid token, could not store:', error);
  }
};


/**
 * Gets the current user's role
 */
export const getUserRole = (): UserType | null => {
  if (typeof window === 'undefined') return null;
  const storedRole = localStorage.getItem('userRole') as UserType | null;
  if (storedRole) return storedRole;
  const token = localStorage.getItem('token');
  if (!token) return null;

  try {
    const decodedToken = decodeJWT(token);
    if (isTokenExpired(decodedToken)) {
      localStorage.removeItem('token');
      return null;
    }
    return (decodedToken.role as UserType) || null;
  } catch (error) {
    localStorage.removeItem('token');
    return null;
  }
};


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
    localStorage.removeItem('token');
    return false;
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

export const isMerchant = (): boolean => hasRole('merchant');
export const isBuyer = (): boolean => hasRole('buyer');

export const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('token');
};

export const clearAuth = (): void => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('token');
  localStorage.removeItem('userRole');
};
// Decode JWT payload without verifying
const decodeJWT = (token: string): DecodedToken => {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    throw new Error("Invalid JWT format");
  }

  try {
    const base64Url = token.split(".")[1];
    if (!base64Url) throw new Error("Invalid JWT: missing payload");

    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );

    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error("Failed to decode JWT:", error);
    throw new Error("Could not decode JWT");
  }
};



const isTokenExpired = (decodedToken: DecodedToken): boolean => {
  const currentTime = Date.now() / 1000;
  return decodedToken.exp < currentTime;
};
