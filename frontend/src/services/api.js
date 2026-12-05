import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

export function isAdminContext(pathname = window.location.pathname) {
  return import.meta.env.VITE_APP_MODE === 'admin' || pathname.startsWith('/admin');
}

export function getAuthStorageKeys(pathname = window.location.pathname) {
  return isAdminContext(pathname)
    ? { tokenKey: 'playx_admin_token', userKey: 'playx_admin_user' }
    : { tokenKey: 'playx_token', userKey: 'playx_user' };
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 45000,
});

api.interceptors.request.use(
  (config) => {
    const isAdminReq = isAdminContext() || String(config.url || '').startsWith('/admin');
    const tokenKey = isAdminReq ? 'playx_admin_token' : 'playx_token';
    const token = localStorage.getItem(tokenKey);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    const status = error.response?.status;

    // Auto-retry once for safe GET requests during Render cold start or transient network hiccup
    const isRetryable =
      config &&
      !config._retried &&
      String(config.method || 'get').toLowerCase() === 'get' &&
      (!error.response || status === 502 || status === 503 || status === 504);

    if (isRetryable) {
      config._retried = true;
      await new Promise((r) => setTimeout(r, 1500));
      return api(config);
    }

    if (status === 401) {
      const currentPath = window.location.pathname;
      if (!currentPath.includes('/login') && !currentPath.includes('/register')) {
        const { tokenKey, userKey } = getAuthStorageKeys(currentPath);
        localStorage.removeItem(tokenKey);
        localStorage.removeItem(userKey);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
