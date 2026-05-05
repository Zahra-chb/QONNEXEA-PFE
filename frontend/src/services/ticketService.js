// frontend/src/services/ticketService.js
<<<<<<< HEAD
const API_URL = 'http://10.164.109.243:5000';
=======
const API_URL = 'https://qonnexa-backend-807930488959.europe-west9.run.app';
>>>>>>> 051ef4ed (deployment files)

const getToken = () => {
  return localStorage.getItem('auth_token') || localStorage.getItem('token') || '';
};

const ticketService = {
  getServices: async () => {
    try {
      console.log('📡 Calling:', `${API_URL}/api/services`);
      const response = await fetch(`${API_URL}/api/services`);
      const data = await response.json();
      console.log('✅ Response:', data);
      return data;
    } catch (error) {
      console.error('❌ Error:', error);
      return { success: false, error: error.message, services: [] };
    }
  },
  createNormalTicket: async (serviceCode, customerName = 'Customer', ticketType = 'virtual') => {
    try {
      const response = await fetch(`${API_URL}/api/tickets/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serviceCode, customerName, ticketType })
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: error.message };
    }
  },
  getQueueStatus: async (serviceCode = null) => {
    try {
      const url = serviceCode ? `${API_URL}/api/tickets/queue?serviceCode=${serviceCode}` : `${API_URL}/api/tickets/queue`;
      const response = await fetch(url);
      return await response.json();
    } catch (error) {
      return { success: false, error: error.message };
    }
  },
  getTicket: async (ticketId) => {
    try {
      const response = await fetch(`${API_URL}/api/tickets/${ticketId}`);
      return await response.json();
    } catch (error) {
      return { success: false, error: error.message };
    }
  },
  getTicketPosition: async (ticketId) => {
    try {
      const response = await fetch(`${API_URL}/api/tickets/${ticketId}/position`);
      return await response.json();
    } catch (error) {
      return { success: false, error: error.message };
    }
  },
  getAllCounters: async () => {
    try {
      const response = await fetch(`${API_URL}/api/counters`);
      return await response.json();
    } catch (error) {
      return { success: false, error: error.message, counters: [] };
    }
  },
  cancelTicket: async (ticketId, reason = '') => {
    try {
      const token = getToken();
      const response = await fetch(`${API_URL}/api/tickets/${ticketId}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': token ? `Bearer ${token}` : '' },
        body: JSON.stringify({ reason })
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: error.message };
    }
  },
  getQueueStats: async (serviceCode = null) => {
    try {
      const url = serviceCode ? `${API_URL}/api/queue/stats?service_code=${serviceCode}` : `${API_URL}/api/queue/stats`;
      const response = await fetch(url);
      return await response.json();
    } catch (error) {
      return { success: false, error: error.message };
    }
  },
  getEmployeeDashboard: async () => {
    try {
      const token = getToken();
      const response = await fetch(`${API_URL}/api/employee/dashboard`, {
        headers: { 'Authorization': token ? `Bearer ${token}` : '' }
      });
      return await response.json();
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
};

export default ticketService;