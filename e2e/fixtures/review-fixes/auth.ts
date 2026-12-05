export function useAuth() {
  return {
    user: {
      id: 'synthetic-viewer',
      role: location.pathname.includes('merchant') ? 'MERCHANT' : 'BUYER',
    },
    isInitializing: false,
  };
}
