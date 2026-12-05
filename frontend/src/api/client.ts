import axios from 'axios';

// En desarrollo local usa el proxy de Vite ('/api/v1').
// En producción (Vercel) apunta directamente a tu API en Render:
const defaultApiUrl = import.meta.env.DEV
  ? ''
  : 'https://redes-gpon-fttx.onrender.com';

const apiUrl = import.meta.env.VITE_API_URL || defaultApiUrl;
const baseUrl = apiUrl ? `${apiUrl.replace(/\/+$/, '')}/api/v1` : '/api/v1';

const api = axios.create({
  baseURL: baseUrl,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 45000
});

// Interceptor para inyectar token JWT automáticamente cuando existe sesión activa
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('gpon_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor de respuesta: ante 401 Unauthorized limpiar sesión y redirigir a /login
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const requestUrl = error?.config?.url || '';
    if (error.response && error.response.status === 401 && !requestUrl.includes('/auth/login')) {
      localStorage.removeItem('gpon_token');
      localStorage.removeItem('gpon_user');
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;


