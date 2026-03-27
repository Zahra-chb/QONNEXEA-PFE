// frontend/src/pages/EmployeeDashboard.jsx

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { API_URL, SOCKET_URL } from '../config'; // ← AND this line (duplicate!)
import ticketService from '../services/ticketService';
import './EmployeeDashboard.css';

const EmployeeDashboard = () => {
  const navigate = useNavigate();
  
  const [employee, setEmployee] = useState(null);
  const [currentTicket, setCurrentTicket] = useState(null);
  const [queueList, setQueueList] = useState([]);
  const [queueCount, setQueueCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [counter, setCounter] = useState(null);
  const [counterLoading, setCounterLoading] = useState(true);
  const [connected, setConnected] = useState(false);

  // Load employee from localStorage
  useEffect(() => {
    const userStr = localStorage.getItem('user');
    if (!userStr) {
      navigate('/employee-login');
      return;
    }
    
    try {
      const user = JSON.parse(userStr);
      if (user.role !== 'employee') {
        navigate('/employee-login');
        return;
      }
      setEmployee(user);
    } catch (err) {
      console.error('Error parsing user:', err);
      navigate('/employee-login');
    }
  }, [navigate]);

  const loadQueueStatus = useCallback(async () => {
    try {
      const response = await ticketService.getQueueStatus();
      if (response.success && response.data) {
        setQueueCount(response.data.total_waiting || 0);
        const tickets = (response.data.next_tickets || []).map((ticket, index) => ({
          id: ticket.id || `ticket-${index}`,
          number: ticket.number,
          service: ticket.service,
          is_vip: ticket.is_vip || false,
          ticket_type: ticket.ticket_type || 'virtual',
          created_at: ticket.waiting_since || new Date().toISOString()
        }));
        setQueueList(tickets);
      }
    } catch (error) {
      console.error('Error loading queue:', error);
    }
  }, []);

  const loadEmployeeCounter = useCallback(async () => {
    if (!employee) return;
    
    setCounterLoading(true);
    try {
      const countersResponse = await ticketService.getAllCounters();
      if (countersResponse.success && countersResponse.counters) {
        const employeeCounter = countersResponse.counters.find(
          c => c.employee_id === employee.id
        );
        
        if (employeeCounter) {
          setCounter(employeeCounter);
          // Load current ticket if any
          if (employeeCounter.current_ticket_id) {
            const ticketResponse = await ticketService.getTicket(employeeCounter.current_ticket_id);
            if (ticketResponse.success && ticketResponse.ticket) {
              setCurrentTicket(ticketResponse.ticket);
            }
          }
        } else {
          // Fallback to counter 1 for testing
          const defaultCounter = countersResponse.counters.find(c => c.number === 1);
          if (defaultCounter) setCounter(defaultCounter);
        }
      }
    } catch (error) {
      console.error('Error loading counter:', error);
    } finally {
      setCounterLoading(false);
      loadQueueStatus();
    }
  }, [employee, loadQueueStatus]);

  useEffect(() => {
    if (employee) {
      loadEmployeeCounter();
    }
  }, [employee, loadEmployeeCounter]);

// WebSocket connection
useEffect(() => {
  // DELETE THIS LINE: const API_URL = 'http://10.197.202.243:5000';
  const newSocket = io(SOCKET_URL, {
    transports: ['websocket', 'polling'],
    withCredentials: true
  });

  newSocket.on('connect', () => {
    setConnected(true);
    loadQueueStatus();
  });

  newSocket.on('disconnect', () => {
    setConnected(false);
  });

  newSocket.on('ticket-update', () => loadQueueStatus());
  newSocket.on('ticket_called', () => loadQueueStatus());

  return () => newSocket.disconnect();
}, [loadQueueStatus]);
 
  const handleCallNext = async () => {
    if (!counter) {
      setError('No counter assigned');
      return;
    }
    
    if (queueCount === 0) {
      setError('No tickets in queue');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/employee/call-next`, {
      method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ counterId: counter.id })
      });
      
      const data = await response.json();
      
      if (data && data.success && data.ticket) {
        setCurrentTicket(data.ticket);
        await loadQueueStatus();
      } else {
        setError(data?.message || data?.error || 'Failed to call ticket');
      }
    } catch (err) {
      console.error('Error calling ticket:', err);
      setError('Error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

const handleStartServing = async () => {
  if (!currentTicket) {
    setError('No ticket to serve');
    return;
  }
  
  setLoading(true);
  setError('');
  
  try {
    const token = localStorage.getItem('token');
    console.log('Starting to serve ticket:', currentTicket.id);
    
    const response = await fetch(`${API_URL}/api/employee/start-serving`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ ticketId: currentTicket.id })
    });
    
    const data = await response.json();
    console.log('Start serving response:', data);
    
    if (data && data.success) {
      setCurrentTicket(prev => ({ ...prev, status: 'serving' }));
      await loadQueueStatus();
    } else {
      setError(data?.error || 'Failed to start serving');
    }
  } catch (err) {
    console.error('Start serving error:', err);
    setError('Error: ' + err.message);
  } finally {
    setLoading(false);
  }
};

const handleComplete = async () => {
  if (!currentTicket) {
    setError('No ticket to complete');
    return;
  }
  
  setLoading(true);
  setError('');
  
  try {
    const token = localStorage.getItem('token');
    console.log('Completing ticket:', currentTicket.id);
    
    const response = await fetch(`${API_URL}/api/employee/complete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ ticketId: currentTicket.id })
    });
    
    const data = await response.json();
    console.log('Complete response:', data);
    
    if (data && data.success) {
      setCurrentTicket(null);
      await loadQueueStatus();
    } else {
      setError(data?.error || 'Failed to complete ticket');
    }
  } catch (err) {
    console.error('Complete error:', err);
    setError('Error: ' + err.message);
  } finally {
    setLoading(false);
  }
};
  
  const handleMissedTicket = async () => {
  if (!currentTicket) {
    setError('No ticket to mark as missed');
    return;
  }
  
  setLoading(true);
  setError('');
  
  try {
    const token = localStorage.getItem('token');
    // CHANGE THIS LINE:
    const response = await fetch(`${API_URL}/api/tickets/${currentTicket.id}/cancel`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ reason: 'Client did not show' })
    });
    
    const data = await response.json();
    
    if (data && data.success) {
      setCurrentTicket(null);
      await loadQueueStatus();
    } else {
      setError(data?.error || 'Failed to mark ticket as missed');
    }
  } catch (err) {
    console.error('Missed error:', err);
    setError('Error: ' + err.message);
  } finally {
    setLoading(false);
  }
};

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    navigate('/employee-login');
  };

  const getStatusColor = (status) => {
    if (!status) return '#6c757d';
    switch(status.toLowerCase()) {
      case 'waiting': return '#ffc107';
      case 'called': return '#17a2b8';
      case 'serving': return '#28a745';
      case 'completed': return '#6c757d';
      default: return '#6c757d';
    }
  };

  const formatWaitTime = (dateString) => {
    if (!dateString) return 'Just now';
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMinutes = Math.floor((now - date) / 60000);
      if (diffMinutes < 1) return '< 1 min';
      if (diffMinutes < 60) return `${diffMinutes} min`;
      return `${Math.floor(diffMinutes / 60)}h ${diffMinutes % 60}m`;
    } catch {
      return 'Just now';
    }
  };

  const getTicketTypeBadge = (type) => {
    if (type === 'physical') {
      return <span className="type-badge physical">🏧 PHYSICAL</span>;
    }
    return <span className="type-badge virtual">📱 VIRTUAL</span>;
  };

  if (!employee) {
    return <div>Loading...</div>;
  }

  return (
    <div className="employee-dashboard">
      <div className="dashboard-header">
        <div className="header-left">
          <div className="logo-container">
            <h2 className="logo-qonnexa">QONNEXA</h2>
            <span className="logo-tagline">SMART QUEUE MANAGEMENT SYSTEM</span>
          </div>
          <button onClick={handleLogout} className="logout-btn">← Logout</button>
          <button onClick={loadQueueStatus} className="refresh-btn">🔄 Refresh Queue</button>
        </div>
        
        <div className="header-right">
          <div className="employee-info">
            <h1>Welcome, {employee.first_name} {employee.last_name}</h1>
            <div className="counter-badge-container">
              <span className="counter-badge">
                {counterLoading ? 'Loading counter...' : counter ? `Counter #${counter.number}` : 'No counter assigned'}
              </span>
              {counter && (
                <span className={`counter-status ${counter.status === 'active' ? 'active' : counter.status === 'busy' ? 'busy' : 'inactive'}`}>
                  {counter.status?.toUpperCase()}
                </span>
              )}
            </div>
          </div>
          <div className="header-right-icons">
            <div className={`connection-status ${connected ? 'connected' : 'disconnected'}`}>
              {connected ? '● LIVE' : '○ OFFLINE'}
            </div>
            <div className="queue-badge">{queueCount} in queue</div>
          </div>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="dashboard-content">
        <div className="current-ticket-section">
          <h2>Current Ticket</h2>
          {currentTicket ? (
            <div className="current-ticket-card">
              <div className="ticket-header">
                <span className="ticket-number">{currentTicket.number}</span>
                <span className="ticket-service">{currentTicket.service || 'Service'}</span>
              </div>
              <div className="ticket-status" style={{ backgroundColor: getStatusColor(currentTicket.status) }}>
                {(currentTicket.status || 'CALLED')?.toUpperCase()}
              </div>
              <div className="ticket-details">
                <p><strong>Customer:</strong> {currentTicket.customer_name || 'Customer'}</p>
                {currentTicket.is_vip && <p><strong>VIP Client</strong> ⭐</p>}
              </div>
              <div className="ticket-actions">
                <button 
                  className="btn-start" 
                  onClick={handleStartServing} 
                  disabled={loading}
                >
                  {loading ? 'Starting...' : '▶ Start Serving'}
                </button>
                
                <button 
                  className="btn-complete" 
                  onClick={handleComplete} 
                  disabled={loading}
                >
                  {loading ? 'Completing...' : '✓ Complete'}
                </button>
                
                <button 
                  className="btn-miss" 
                  onClick={handleMissedTicket} 
                  disabled={loading}
                >
                  {loading ? 'Processing...' : '⏰ Missed / No Show'}
                </button>
              </div>
            </div>
          ) : (
            <div className="no-ticket">
              <p>No ticket being served</p>
              <button 
                className="btn-call-next" 
                onClick={handleCallNext} 
                disabled={loading || queueCount === 0 || !counter || counterLoading}
              >
                {loading ? 'Calling...' : !counter ? 'No counter' : queueCount === 0 ? 'No tickets' : '📞 Call Next Ticket'}
              </button>
            </div>
          )}
        </div>

        <div className="queue-list-section">
          <h3>Queue List ({queueCount} waiting)</h3>
          {queueList.length > 0 ? (
            <div className="queue-table-container">
              <table className="queue-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>TICKET</th>
                    <th>SERVICE</th>
                    <th>TYPE</th>
                    <th>VIP</th>
                    <th>WAITING</th>
                  </tr>
                </thead>
                <tbody>
                  {queueList.map((ticket, index) => (
                    <tr key={ticket.id || index} className={index === 0 ? 'next-ticket' : ''}>
                      <td>{index + 1}</td>
                      <td className="ticket-cell">{ticket.number}</td>
                      <td><span className="service-badge">{ticket.service}</span></td>
                      <td>{getTicketTypeBadge(ticket.ticket_type)}</td>
                      <td>{ticket.is_vip ? '⭐ VIP' : '—'}</td>
                      <td className="time-cell">{formatWaitTime(ticket.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="empty-queue">No tickets in queue</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;