// frontend/src/services/api.js
import { API_URL } from '../config';

const api = {
  getHeaders: (token = null) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  },

  request: async (url, method, data = null, token = null) => {
    try {
      // Ensure correct URL construction
      let fullUrl;
      if (url.startsWith('http')) {
        fullUrl = url;
      } else {
        const cleanUrl = url.startsWith('/api') ? url : `/api${url}`;
        fullUrl = `${API_URL}${cleanUrl}`;
      }
      
      console.log(`🔍 API Request: ${method} ${fullUrl}`);
      
      const options = {
        method,
        headers: api.getHeaders(token),
      };
      
      if (data && method !== 'GET') {
        options.body = JSON.stringify(data);
      }
      
      const response = await fetch(fullUrl, options);
      
      let responseData;
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        responseData = await response.json();
      } else {
        responseData = await response.text();
      }
      
if (!response.ok) {
  // ✅ AJOUTE ICI - Gestion automatique du token expiré
  if (response.status === 401) {
    console.log('🔐 Token expiré - Déconnexion automatique');
    localStorage.clear();
    // Rediriger vers la page de login selon le rôle
    const currentPath = window.location.pathname;
    if (currentPath.includes('/employee')) {
      window.location.href = '/employee-login';
    } else if (currentPath.includes('/admin')) {
      window.location.href = '/admin-login';
    } else if (currentPath.includes('/vip')) {
      window.location.href = '/vip-login';
    } else if (currentPath.includes('/superadmin')) {
      window.location.href = '/superadmin-login';
    } else {
      window.location.href = '/';
    }
  }
  
  return {
    success: false,
    error: responseData.message || responseData.error || `HTTP ${response.status}`,
    status: response.status,
    data: responseData
  };
}
      return {
        success: true,
        data: responseData,
        status: response.status
      };
      
    } catch (error) {
      console.error(`❌ API error:`, error);
      return {
        success: false,
        error: error.message || 'Network error',
        status: 0
      };
    }
  },

  get: async (url, token) => api.request(url, 'GET', null, token),
  post: async (url, data, token) => api.request(url, 'POST', data, token),
  put: async (url, data, token) => api.request(url, 'PUT', data, token),
  delete: async (url, token) => api.request(url, 'DELETE', null, token),
  
  getAuth: async (url, token) => api.request(url, 'GET', null, token),
  postAuth: async (url, data, token) => api.request(url, 'POST', data, token),
  putAuth: async (url, data, token) => api.request(url, 'PUT', data, token),
  deleteAuth: async (url, token) => api.request(url, 'DELETE', null, token),
};

export default api;