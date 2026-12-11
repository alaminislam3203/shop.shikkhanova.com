// import axios from 'axios';
// import { API_CONFIG } from './api-config';

// const axiosInstance = axios.create({
//   baseURL: API_CONFIG.baseURL,
// });

// axiosInstance.interceptors.request.use(config => {
//   if (typeof window !== 'undefined') {
//     const token = localStorage.getItem('auth_token');
//     if (token) {
//       config.headers.Authorization = `Bearer ${token}`;
//     }
//   }
//   return config;
// });

// export default axiosInstance;



import axios from 'axios';
import { API_CONFIG } from './api-config';

const isNgrok = typeof window !== 'undefined' && window.location.hostname.includes('ngrok');

const axiosInstance = axios.create({
  baseURL: API_CONFIG.baseURL,
  headers: {
    ...(isNgrok ? { 'ngrok-skip-browser-warning': 'true' } : {}),
  },
});

axiosInstance.interceptors.request.use(config => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export default axiosInstance;
