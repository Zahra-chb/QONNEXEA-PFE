// frontend/src/pages/EmployeeDashboard.jsx

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { API_URL, SOCKET_URL } from '../config';
import agbLogo from '../assets/agb-logo.png';
import './EmployeeDashboard.css';
 
const getServiceFullName = (code) => {
  const names = {
    'A': 'Account Opening',
    'W': 'Withdrawal',
    'D': 'Deposit',
    'L': 'Loan',
    'C': 'Complaint',
    'XCH': 'Currency Exchange'
  };
  return names[code] || code;
};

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
  const [servingTime, setServingTime] = useState(0);
  const [totalServed, setTotalServed] = useState(0);
  const [performanceStatus, setPerformanceStatus] = useState('Excellent');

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

  // Timer for serving time
  useEffect(() => {
    let interval;
    if (currentTicket && currentTicket.status === 'serving' && currentTicket.serving_started_at) {
      const startTime = new Date(currentTicket.serving_started_at);
      interval = setInterval(() => {
        const now = new Date();
        const diffSeconds = Math.floor((now - startTime) / 1000);
        setServingTime(diffSeconds);
      }, 1000);
    } else {
      setServingTime(0);
    }
    return () => clearInterval(interval);
  }, [currentTicket]);

  const formatServingTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const loadQueueStatus = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/tickets/queue`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      
      if (data.success && data.data) {
        setQueueCount(data.data.total_waiting || 0);
        const tickets = (data.data.next_tickets || []).map((ticket, index) => ({
          id: ticket.id || `ticket-${index}`,
          number: ticket.number,
          service: ticket.service,
          is_vip: ticket.is_vip || false,
          ticket_type: ticket.ticket_type || 'virtual',
          created_at: ticket.waiting_since || new Date().toISOString(),
          status: ticket.status || 'waiting'
        }));
        setQueueList(tickets);
        
        // Calculate total served (completed tickets today)
        const allTicketsResponse = await fetch(`${API_URL}/api/tickets?limit=100`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const allTicketsData = await allTicketsResponse.json();
        if (allTicketsData.success) {
          const today = new Date().toISOString().split('T')[0];
          const completedToday = allTicketsData.tickets.filter(t => 
            t.status === 'completed' && t.completed_at?.split('T')[0] === today
          ).length;
          setTotalServed(completedToday);
          
          // Calculate performance status
          const completionRate = (completedToday / (allTicketsData.tickets.length || 1)) * 100;
          if (completionRate > 80) setPerformanceStatus('Excellent');
          else if (completionRate > 60) setPerformanceStatus('Good');
          else if (completionRate > 40) setPerformanceStatus('Average');
          else setPerformanceStatus('Needs Improvement');
        }
      }
    } catch (error) {
      console.error('Error loading queue:', error);
    }
  }, []);

  const loadEmployeeCounter = useCallback(async () => {
    if (!employee) return;
    
    setCounterLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/counters`);
      const data = await response.json();
      
      if (data.success && data.counters) {
        const employeeCounter = data.counters.find(
          c => c.employee_id === employee.id
        );
        
        if (employeeCounter) {
          setCounter(employeeCounter);
          if (employeeCounter.current_ticket_id) {
            const ticketResponse = await fetch(`${API_URL}/api/tickets/${employeeCounter.current_ticket_id}`);
            const ticketData = await ticketResponse.json();
            if (ticketData.success && ticketData.ticket) {
              setCurrentTicket(ticketData.ticket);
            }
          }
        } else {
          const defaultCounter = data.counters.find(c => c.number === 1);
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
// WebSocket connection for real-time updates
useEffect(() => {
  const newSocket = io(SOCKET_URL, {
    transports: ['websocket', 'polling'],
    withCredentials: true
  });

  newSocket.on('connect', () => {
    console.log('🟢 WebSocket connected');
    setConnected(true);
    loadQueueStatus();
    loadEmployeeCounter();
  });

  newSocket.on('disconnect', () => {
    console.log('🔴 WebSocket disconnected');
    setConnected(false);
  });

  // Listen for all ticket events
  newSocket.on('ticket_created', () => {
    console.log('📢 New ticket created - refreshing...');
    loadQueueStatus();
  });

  newSocket.on('ticket_called', () => {
    console.log('📢 Ticket called - refreshing...');
    loadQueueStatus();
    loadEmployeeCounter();
  });

  newSocket.on('ticket_completed', () => {
    console.log('📢 Ticket completed - refreshing...');
    loadQueueStatus();
    loadEmployeeCounter();
  });

  newSocket.on('ticket_update', () => {
    console.log('📢 Ticket update - refreshing...');
    loadQueueStatus();
  });

  newSocket.on('counter_update', () => {
    console.log('📢 Counter update - refreshing...');
    loadEmployeeCounter();
  });

  newSocket.on('stats_update', () => {
    console.log('📢 Stats update - refreshing...');
    loadQueueStatus();
  });

  return () => {
    newSocket.disconnect();
  };
}, [loadQueueStatus, loadEmployeeCounter]);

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
      const response = await fetch(`${API_URL}/api/employee/start-serving`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ticketId: currentTicket.id })
      });
      
      const data = await response.json();
      
      if (data && data.success) {
        setCurrentTicket(prev => ({ ...prev, status: 'serving', serving_started_at: new Date().toISOString() }));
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
    const response = await fetch(`${API_URL}/api/employee/complete`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ ticketId: currentTicket.id })
    });
    
    const data = await response.json();
    
    if (data && data.success) {
      // ✅ AJOUTE CETTE LIGNE ICI - Sauvegarde le ticket complété
      localStorage.setItem('completedTicket', JSON.stringify({
        id: currentTicket.id,
        number: currentTicket.number,
        service: currentTicket.service,
        completed_at: new Date().toISOString()
      }));
      
      setCurrentTicket(null);
      setServingTime(0);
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

  const getTicketTypeBadge = (type) => {
    if (type === 'physical') {
      return <span className="type-badge physical">🏧 PHYSICAL</span>;
    }
    return <span className="type-badge virtual">📱 VIRTUAL</span>;
  };

  const formatWaitTime = (dateString) => {
    if (!dateString) return 'Just now';
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffMs = now - date;
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);
      
      if (diffDays > 0) return `${diffDays}d ${diffHours % 24}h`;
      if (diffHours > 0) return `${diffHours}h ${diffMins % 60}m`;
      if (diffMins > 0) return `${diffMins}m`;
      return 'Just now';
    } catch {
      return 'Just now';
    }
  };

  if (!employee) {
    return <div>Loading...</div>;
  }

  return (
    <div className="employee-dashboard">
      {/* Header with Logo */}
      <div className="dashboard-header">
        <div className="header-left">
          <div className="logo-container">
            <img src={agbLogo} alt="AGB" className="logo-agb-img" />
            <div className="logo-qonnexa-container">
              <h1 className="logo-qonnexa">QONNEXA</h1>
              <p className="logo-tagline">SMART QUEUE MANAGEMENT SYSTEM</p>
            </div>
          </div>
          <button onClick={handleLogout} className="logout-btn">← Logout</button>
        </div>
        
        <div className="header-right">
          <div className="employee-info">
            <h1>Welcome, {employee.first_name} {employee.last_name}</h1>
            <div className="counter-info">
              <span className="counter-badge">
                {counterLoading ? 'Loading...' : counter ? `Counter #${counter.number}` : 'No counter assigned'}
              </span>
              <span className={`connection-status ${connected ? 'connected' : 'disconnected'}`}>
                {connected ? '● LIVE' : '○ OFFLINE'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      <div className="dashboard-content">
        {/* Left Column - Current Serving */}
        <div className="current-ticket-section">
          <h2>Current Serving</h2>
          {currentTicket ? (
            <div className="current-ticket-card">
              <div className="ticket-number-large">{currentTicket.number}</div>
              <div className="serving-time">
                <span className="serving-label">Serving Time</span>
                <span className="serving-value">{formatServingTime(servingTime)}</span>
              </div>
              <div className="ticket-details">
                <div className="detail-row">
                  <span className="detail-label">Service:</span>
                  <span className="detail-value">{getServiceFullName(currentTicket.service) || 'Service'}</span>
                </div>
                <div className="detail-row">
                  <span className="detail-label">Status:</span>
                  <span className={`status-badge status-${currentTicket.status}`}>
                    {currentTicket.status?.toUpperCase() || 'WAITING'}
                  </span>
                </div>
                {currentTicket.is_vip && (
                  <div className="detail-row">
                    <span className="detail-label">VIP:</span>
                    <span className="vip-badge">⭐ VIP Client</span>
                  </div>
                )}
              </div>
              <div className="ticket-actions">
                {currentTicket.status === 'called' && (
                  <button className="btn-start" onClick={handleStartServing} disabled={loading}>
                    ▶ Start
                  </button>
                )}
                {currentTicket.status === 'serving' && (
                  <button className="btn-complete" onClick={handleComplete} disabled={loading}>
                    ✓ Complete
                  </button>
                )}
                <button className="btn-miss" onClick={handleMissedTicket} disabled={loading}>
                  ⏰ Miss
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

        {/* Right Column - Queue List */}
        <div className="queue-list-section">
          <div className="queue-header">
            <h3>Queue List ({queueCount} waiting)</h3>
            <button onClick={loadQueueStatus} className="refresh-btn">🔄 Refresh</button>
          </div>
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
                      <td className="position-cell">{index + 1}</td>
<td className="ticket-cell">{ticket.number}</td>
<td><span className="service-badge">{getServiceFullName(ticket.service)}</span></td>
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

      {/* Bottom Stats Bar */}
      <div className="stats-footer">
        <div className="stat-item">
          <span className="stat-label">Total Served Tokens</span>
          <span className="stat-value">{totalServed}</span>
        </div>
        <div className="stat-item">
          <span className="stat-label">Performance Status</span>
          <span className={`stat-value performance-${performanceStatus.toLowerCase()}`}>{performanceStatus}</span>
        </div>
      </div>
    </div>
  );
};

export default EmployeeDashboard;