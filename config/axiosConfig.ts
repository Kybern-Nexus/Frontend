import { BASE_URL } from "../config/apiConstant";
import { toast } from 'react-toastify';
import axios from 'axios';

const BACKEND_BASE_URL = BASE_URL;

let requestInterceptorId: number | null = null;
let responseInterceptorId: number | null = null;

export default function AxiosConfig() {
  if (requestInterceptorId !== null) {
    axios.interceptors.request.eject(requestInterceptorId);
  }

  if (responseInterceptorId !== null) {
    axios.interceptors.response.eject(responseInterceptorId);
  }

  axios.defaults.baseURL = BACKEND_BASE_URL;
  axios.defaults.headers.post['Content-Type'] = 'application/json';
  axios.defaults.headers.common['Accept'] = 'application/json';

  responseInterceptorId = axios.interceptors.response.use(
    (response) => {
      const showToast = response.config.headers['x-show-toast'] === 'true';
      if (showToast && response.data.message) {
        toast.dismiss(); 
        toast.success(response.data.message);
      }
      return response;
    },
    (error) => {
      const showToast = error.config?.headers?.['x-show-toast'] === 'true';
      if (showToast && error.response?.data?.message) {
        toast.dismiss(); 
        toast.error(error.response.data.message);
      }
      return Promise.reject(error);
    }
  );
}