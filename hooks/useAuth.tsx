import { AuthContext } from '../context/authContext';
import { useContext } from 'react';
import { apiClient } from '../services/apiClient'; // Import your existing API client

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return {
    ...context,
    login: async (email: string, password: string) => {
      try {
        // Use your existing API client or service
        const response = await apiClient.post('/auth/login', {
          email,
          password
        });
        
        // Store token in localStorage
        localStorage.setItem('token', response.data.token);
        
        // Update auth context with user data
        context.setUser(response.data.user);
        context.setIsAuthenticated(true);
        
        return response.data;
      } catch (error) {
        console.error('Login failed:', error);
        throw error;
      }
    },
    logout: async () => {
      try {
        // Use your existing API client
        await apiClient.post('/auth/logout');
        
        // Clear token from storage
        localStorage.removeItem('token');
        
        // Update auth context
        context.setUser(null);
        context.setIsAuthenticated(false);
      } catch (error) {
        console.error('Logout failed:', error);
        
        // Even if the API call fails, clear local state
        localStorage.removeItem('token');
        context.setUser(null);
        context.setIsAuthenticated(false);
        
        throw error;
      }
    }
  };
};
