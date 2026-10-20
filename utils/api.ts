import apiClient from '@/config/axiosConfig';
export async function getUserProfile() {
  return (await apiClient.get('/api/v1/auth/session')).data.user_data;
}
