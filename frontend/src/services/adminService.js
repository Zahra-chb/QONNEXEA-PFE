// frontend/src/services/adminService.js

import api from './api';

const getToken = () => {
  return localStorage.getItem('token') || localStorage.getItem('auth_token');
};

const adminService = {
  getAgencies: async () => {
    try {
      const token = getToken();
      const response = await api.getAuth('/admin/agencies', token);
      console.log('Agencies raw response:', response);
      
      if (response.success) {
        // The data is in response.data
        const agencies = response.data?.data || response.data || [];
        console.log('Agencies found:', agencies.length);
        return { success: true, data: agencies };
      }
      return { success: false, data: [] };
    } catch (error) {
      console.error('Error:', error);
      return { success: false, data: [] };
    }
  },

  getServices: async () => {
    try {
      const token = getToken();
      const response = await api.getAuth('/admin/services', token);
      console.log('Services raw response:', response);
      
      if (response.success) {
        const services = response.data?.services || response.data || [];
        console.log('Services found:', services.length);
        return { success: true, services: services };
      }
      return { success: false, services: [] };
    } catch (error) {
      console.error('Error:', error);
      return { success: false, services: [] };
    }
  },

  getCounters: async () => {
    try {
      const token = getToken();
      const response = await api.getAuth('/admin/counters', token);
      console.log('Counters raw response:', response);
      
      if (response.success) {
        const counters = response.data?.counters || response.data || [];
        console.log('Counters found:', counters.length);
        return { success: true, counters: counters };
      }
      return { success: false, counters: [] };
    } catch (error) {
      console.error('Error:', error);
      return { success: false, counters: [] };
    }
  },

  getUsers: async () => {
    try {
      const token = getToken();
      const response = await api.getAuth('/admin/users', token);
      console.log('Users raw response:', response);
      
      if (response.success) {
        const users = response.data?.users || response.data?.data?.users || [];
        console.log('Users found:', users.length);
        return { success: true, data: { users: users } };
      }
      return { success: false, data: { users: [] } };
    } catch (error) {
      console.error('Error:', error);
      return { success: false, data: { users: [] } };
    }
  },

  createAgency: async (agencyData) => {
    try {
      const token = getToken();
      const response = await api.postAuth('/admin/agencies', agencyData, token);
      return response;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  updateAgency: async (agencyId, agencyData) => {
    try {
      const token = getToken();
      const response = await api.putAuth(`/admin/agencies/${agencyId}`, agencyData, token);
      return response;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  deleteAgency: async (agencyId) => {
    try {
      const token = getToken();
      const response = await api.deleteAuth(`/admin/agencies/${agencyId}`, token);
      return response;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  createService: async (serviceData) => {
    try {
      const token = getToken();
      const response = await api.postAuth('/admin/services', serviceData, token);
      return response;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  updateService: async (serviceId, serviceData) => {
    try {
      const token = getToken();
      const response = await api.putAuth(`/admin/services/${serviceId}`, serviceData, token);
      return response;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  deleteService: async (serviceId) => {
    try {
      const token = getToken();
      const response = await api.deleteAuth(`/admin/services/${serviceId}`, token);
      return response;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  createCounter: async (counterData) => {
    try {
      const token = getToken();
      const response = await api.postAuth('/admin/counters', counterData, token);
      return response;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  updateCounter: async (counterId, counterData) => {
    try {
      const token = getToken();
      const response = await api.putAuth(`/admin/counters/${counterId}`, counterData, token);
      return response;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  deleteCounter: async (counterId) => {
    try {
      const token = getToken();
      const response = await api.deleteAuth(`/admin/counters/${counterId}`, token);
      return response;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  createUser: async (userData) => {
    try {
      const token = getToken();
      const response = await api.postAuth('/admin/users', userData, token);
      return response;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  updateUser: async (userId, userData) => {
    try {
      const token = getToken();
      const response = await api.putAuth(`/admin/users/${userId}`, userData, token);
      return response;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  deleteUser: async (userId) => {
    try {
      const token = getToken();
      const response = await api.deleteAuth(`/admin/users/${userId}`, token);
      return response;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  resetPassword: async (userId) => {
    try {
      const token = getToken();
      const response = await api.postAuth(`/admin/users/${userId}/reset-password`, {}, token);
      return response;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },
};

export default adminService;