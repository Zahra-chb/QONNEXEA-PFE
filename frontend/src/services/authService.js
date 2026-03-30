// frontend/src/services/authService.js

// Get backend URL dynamically
const getBackendUrl = () => {
  const hostname = window.location.hostname;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:5000';
  }
  return `http://${hostname}:5000`;
};

const API_URL = `${getBackendUrl()}/api`;

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'user_data';

const authService = {
  login: async (email, password) => {
    try {
      console.log('📡 Login to:', `${API_URL}/auth/login`);
      
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      
      const data = await response.json();
      console.log('📥 Login response:', data);
      
      if (data.success && data.token) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('auth_token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        return { success: true, user: data.user, token: data.token };
      }
      return { success: false, error: data.error };
    } catch (error) {
      console.error('❌ Login error:', error);
      return { success: false, error: error.message };
    }
  },

  getCurrentUser: () => {
    const userStr = localStorage.getItem(USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  },

  getToken: () => {
    return localStorage.getItem('auth_token') || localStorage.getItem('token');
  },

  logout: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    console.log('👋 Logged out');
  },

  isAuthenticated: () => {
    return !!localStorage.getItem(TOKEN_KEY);
  },

  isEmployee: () => {
    const user = authService.getCurrentUser();
    return user && ['employee', 'admin', 'super_admin'].includes(user.role);
  }
};

export default authService;