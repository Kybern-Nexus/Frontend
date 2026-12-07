import axios from 'axios';

// Staff credentials and CSRF never use the marketplace refresh/login flow.
const transport = axios.create({ baseURL: '', withCredentials: true, timeout: 15000 });
const supportApi = axios.create({ baseURL: '', withCredentials: true, timeout: 15000 });
supportApi.interceptors.request.use(async (config) => {
  if (!['get', 'head', 'options'].includes((config.method ?? 'get').toLowerCase())) {
    const { data } = await transport.get('/api/v1/admin/auth/csrf');
    config.headers.set('X-CSRF-Token', data.csrf_token);
  }
  return config;
});
supportApi.interceptors.response.use(undefined, (error) => {
  if (
    axios.isAxiosError(error) &&
    error.response?.status === 401 &&
    !error.config?.url?.startsWith('/api/v1/admin/auth/')
  ) {
    window.dispatchEvent(new Event('martsplaza-staff-session-expired'));
  }
  return Promise.reject(error);
});
export default supportApi;
