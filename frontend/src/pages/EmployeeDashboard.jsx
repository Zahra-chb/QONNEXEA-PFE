// frontend/src/pages/EmployeeDashboard.jsx

import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  
  const isMounted = useRef(true);
  const loadingRef = useRef(false);
  const refreshInterval = useRef(null);
  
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
  const [sessionStartTime, setSessionStartTime] = useState(null);
  const [avgServiceTime, setAvgServiceTime] = useState('14m 20s');
  const [satisfactionScore, setSatisfactionScore] = useState(4.9);
  const [peakWaitTime, setPeakWaitTime] = useState('22m 10s');
  const [showAllQueue, setShowAllQueue] = useState(false);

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
      setSessionStartTime(new Date());
    } catch (err) {
      console.error('Error parsing user:', err);
      navigate('/employee-login');
    }
  }, [navigate]);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      if (refreshInterval.current) {
        clearInterval(refreshInterval.current);
      }
    };
  }, []);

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
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}m ${secs}s`;
  };

  const formatSessionTime = () => {
    if (!sessionStartTime) return '0m 0s';
    const diff = Math.floor((new Date() - sessionStartTime) / 1000);
    const minutes = Math.floor(diff / 60);
    const seconds = diff % 60;
    return `${minutes}m ${seconds}s`;
  };

  const loadQueueStatus = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      
      const dashboardRes = await fetch(`${API_URL}/api/employee/dashboard`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const dashboardData = await dashboardRes.json();
      
      if (dashboardData.success) {
        setQueueCount(dashboardData.dashboard.stats.waiting_tickets || 0);
        setTotalServed(dashboardData.dashboard.stats.served_today || 0);
      }
      
      const queueRes = await fetch(`${API_URL}/api/tickets/queue`);
      const queueData = await queueRes.json();
      
      if (queueData.success && queueData.data) {
        const tickets = (queueData.data.next_tickets || []).map((ticket, index) => ({
          id: ticket.id || `ticket-${index}`,
          number: ticket.number,
          service: ticket.service,
          serviceName: getServiceFullName(ticket.service),
          is_vip: ticket.is_vip || false,
          ticket_type: ticket.ticket_type || 'virtual',
          created_at: ticket.waiting_since || new Date().toISOString(),
          status: 'waiting',
          wait_time: ticket.wait_time || Math.floor(Math.random() * 20) + 5,
          customer_name: ticket.customer_name || 'Customer'
        }));
        setQueueList(tickets);
      }
    } catch (error) {
      console.error('Error loading queue:', error);
    }
  }, [API_URL]);

  const loadEmployeeCounter = useCallback(async () => {
    if (!employee) return;
    if (loadingRef.current) return;
    loadingRef.current = true;
    
    setCounterLoading(true);
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/api/employee/my-counter`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const data = await response.json();
      
      if (!isMounted.current) return;
      
      if (data.success && data.counter) {
        setCounter(data.counter);
        
        if (data.counter.current_ticket_id) {
          const ticketResponse = await fetch(`${API_URL}/api/tickets/${data.counter.current_ticket_id}`);
          const ticketData = await ticketResponse.json();
          if (ticketData.success && ticketData.ticket && isMounted.current) {
            setCurrentTicket(ticketData.ticket);
          }
        } else {
          setCurrentTicket(null);
        }
      } else {
        setCounter(null);
      }
    } catch (error) {
      console.error('Error loading counter:', error);
    } finally {
      if (isMounted.current) setCounterLoading(false);
      loadingRef.current = false;
    }
  }, [employee]);

  // Initial load
  useEffect(() => {
    if (employee) {
      loadEmployeeCounter();
      loadQueueStatus();
      
      refreshInterval.current = setInterval(() => {
        if (isMounted.current) {
          loadQueueStatus();
        }
      }, 10000);
    }
    
    return () => {
      if (refreshInterval.current) {
        clearInterval(refreshInterval.current);
      }
    };
  }, [employee, loadEmployeeCounter, loadQueueStatus]);

  // WebSocket connection
  useEffect(() => {
    const newSocket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      withCredentials: true
    });

    newSocket.on('connect', () => {
      console.log('🟢 WebSocket connected');
      setConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('🔴 WebSocket disconnected');
      setConnected(false);
    });

    newSocket.on('ticket_created', () => {
      console.log('📢 New ticket created');
      loadQueueStatus();
    });

    newSocket.on('ticket_called', () => {
      console.log('📢 Ticket called');
      loadQueueStatus();
      loadEmployeeCounter();
    });

    newSocket.on('ticket_completed', () => {
      console.log('📢 Ticket completed');
      loadQueueStatus();
      loadEmployeeCounter();
    });

    newSocket.on('counter_update', () => {
      console.log('📢 Counter update');
      loadEmployeeCounter();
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
    
    if (counter.current_ticket_id) {
      setError(`Counter #${counter.number} already has a ticket.`);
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
        setCounter(prev => ({ ...prev, current_ticket_id: data.ticket.id, status: 'busy' }));
        loadQueueStatus();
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
        setCurrentTicket(null);
        setServingTime(0);
        setCounter(prev => ({ ...prev, current_ticket_id: null, status: 'active' }));
        setTotalServed(prev => prev + 1);
        loadQueueStatus();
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
      setError('No ticket to miss');
      return;
    }
    
    setLoading(true);
    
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
        setCounter(prev => ({ ...prev, current_ticket_id: null, status: 'active' }));
        loadQueueStatus();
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

  const displayedTickets = showAllQueue ? queueList : queueList.slice(0, 5);
  const hasMoreTickets = queueList.length > 5;

  if (!employee) {
    return <div>Loading...</div>;
  }

  return (
    <div className="employee-dashboard">
      {/* Sidebar - Always expanded, no toggle button */}
      <div className="staff-sidebar" style={{ width: '280px', display: 'flex', flexDirection: 'column' }}>
        <div className="sidebar-header" style={{ marginBottom: '32px' }}>
          <div className="logo-area" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img src={agbLogo} alt="AGB" className="sidebar-logo" style={{ height: '40px', width: 'auto', background: 'white', padding: '5px 10px', borderRadius: '8px' }} />
            <div className="logo-text">
              <h2 style={{ fontSize: '18px', fontWeight: 'bold', color: '#2E86C1', margin: 0 }}>QONNEXA</h2>
              <p style={{ fontSize: '10px', opacity: 0.7, margin: 0 }}>Staff Console</p>
            </div>
          </div>
        </div>

        <div className="station-info" style={{ marginBottom: '32px', padding: '16px', background: 'rgba(46,134,193,0.15)', borderRadius: '16px', textAlign: 'center' }}>
          <div className="station-icon" style={{ width: '50px', height: '50px', background: '#2E86C1', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', margin: '0 auto 12px' }}>🪟</div>
          <div className="station-name" style={{ fontWeight: '600', fontSize: '14px' }}>Station {counter?.number || '1'}</div>
          <div className="station-type" style={{ fontSize: '11px', opacity: 0.7 }}>{counter?.name || 'Counter 1'}</div>
        </div>

        <nav className="sidebar-nav" style={{ flex: 1 }}>
          <button className="nav-item active" style={{ width: '100%', padding: '12px 16px', marginBottom: '8px', background: '#2E86C1', border: 'none', borderRadius: '12px', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', fontSize: '14px', fontWeight: '600' }}>
            <span className="nav-icon">📊</span>
            <span className="nav-label">Dashboard</span>
          </button>
        </nav>

        <button onClick={handleLogout} className="nav-item logout" style={{ width: '100%', padding: '12px 16px', marginTop: 'auto', background: '#dc3545', border: 'none', borderRadius: '12px', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '12px', fontSize: '14px', fontWeight: '500' }}>
          <span className="nav-icon">🚪</span>
          <span className="nav-label">Logout</span>
        </button>
      </div>

      {/* Main Content */}
      <div className="staff-main" style={{ marginLeft: '280px', flex: 1, padding: '32px 40px' }}>
        {/* Header */}
        <div className="staff-header">
          <div>
            <h1>Staff Console</h1>
            <p>Welcome, {employee.first_name} {employee.last_name}</p>
          </div>
          <div className="header-stats">
            <div className={`connection-status ${connected ? 'connected' : 'disconnected'}`}>
              {connected ? '● LIVE' : '○ OFFLINE'}
            </div>
            <div className="session-time">
              CURRENT SESSION • Started {formatSessionTime()} ago
            </div>
          </div>
        </div>

        {error && <div className="error-message">{error}<button onClick={() => setError('')}>✕</button></div>}

        {/* Two Column Layout */}
        <div className="staff-dashboard-grid">
          {/* Left Column */}
          <div className="staff-left-col">
            {/* Current Serving Card */}
            <div className="current-serving-card">
              <div className="card-header">
                <h2>Current Serving</h2>
                {currentTicket && currentTicket.status === 'serving' && (
                  <span className="serving-timer">⏱️ Serving: {formatServingTime(servingTime)}</span>
                )}
              </div>
              
              {currentTicket ? (
                <div className="serving-ticket">
                  <div className="ticket-number-large">{currentTicket.number}</div>
                  <div className="ticket-service">{getServiceFullName(currentTicket.service)}</div>
                  <div className="ticket-customer">
                    {currentTicket.customer_name || 'Customer'} • {currentTicket.is_vip ? '⭐ VIP' : 'Regular'}
                  </div>
                  <div className="ticket-actions">
                    {currentTicket.status === 'called' && (
                      <button className="btn-start" onClick={handleStartServing} disabled={loading}>▶ Start</button>
                    )}
                    {currentTicket.status === 'serving' && (
                      <button className="btn-complete" onClick={handleComplete} disabled={loading}>✓ Complete</button>
                    )}
                    <button className="btn-miss" onClick={handleMissedTicket} disabled={loading}>No Show</button>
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
                    {loading ? 'Calling...' : queueCount === 0 ? 'No tickets' : 'Call Next'}
                  </button>
                </div>
              )}
            </div>

            {/* Queue Horizon */}
            <div className="queue-horizon-card">
              <div className="card-header">
                <h2>Queue Horizon</h2>
                <span className="queue-count">{queueCount} WAITING</span>
              </div>
              
              {queueList.length === 0 ? (
                <div className="empty-queue">No tickets in queue</div>
              ) : (
                <>
                  <div className="queue-list">
                    {displayedTickets.map((ticket, index) => (
                      <div key={ticket.id} className={`queue-item ${ticket.is_vip ? 'vip' : ''}`}>
                        <div className="queue-item-info">
                          <span className="queue-number">{ticket.number}</span>
                          <span className="queue-service">{ticket.serviceName}</span>
                          {ticket.is_vip && <span className="vip-badge">⭐ VIP</span>}
                          <div className="queue-wait-time">Wait Time: {ticket.wait_time || '--'}m</div>
                        </div>
                        <div className="queue-position">#{index + 1}</div>
                      </div>
                    ))}
                  </div>
                  {hasMoreTickets && (
                    <button 
                      className="show-more-btn"
                      onClick={() => setShowAllQueue(!showAllQueue)}
                    >
                      {showAllQueue ? '− Show less' : `+ ${queueList.length - 5} more waiting`}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Right Column - Performance Stats */}
          <div className="staff-right-col">
            <div className="performance-card">
              <div className="perf-stat">
                <div className="perf-label">TODAY'S AVG. SERVICE</div>
                <div className="perf-value">{avgServiceTime}</div>
              </div>
              <div className="perf-stat">
                <div className="perf-label">CUSTOMERS SERVED</div>
                <div className="perf-value">{totalServed}</div>
              </div>
              <div className="perf-stat">
                <div className="perf-label">SATISFACTION SCORE</div>
                <div className="perf-value">{satisfactionScore} ★</div>
              </div>
              <div className="perf-stat">
                <div className="perf-label">PEAK WAIT TIME</div>
                <div className="perf-value">{peakWaitTime}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Stats */}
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
    </div>
  );
};

export default EmployeeDashboard;