import type { User } from '@/context/authContext';

let currentUser: User | null = null;
export const setSessionUser = (user: User | null) => {
  currentUser = user;
};
export const getUserRole = () => currentUser?.role ?? null;
export const getUserEmail = () => currentUser?.email ?? null;
export const isLoggedIn = () => currentUser !== null;
export const hasRole = (role: string) => currentUser?.role === role;
export const isMERCHANT = () => hasRole('MERCHANT');
export const isBuyer = () => hasRole('BUYER');

// Cutover discards old credentials; it never reads, decodes or migrates them.
export const clearAuthTokens = () => {
  if (typeof window === 'undefined') return;
  for (const name of ['access_token', 'refresh_token', 'token', 'jwt', 'userRole', 'userEmail']) {
    localStorage.removeItem(name);
    sessionStorage.removeItem(name);
  }
};
