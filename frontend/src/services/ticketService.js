// frontend/src/services/ticketService.js

// Helper function to get the correct backend URL dynamically
const getBackendUrl = () => {
  const hostname = window.location.hostname;
  // If accessing via localhost, use localhost
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:5000';
  }
  // Otherwise use the same IP that was used to access the frontend
  return `http://${hostname}:5000`;
};

// Helper function to get token
const getToken = () => {
  return localStorage.getItem('auth_token') || localStorage.getItem('token') || '';
};

const ticketService = {
  // Get all services
  getServices: async () => {
    try {
      const backendUrl = getBackendUrl();
      const response = await fetch(`${backendUrl}/api/services`);
      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, error: error.message, services: [] };
    }
  },

  // Create normal ticket
  createNormalTicket: async (serviceCode, customerName = 'Customer', ticketType = 'virtual') => {
    try {
      const backendUrl = getBackendUrl();
      const response = await fetch(`${backendUrl}/api/tickets/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          serviceCode,
          customerName,
          ticketType
        })
      });
      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // Create VIP ticket
  createVIPTicket: async (serviceCode, vipCode, customerName = 'VIP Client') => {
    try {
      const token = getToken();
      const backendUrl = getBackendUrl();
      const response = await fetch(`${backendUrl}/api/tickets/vip/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          service_code: serviceCode,
          vip_code: vipCode,
          customer_name: customerName
        })
      });
      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // Book VIP appointment
  bookVIPAppointment: async (serviceCode, appointmentTime, vipCode, reason = '') => {
    try {
      const token = getToken();
      const backendUrl = getBackendUrl();
      const response = await fetch(`${backendUrl}/api/tickets/vip-appointment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          serviceCode,
          appointmentTime,
          vipCode,
          reason
        })
      });
      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // Get queue status
  getQueueStatus: async (serviceCode = null) => {
    try {
      const backendUrl = getBackendUrl();
      const url = serviceCode ? `/api/tickets/queue?serviceCode=${serviceCode}` : '/api/tickets/queue';
      const response = await fetch(`${backendUrl}${url}`);
      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // Get ticket by ID
  getTicket: async (ticketId) => {
    try {
      const backendUrl = getBackendUrl();
      const response = await fetch(`${backendUrl}/api/tickets/${ticketId}`);
      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // Get ticket position
  getTicketPosition: async (ticketId) => {
    try {
      const backendUrl = getBackendUrl();
      const response = await fetch(`${backendUrl}/api/tickets/${ticketId}/position`);
      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // Cancel ticket
  cancelTicket: async (ticketId, reason = '') => {
    try {
      const token = getToken();
      const backendUrl = getBackendUrl();
      const response = await fetch(`${backendUrl}/api/tickets/${ticketId}/cancel`, {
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
      return { success: false, error: error.message };
    }
  },

  // Get all tickets (admin)
  getAllTickets: async (status = null, limit = 50) => {
    try {
      const token = getToken();
      const backendUrl = getBackendUrl();
      const url = status ? `/api/tickets?status=${status}&limit=${limit}` : `/api/tickets?limit=${limit}`;
      const response = await fetch(`${backendUrl}${url}`, {
        headers: {
          'Authorization': token ? `Bearer ${token}` : ''
        }
      });
      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // Get queue statistics
  getQueueStats: async (serviceCode = null) => {
    try {
      const backendUrl = getBackendUrl();
      const url = serviceCode ? `/api/queue/stats?service_code=${serviceCode}` : '/api/queue/stats';
      const response = await fetch(`${backendUrl}${url}`);
      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // Call next ticket (employee)
  callNextTicket: async (counterId) => {
    try {
      const token = getToken();
      if (!token) {
        return { success: false, error: 'No authentication token' };
      }
      
      const backendUrl = getBackendUrl();
      const response = await fetch(`${backendUrl}/api/employee/call-next`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ counterId })
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // Complete ticket (employee)
  completeTicket: async (ticketId) => {
    try {
      const token = getToken();
      const backendUrl = getBackendUrl();
      const response = await fetch(`${backendUrl}/api/employee/complete`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({ ticketId })
      });
      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // Start serving ticket (employee)
  startServing: async (ticketId) => {
    try {
      const token = getToken();
      if (!token) {
        return { success: false, error: 'No token' };
      }
      
      const backendUrl = getBackendUrl();
      const response = await fetch(`${backendUrl}/api/employee/start-serving`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ticketId })
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // Get employee dashboard
  getEmployeeDashboard: async () => {
    try {
      const token = getToken();
      const backendUrl = getBackendUrl();
      const response = await fetch(`${backendUrl}/api/employee/dashboard`, {
        headers: {
          'Authorization': token ? `Bearer ${token}` : ''
        }
      });
      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // Get current ticket for counter
  getCurrentTicket: async (counterId) => {
    try {
      const token = getToken();
      const backendUrl = getBackendUrl();
      const response = await fetch(`${backendUrl}/api/employee/ticket/current?counterId=${counterId}`, {
        headers: {
          'Authorization': token ? `Bearer ${token}` : ''
        }
      });
      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // Get employee counter
  getEmployeeCounter: async (employeeId) => {
    try {
      const token = getToken();
      const backendUrl = getBackendUrl();
      const response = await fetch(`${backendUrl}/api/employee/counter/${employeeId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        }
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // Transfer ticket (admin)
  transferTicket: async (ticketId, newServiceCode, reason = '') => {
    try {
      const token = getToken();
      const backendUrl = getBackendUrl();
      const response = await fetch(`${backendUrl}/api/tickets/transfer`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          ticketId,
          newServiceCode,
          reason
        })
      });
      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // Add this function to get all counters
  getAllCounters: async () => {
    try {
      const backendUrl = getBackendUrl();
      const response = await fetch(`${backendUrl}/api/counters`);
      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, error: error.message, counters: [] };
    }
  },
  
  // Prioritize ticket (admin)
  prioritizeTicket: async (ticketId, priority, reason = '') => {
    try {
      const token = getToken();
      const backendUrl = getBackendUrl();
      const response = await fetch(`${backendUrl}/api/priority/prioritize/${ticketId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': token ? `Bearer ${token}` : ''
        },
        body: JSON.stringify({
          priority,
          reason
        })
      });
      const data = await response.json();
      return data;
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
};

export default ticketService;