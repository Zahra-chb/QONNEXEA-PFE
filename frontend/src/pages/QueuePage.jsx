// frontend/src/pages/QueuePage.jsx - NO AUDIO VERSION

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import ticketService from '../services/ticketService';
import agbLogo from '../assets/agb-logo.png';
import './QueuePage.css';

const QueuePage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  // State declarations
  const [darkMode, setDarkMode] = useState(false);
  const [currentDateTime, setCurrentDateTime] = useState(new Date());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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
  
  // Function to trigger notification - NO AUDIO
  const triggerNotification = (message, type) => {
    // Visual notification only - no sound
    console.log(`🔔 Notification: ${message}`);
    
    // Vibrate only if supported and on mobile
    if (window.navigator && window.navigator.vibrate) {
      try {
        if (type === 'urgent') {
          window.navigator.vibrate([200, 100, 200]);
        } else {
          window.navigator.vibrate(200);
        }
      } catch (e) {
        // Silent fail
      }
    }
    
    // Show browser notification if permitted
    if (Notification.permission === 'granted') {
      try {
        new Notification('QONNEXA Queue Update', {
          body: message,
          icon: '/logo192.png'
        });
      } catch (e) {
        // Silent fail
      }
    } else if (Notification.permission !== 'denied') {
      // Request permission on user interaction
      const requestPermission = () => {
        Notification.requestPermission().catch(e => console.log('Permission request failed'));
        document.removeEventListener('click', requestPermission);
        document.removeEventListener('touchstart', requestPermission);
      };
      document.addEventListener('click', requestPermission);
      document.addEventListener('touchstart', requestPermission);
    }
  };
  
  // Get ticket from state OR localStorage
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
      'W': 3,
      'D': 5,
      'L': 20,
      'C': 10,
      'XCH': 5
    };
    return times[code] || 5;
  };
  
  const calculateWaitTime = (position, code) => {
    const baseTime = getBaseWaitTime(code);
    let wait = position * baseTime;
    if (wait > 45) wait = 45;
    return wait;
  };
  
  const serviceCode = storedTicket?.code || storedTicket?.service_code || storedTicket?.service || 'A';
  const serviceName = storedTicket?.service || 
    (serviceCode === 'A' ? 'Account Opening' : 
     serviceCode === 'W' ? 'Withdrawal' : 
     serviceCode === 'D' ? 'Deposit' : 
     serviceCode === 'L' ? 'Loan' : 
     serviceCode === 'C' ? 'Complaint' : 'Currency Exchange');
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
    const fetchPosition = async () => {
      if (ticketNumber && ticketNumber !== 'Waiting...' && ticketNumber !== 'Unknown') {
        try {
          const ticketResponse = await ticketService.getTicket(ticketNumber);
          if (ticketResponse.success && ticketResponse.ticket) {
            const ticket = ticketResponse.ticket;
            
            if (ticket.status === 'completed') {
              setShowSatisfactionPrompt(true);
              triggerNotification('Your service is complete! Please share your feedback.', 'info');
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
              if (queueData.counter !== ticket.counter && ticket.status === 'called') {
                triggerNotification(`🎫 Your ticket ${ticket.ticket_number} has been called to Counter ${ticket.counter}!`, 'urgent');
              }
            }
            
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
    const interval = setInterval(fetchPosition, 5000);
    return () => clearInterval(interval);
  }, [ticketNumber, serviceCode, storedTicket, navigate, queueData.counter]);
  
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);
  
  useEffect(() => {
    if (queueData.status !== 'waiting') return;
    
    const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const position = queueData.position;
    
    let message = '';
    let notificationType = '';
    
    if (position === 8) {
      message = `⚠️ Your turn is coming soon! Position ${position} in queue. Please stay nearby.`;
      notificationType = 'info';
    } else if (position === 6) {
      message = `⏰ Getting closer! Only ${position} people ahead of you.`;
      notificationType = 'info';
    } else if (position === 4) {
      message = `🔔 Almost there! ${position} people ahead of you.`;
      notificationType = 'info';
    } else if (position === 2) {
      message = `🎯 GET READY! You are next in line! Only 2 people ahead of you.`;
      notificationType = 'urgent';
    } else if (position === 1) {
      message = `🏧 YOU ARE NEXT! Please prepare to go to the counter.`;
      notificationType = 'urgent';
    } else {
      return;
    }
    
    const lastNotification = localStorage.getItem(`last_notification_${ticketNumber}`);
    const currentKey = `${position}_${notificationType}`;
    
    if (lastNotification !== currentKey) {
      localStorage.setItem(`last_notification_${ticketNumber}`, currentKey);
      triggerNotification(message, notificationType);
      
      setNotifications(prev => [
        {
          id: Date.now(),
          message: message,
          time: timeString,
          isRead: false,
          type: notificationType
        },
        ...prev
      ].slice(0, 15));
    }
  }, [queueData.position, queueData.status, ticketNumber]);
  
  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };
  
  const formatTime = (date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  const markAsRead = (id) => {
    setNotifications(prev =>
      prev.map(n => n.id === id ? { ...n, isRead: true } : n)
    );
  };
  
  const handleNavigation = (path) => {
    navigate(path);
    setMobileMenuOpen(false);
  };
  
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
    setMobileMenuOpen(false);
  };
  
  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.body.classList.toggle('dark-mode');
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
    <div className={`queue-page ${darkMode ? 'dark' : ''}`}>
      {/* Navbar */}
      <nav className="queue-navbar">
        <div className="nav-left">
          <img src={agbLogo} alt="AGB" className="nav-logo-img" />
          <div className="brand-text">
            <span className="nav-brand">QONNEXA</span>
            <span className="nav-slogan">Smart Queue Management Platform</span>
          </div>
        </div>
        
        <div className="nav-center">
          <span className="datetime">
            {formatDate(currentDateTime)} | {formatTime(currentDateTime)}
          </span>
        </div>
  
        <div className="nav-right">
          <button className="nav-item" onClick={() => handleNavigation('/')}>
            <span className="nav-icon">🏠</span>
            <span className="nav-label">Home</span>
          </button>
          <button className={`nav-item active`}>
            <span className="nav-icon">📊</span>
            <span className="nav-label">Tracking Queue</span>
          </button>
          <button className="nav-item" onClick={() => handleNavigation('/faq')}>
            <span className="nav-icon">❓</span>
            <span className="nav-label">FAQ</span>
          </button>
          <button className="nav-item" onClick={() => handleNavigation('/support')}>
            <span className="nav-icon">💬</span>
            <span className="nav-label">Chatbot</span>
          </button>
          <button className="nav-item" onClick={handleSatisfaction}>
            <span className="nav-icon">⭐</span>
            <span className="nav-label">Satisfaction</span>
          </button>
          <button className="dark-mode-btn" onClick={toggleDarkMode}>
            {darkMode ? '☀️' : '🌙'}
          </button>
          <button className="mobile-menu-btn" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            ☰
          </button>
        </div>
      </nav>
  
      {/* Mobile Menu */}
      <div className={`mobile-menu ${mobileMenuOpen ? 'open' : ''}`}>
        <button className="mobile-nav-item" onClick={() => handleNavigation('/')}>🏠 Home</button>
        <button className="mobile-nav-item active">📊 Tracking Queue</button>
        <button className="mobile-nav-item" onClick={() => handleNavigation('/faq')}>❓ FAQ</button>
        <button className="mobile-nav-item" onClick={() => handleNavigation('/support')}>💬 Chatbot</button>
        <button className="mobile-nav-item" onClick={handleSatisfaction}>⭐ Satisfaction</button>
      </div>
  
      {/* Main Content */}
      <div className="queue-container">
        <h1 className="main-title">Tracking the Queue</h1>
        
        {/* Stats Cards */}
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
  
        {/* Ticket & Counter - Split View */}
        <div className="split-view">
          {/* Left - Ticket Info */}
          <div className="ticket-card">
            <div className="ticket-number">{queueData.ticketNumber}</div>
            <div className="ticket-service">{queueData.service}</div>
            <div className="ticket-status-message">
              {queueData.status === 'waiting' && '⏳ Please wait for your number to be called'}
              {queueData.status === 'called' && '📢 Your number has been called!'}
              {queueData.status === 'serving' && '👨‍💼 Being served now'}
            </div>
          </div>
  
          {/* Right - Counter Info */}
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
  
        {/* Notifications Section */}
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
                  className={`notification-item ${!notif.isRead ? 'unread' : ''} ${notif.type === 'urgent' ? 'urgent' : ''}`}
                  onClick={() => markAsRead(notif.id)}
                >
                  <div className="notification-content">
                    <span className="notification-message">{notif.message}</span>
                    <span className="notification-time">{notif.time}</span>
                  </div>
                  {!notif.isRead && <span className="unread-dot">●</span>}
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