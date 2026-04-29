import Navbar from "../common/Navbar";
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { io } from 'socket.io-client';
import ticketService from '../services/ticketService';
import './QueuePage.css';

const getServiceFullName = (code) => {
  if (code === 'A') return 'Account Opening';
  if (code === 'W') return 'Withdrawal';
  if (code === 'D') return 'Deposit';
  if (code === 'L') return 'Loan';
  if (code === 'C') return 'Complaint';
  if (code === 'XCH') return 'Currency Exchange';
  return code;
};

const QueuePage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  const [livePosition, setLivePosition] = useState(null);
  const [queueData, setQueueData] = useState({
    position: 1,
    ahead: 0,
    waitTime: 0,
    ticketNumber: 'Waiting...',
    service: 'Loading...',
    serviceCode: 'A',
    ticketId: null,
    counter: null,
    status: 'waiting'
  });
  const [notifications, setNotifications] = useState([]);
  const [showSatisfactionPrompt, setShowSatisfactionPrompt] = useState(false);
  
  const getStoredTicket = () => {
    if (location.state?.ticket) {
      const ticket = location.state.ticket;
      localStorage.setItem('currentTicket', JSON.stringify(ticket));
      return ticket;
    }
    const savedTicket = localStorage.getItem('currentTicket');
    if (savedTicket) {
      return JSON.parse(savedTicket);
    }
    return null;
  };
  
  const storedTicket = getStoredTicket();
  const hasTicket = !!storedTicket;
  
  const getBaseWaitTime = (code) => {
    const times = {
      'A': 10,
      'W': 5,
      'D': 5,
      'L': 20,
      'C': 10,
      'XCH': 5
    };
    return times[code] || 5;
  };
  
  const calculateWaitTime = (position, code) => {
    const baseTime = getBaseWaitTime(code);
    return position * baseTime;
  };
  
  const serviceCode = storedTicket?.code || storedTicket?.service_code || storedTicket?.service || 'A';
  const serviceName = getServiceFullName(serviceCode);
  const ticketNumber = storedTicket?.number || storedTicket?.ticket_number;
  const ticketId = storedTicket?.id;
  
  useEffect(() => {
    if (!hasTicket) {
      const timer = setTimeout(() => {
        navigate('/create-ticket');
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [hasTicket, navigate]);
  
  useEffect(() => {
    if (storedTicket) {
      const position = storedTicket?.position_in_queue || 1;
      setQueueData({
        position: position,
        ahead: Math.max(0, position - 1),
        waitTime: calculateWaitTime(position, serviceCode),
        ticketNumber: ticketNumber || storedTicket?.number || 'Unknown',
        service: serviceName,
        serviceCode: serviceCode,
        ticketId: storedTicket?.id || ticketId,
        counter: storedTicket?.counter || null,
        status: storedTicket?.status || 'waiting'
      });
    }
  }, [storedTicket, serviceCode, serviceName, ticketNumber, ticketId]);
  
  useEffect(() => {
    const refreshData = async () => {
      if (ticketNumber && ticketNumber !== 'Waiting...' && ticketNumber !== 'Unknown') {
        try {
          const positionResponse = await ticketService.getTicketPosition(ticketNumber);
          if (positionResponse.success) {
            const newPosition = positionResponse.data.position;
            const newAhead = Math.max(0, newPosition - 1);
            const newWaitTime = calculateWaitTime(newPosition, serviceCode);
            
            setLivePosition(newPosition);
            setQueueData(prev => ({
              ...prev,
              position: newPosition,
              ahead: newAhead,
              waitTime: newWaitTime
            }));
          }
        } catch (err) {
          console.error('Error refreshing position:', err);
        }
      }
    };
    
    refreshData();
  }, [location.key]);

  useEffect(() => {
    let interval = null;
    let isMounted = true;
    
    const fetchPosition = async () => {
      if (!isMounted) return;
      
      if (ticketNumber && ticketNumber !== 'Waiting...' && ticketNumber !== 'Unknown') {
        try {
          const ticketResponse = await ticketService.getTicket(ticketNumber);
          if (!isMounted) return;
          
          if (ticketResponse.success && ticketResponse.ticket) {
            const ticket = ticketResponse.ticket;
            
          if (ticket.status === 'completed') {
  setShowSatisfactionPrompt(true);
  localStorage.setItem('completedTicketId', ticket.id);
  localStorage.setItem('completedTicketNumber', ticket.ticket_number);
  localStorage.setItem('completedTicketService', ticket.service);
  
  const completedTicket = {
    id: ticket.id,
    number: ticket.ticket_number,
    service: ticket.service,
    position: 0,
    status: 'completed'
  };
  localStorage.setItem('completedTicketData', JSON.stringify(completedTicket));
  
  localStorage.setItem('completedTicket', JSON.stringify(completedTicket));
  
  setTimeout(() => {
    navigate('/satisfaction', { 
      state: { 
        ticket: completedTicket
      }
    });
  }, 3000);
  return;
}
            
            if (ticket.counter && (ticket.status === 'called' || ticket.status === 'serving')) {
              setQueueData(prev => ({ ...prev, counter: ticket.counter, status: ticket.status }));
            }
            
            const positionResponse = await ticketService.getTicketPosition(ticketNumber);
            if (!isMounted) return;
            
            if (positionResponse.success) {
              const newPosition = positionResponse.data.position;
              const newAhead = Math.max(0, newPosition - 1);
              const newWaitTime = calculateWaitTime(newPosition, serviceCode);
              
              setLivePosition(newPosition);
              
              setQueueData(prev => ({
                ...prev,
                position: newPosition,
                ahead: newAhead,
                waitTime: newWaitTime,
                status: ticket.status,
                counter: ticket.counter || prev.counter
              }));
              
              if (storedTicket) {
                const updatedTicket = { ...storedTicket, position_in_queue: newPosition, status: ticket.status, counter: ticket.counter };
                localStorage.setItem('currentTicket', JSON.stringify(updatedTicket));
              }
            }
          }
        } catch (err) {
          console.error('Error fetching position:', err);
        }
      }
    };
    
    fetchPosition();
    interval = setInterval(fetchPosition, 5000);
    
    return () => {
      isMounted = false;
      if (interval) clearInterval(interval);
    };
  }, [ticketNumber, location.key]);

  // ========== WEBSOCKET FOR REAL-TIME NOTIFICATIONS ==========
  useEffect(() => {
    if (!ticketNumber || ticketNumber === 'Waiting...' || ticketNumber === 'Unknown') {
      return;
    }

    console.log('🔌 Connecting WebSocket for ticket:', ticketNumber);
    
    const socket = io('http://10.70.106.243:5000', {
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      console.log('✅ WebSocket connected for ticket:', ticketNumber);
      socket.emit('track-ticket', ticketNumber);
    });

    socket.on('disconnect', () => {
      console.log('🔴 WebSocket disconnected');
    });

    // Receive notifications (8, 6, 4, 2 people ahead)
    socket.on('new_notification', (notification) => {
      console.log('📢 NOTIFICATION RECEIVED:', notification);
      
      // Show alert popup
      alert(`${notification.title}\n\n${notification.message}`);
      
      // Add to notifications list
      setNotifications(prev => [{
        id: notification.id,
        message: notification.message,
        title: notification.title,
        time: new Date().toLocaleTimeString(),
        isRead: false
      }, ...prev]);
    });

    // Receive "YOUR TURN" notification
    socket.on('ticket_called', (data) => {
      console.log('🎫 YOUR TURN! Ticket called:', data);
      
      if (data.ticket_number === ticketNumber) {
        alert(`🎫 YOUR TURN!\n\nTicket ${data.ticket_number} called to Counter ${data.counter_id || data.counter}\nPlease proceed now!`);
        
        setQueueData(prev => ({
          ...prev,
          status: 'called',
          counter: data.counter_id || data.counter
        }));
      }
    });

    // Receive position updates
    socket.on('ticket-update', (data) => {
      console.log('📍 Position update:', data);
      
      if (data.ticket_number === ticketNumber) {
        const newAhead = data.people_ahead;
        const newPosition = data.position;
        const newWaitTime = calculateWaitTime(newPosition, serviceCode);
        
        setLivePosition(newPosition);
        setQueueData(prev => ({
          ...prev,
          position: newPosition,
          ahead: newAhead,
          waitTime: newWaitTime
        }));
      }
    });

    return () => {
      console.log('🔌 Disconnecting WebSocket for ticket:', ticketNumber);
      socket.emit('untrack-ticket', ticketNumber);
      socket.disconnect();
    };
  }, [ticketNumber, serviceCode]);
  
  const handleSatisfaction = () => {
    const savedTicket = localStorage.getItem('currentTicket');
    let currentTicketId = queueData.ticketId;
    let currentTicketNumber = queueData.ticketNumber;
    let currentService = queueData.service;
    
    if (!currentTicketId && savedTicket) {
      const ticket = JSON.parse(savedTicket);
      currentTicketId = ticket.id;
      currentTicketNumber = ticket.number || ticket.ticket_number;
      currentService = ticket.service;
    }
    
    if (currentTicketId) {
      navigate('/satisfaction', { 
        state: { 
          ticket: {
            id: currentTicketId,
            number: currentTicketNumber,
            service: currentService,
            position: queueData.position
          }
        } 
      });
    } else {
      alert('No ticket ID found. Please create a ticket first.');
      navigate('/create-ticket');
    }
  };
  
  if (!hasTicket && !showSatisfactionPrompt) {
    return (
      <div className="queue-page">
        <div className="queue-container" style={{ textAlign: 'center', paddingTop: '100px' }}>
          <h2>No ticket found</h2>
          <p>Redirecting to create a ticket...</p>
          <div className="loading-spinner" style={{ marginTop: '20px' }}></div>
        </div>
      </div>
    );
  }
  
  if (showSatisfactionPrompt) {
    return (
      <div className="queue-page">
        <div className="queue-container" style={{ textAlign: 'center', paddingTop: '100px' }}>
          <div className="satisfaction-prompt">
            <div className="satisfaction-icon">🎉</div>
            <h2>Thank you for visiting!</h2>
            <p>Your service is complete. We'd love to hear your feedback.</p>
            <p className="redirect-message">Redirecting to satisfaction form...</p>
            <div className="loading-spinner" style={{ marginTop: '20px' }}></div>
          </div>
        </div>
      </div>
    );
  }
  
  return (
    <div className="queue-page">
      <Navbar />
  
      <div className="queue-container">
        <h1 className="main-title">Tracking the Queue</h1>
        
        <div className="tracking-list">
          <div className="tracking-item">
            <span className="tracking-label">YOUR POSITION:</span>
            <span className="tracking-value">{queueData.position}</span>
            {livePosition && <span className="live-badge">LIVE</span>}
          </div>
          <div className="tracking-item">
            <span className="tracking-label">PEOPLE AHEAD:</span>
            <span className="tracking-value">{queueData.ahead}</span>
          </div>
          <div className="tracking-item">
            <span className="tracking-label">EST. WAIT TIME:</span>
            <span className="tracking-value">{queueData.waitTime} min</span>
          </div>
        </div>
  
        <div className="split-view">
          <div className="ticket-card">
            <div className="ticket-number">{queueData.ticketNumber}</div>
            <div className="ticket-service">{queueData.service}</div>
            <div className="ticket-status-message">
              {queueData.status === 'waiting' && '⏳ Please wait for your number to be called'}
              {queueData.status === 'called' && '📢 Your number has been called!'}
              {queueData.status === 'serving' && '👨‍💼 Being served now'}
            </div>
          </div>
  
          <div className={`counter-card ${queueData.status === 'called' ? 'active-call' : ''}`}>
            <div className="counter-label">COUNTER</div>
            {queueData.counter && (queueData.status === 'called' || queueData.status === 'serving') ? (
              <>
                <div className="counter-number">{queueData.counter}</div>
                <div className="counter-action">
                  {queueData.status === 'called' ? 'PLEASE PROCEED →' : 'IN PROGRESS'}
                </div>
              </>
            ) : (
              <>
                <div className="counter-number">—</div>
                <div className="counter-action">WAITING</div>
              </>
            )}
          </div>
        </div>
  
        <div className="notifications-section">
          <h2 className="section-title">Notifications</h2>
          <div className="notifications-list">
            {notifications.length === 0 ? (
              <div className="no-notifications">
                <p>No new notifications</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div 
                  key={notif.id} 
                  className={`notification-item ${!notif.isRead ? 'unread' : ''}`}
                >
                  <div className="notification-content">
                    <span className="notification-message">{notif.message}</span>
                    <span className="notification-time">{notif.time}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default QueuePage;