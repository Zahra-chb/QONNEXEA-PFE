// frontend/src/services/api.js

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = {
  getHeaders: (token = null) => {
    const headers = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  },

  request: async (url, method, data = null, token = null) => {
    try {
      const options = {
        method,
        headers: api.getHeaders(token),
      };
      
      if (data && method !== 'GET') {
        options.body = JSON.stringify(data);
      }
      
      const response = await fetch(`${API_BASE_URL}${url}`, options);
      
      let responseData;
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        responseData = await response.json();
      } else {
        responseData = await response.text();
      }
      
      if (!response.ok) {
        return {
          success: false,
          error: responseData.message || `HTTP ${response.status}`,
          status: response.status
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

  get: async (url, token) => {
    return api.request(url, 'GET', null, token);
  },

  post: async (url, data, token) => {
    return api.request(url, 'POST', data, token);
  },

  put: async (url, data, token) => {
    return api.request(url, 'PUT', data, token);
  },

  delete: async (url, token) => {
    return api.request(url, 'DELETE', null, token);
  },
  
  getAuth: async (url, token) => {
    return api.request(url, 'GET', null, token);
  },

  postAuth: async (url, data, token) => {
    return api.request(url, 'POST', data, token);
  },

  putAuth: async (url, data, token) => {
    return api.request(url, 'PUT', data, token);
  },

  deleteAuth: async (url, token) => {
    return api.request(url, 'DELETE', null, token);
  },
};

export default api;