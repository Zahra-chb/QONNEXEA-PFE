// frontend/src/services/ticketService.js

// ⚠️ IMPORTANT: Utilise la même IP que dans config.js
const API_URL = 'http://10.70.106.243:5000';

const getToken = () => {
  return localStorage.getItem('auth_token') || localStorage.getItem('token') || '';
};

const ticketService = {
  // Get all services
  getServices: async () => {
    try {
      console.log('📡 Fetching services from:', `${API_URL}/api/services`);
      const response = await fetch(`${API_URL}/api/services`);
      const data = await response.json();
      console.log('✅ Services received:', data);
      return data;
    } catch (error) {
      console.error('❌ Error fetching services:', error);
      return { success: false, error: error.message, services: [] };
    }
  },

  // Create normal ticket
  createNormalTicket: async (serviceCode, customerName = 'Customer', ticketType = 'virtual') => {
    try {
      console.log('📡 Creating ticket for service:', serviceCode);
      const response = await fetch(`${API_URL}/api/tickets/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serviceCode, customerName, ticketType })
      });
      const data = await response.json();
      console.log('✅ Ticket created:', data);
      return data;
    } catch (error) {
      console.error('❌ Error creating ticket:', error);
      return { success: false, error: error.message };
    }
  },

  // Get queue status
  getQueueStatus: async (serviceCode = null) => {
    try {
      const url = serviceCode 
        ? `${API_URL}/api/tickets/queue?serviceCode=${serviceCode}` 
        : `${API_URL}/api/tickets/queue`;
      const response = await fetch(url);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ Error fetching queue status:', error);
      return { success: false, error: error.message };
    }
  },

  // Get ticket by ID
  getTicket: async (ticketId) => {
    try {
      const response = await fetch(`${API_URL}/api/tickets/${ticketId}`);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ Error fetching ticket:', error);
      return { success: false, error: error.message };
    }
  },

  // Get ticket position
  getTicketPosition: async (ticketId) => {
    try {
      const response = await fetch(`${API_URL}/api/tickets/${ticketId}/position`);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ Error fetching ticket position:', error);
      return { success: false, error: error.message };
    }
  },

  // Get all counters
  getAllCounters: async () => {
    try {
      const response = await fetch(`${API_URL}/api/counters`);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ Error fetching counters:', error);
      return { success: false, error: error.message, counters: [] };
    }
  },

  // Cancel ticket
  cancelTicket: async (ticketId, reason = '') => {
    try {
      const token = getToken();
      const response = await fetch(`${API_URL}/api/tickets/${ticketId}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({ reason })
      });
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ Error cancelling ticket:', error);
      return { success: false, error: error.message };
    }
  },

  // Get queue statistics
  getQueueStats: async (serviceCode = null) => {
    try {
      const url = serviceCode 
        ? `${API_URL}/api/queue/stats?service_code=${serviceCode}` 
        : `${API_URL}/api/queue/stats`;
      const response = await fetch(url);
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ Error fetching queue stats:', error);
      return { success: false, error: error.message };
    }
  },

  // Get employee dashboard
  getEmployeeDashboard: async () => {
    try {
      const token = getToken();
      const response = await fetch(`${API_URL}/api/employee/dashboard`, {
        headers: { 'Authorization': token ? `Bearer ${token}` : '' }
      });
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('❌ Error fetching employee dashboard:', error);
      return { success: false, error: error.message };
    }
  }
};

export default ticketService;