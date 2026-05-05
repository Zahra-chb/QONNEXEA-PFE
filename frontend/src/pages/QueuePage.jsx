import Navbar from "../common/Navbar";
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { SOCKET_URL, API_URL } from '../config';
import ticketService from '../services/ticketService';
import notificationSocketService from '../services/notificationSocketService';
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
  const { ticketId } = useParams();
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
  // 1. Essayez location.state d'abord
  if (location.state?.ticket) {
    const ticket = location.state.ticket;
    localStorage.setItem('currentTicket', JSON.stringify(ticket));
    console.log('✅ Ticket from location.state:', ticket.number);
    return ticket;
  }
  
  // 2. Sinon, essayez localStorage
  const savedTicket = localStorage.getItem('currentTicket');
  if (savedTicket) {
    try {
      const ticket = JSON.parse(savedTicket);
      console.log('✅ Ticket from localStorage:', ticket.number);
      return ticket;
    } catch(e) {
      console.error('Error parsing ticket:', e);
    }
  }
  
  // 3. Si rien trouvé
  console.log('❌ No ticket found');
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
const storedTicketId = storedTicket?.id;  
  // ✅ Function to show browser notification
  const showBrowserNotification = (title, message) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, {
        body: message,
        icon: '/favicon.ico',
        vibrate: [200, 100, 200]
      });
      console.log('🔔 Browser notification shown:', title);
    }
  };
  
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
  
  // Sauvegarder le ticket dans localStorage de façon PERSISTANTE
  const completedTicket = {
    id: ticket.id,
    number: ticket.ticket_number,
    service: ticket.service,
    position: 0,
    status: 'completed',
    created_at: new Date().toISOString()
  };
  
  // Sauvegarder dans plusieurs endroits pour être sûr
  localStorage.setItem('completedTicket', JSON.stringify(completedTicket));
  localStorage.setItem('lastCompletedTicket', JSON.stringify(completedTicket));
  localStorage.setItem('ticketToEvaluate', JSON.stringify(completedTicket));
  
  console.log('✅ Ticket completed and saved:', completedTicket.number);
  
  setTimeout(() => {
    navigate('/satisfaction');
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

  // ✅ REQUEST BROWSER NOTIFICATION PERMISSION
  useEffect(() => {
    if ('Notification' in window) {
      if (Notification.permission === 'default') {
        Notification.requestPermission();
        console.log('🔔 Notification permission requested');
      } else if (Notification.permission === 'granted') {
        console.log('✅ Notification permission already granted');
      } else {
        console.log('❌ Notification permission denied');
      }
    }
  }, []);

// ========== WEBSOCKET FOR REAL-TIME NOTIFICATIONS USING NOTIFICATION SERVICE ==========
useEffect(() => {
  if (!ticketNumber || ticketNumber === 'Waiting...' || ticketNumber === 'Unknown') {
    console.log('⚠️ No ticket number, skipping WebSocket');
    return;
  }

  // Request notification permission
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }

  // Connect using the notification service
  const connected = notificationSocketService.connect(ticketNumber);
  
  if (!connected) {
    console.error('❌ Failed to connect notification service');
    return;
  }

  // Handle position updates
  notificationSocketService.onPositionUpdate((data) => {
    console.log('📍 Position update from service:', data);
    setLivePosition(data.position);
    setQueueData(prev => ({
      ...prev,
      position: data.position,
      ahead: data.peopleAhead,
      waitTime: data.waitTime,
      status: data.status || prev.status,
      counter: data.counter || prev.counter
    }));
  });

  // Handle new notifications (7, 5, 2 people ahead)
  notificationSocketService.onNewNotification((notification) => {
    console.log('📢 New notification from service:', notification);
    
    // Show browser notification
    if (notification.title && notification.message) {
      if (Notification.permission === 'granted') {
        new Notification(notification.title, {
          body: notification.message,
          icon: '/favicon.ico',
          vibrate: [200, 100, 200]
        });
      }
      // Show alert for testing (remove later)
      alert(`${notification.title}\n\n${notification.message}`);
    }
    
    // Add to notifications list
    setNotifications(prev => [{
      id: notification.id,
      title: notification.title,
      message: notification.message,
      time: new Date().toLocaleTimeString(),
      isRead: false
    }, ...prev]);
  });

  // Handle ticket called
  notificationSocketService.onTicketCalled((data) => {
    console.log('🔍 FRONTEND - data.counter:', data.counter);
    console.log('🎫 Ticket called from service:', data);
    
    setQueueData(prev => ({
      ...prev,
      status: 'called',
      counter: data.counter
    }));
    
    // Show browser notification
    if (Notification.permission === 'granted') {
      new Notification('🎯 YOUR TURN NOW!', {
        body: `Ticket ${data.ticketNumber} called to Counter ${data.counter}`,
        icon: '/favicon.ico',
        vibrate: [200, 100, 200]
      });
    }
    
    // Add to notifications list
    setNotifications(prev => [{
      id: Date.now(),
      title: '🎯 YOUR TURN NOW!',
      message: `Ticket ${data.ticketNumber} called to Counter ${data.counter}`,
      time: new Date().toLocaleTimeString(),
      isRead: false
    }, ...prev]);
  });

  // Cleanup on unmount
  return () => {
    notificationSocketService.disconnect();
  };
}, [ticketNumber]);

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