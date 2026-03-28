// frontend/src/pages/SupportChat.jsx

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import agbLogo from '../assets/agb-logo.png';
import './SupportChat.css';

const SupportChat = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [darkMode, setDarkMode] = useState(false);
  const [currentDateTime, setCurrentDateTime] = useState(new Date());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'bot',
      text: "Hello! I'm your QONNEXA virtual assistant. How can I help you with your queue management today?",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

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

  const handleNavigation = (path) => {
    navigate(path);
    setMobileMenuOpen(false);
  };

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
    document.body.classList.toggle('dark-mode');
  };

  const quickActions = [
    { text: 'Check my position', icon: '📍' },
    { text: 'Estimated wait time', icon: '⏱️' },
    { text: 'Cancel ticket', icon: '❌' },
    { text: 'New ticket', icon: '🎫' },
    { text: 'Services', icon: '🏦' },
    { text: 'Contact', icon: '📞' }
  ];

  const getBotResponse = (userMessage) => {
    const lowerMsg = userMessage.toLowerCase();
    
    if (lowerMsg.includes('position') || lowerMsg.includes('queue')) {
      return "Your current position is #18. There are 5 people ahead of you. Estimated wait time is 20 minutes.";
    }
    if (lowerMsg.includes('wait time') || lowerMsg.includes('waiting')) {
      return "Estimated wait time is 20 minutes. We'll notify you when your turn is coming up!";
    }
    if (lowerMsg.includes('cancel')) {
      return "To cancel your ticket, please visit any branch or call our support at 1530. You can also request cancellation through the tracking page.";
    }
    if (lowerMsg.includes('new ticket')) {
      return "You can create a new ticket from the tablet in the bank or by scanning the QR code on the screen. Would you like me to guide you?";
    }
    if (lowerMsg.includes('service')) {
      return "We offer: Account Opening (30 min), Withdrawal (5 min), Deposit (10 min), Loan (45 min), Complaint (20 min), and Currency Exchange (20 min).";
    }
    if (lowerMsg.includes('contact') || lowerMsg.includes('phone')) {
      return "You can reach us at: support@agb.dz or call 1530. Our customer service is available Monday to Friday, 8:00 AM - 5:00 PM.";
    }
    if (lowerMsg.includes('vip')) {
      return "VIP clients get priority service and dedicated advisors. You can book appointments through the VIP portal. Would you like to learn more?";
    }
    if (lowerMsg.includes('thank')) {
      return "You're welcome! Is there anything else I can help you with?";
    }
    
    return "Thank you for your message. A support agent will assist you shortly. In the meantime, you can try one of the quick actions below!";
  };

  const handleSendMessage = () => {
    if (!message.trim()) return;

    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    // Add user message
    const userMessage = {
      id: messages.length + 1,
      sender: 'user',
      text: message,
      time: currentTime
    };
    setMessages(prev => [...prev, userMessage]);
    setMessage('');

    // Simulate bot typing and response
    setTimeout(() => {
      const botResponse = {
        id: messages.length + 2,
        sender: 'bot',
        text: getBotResponse(message),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, botResponse]);
    }, 500);
  };

  const handleQuickAction = (action) => {
    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    // Add user message
    const userMessage = {
      id: messages.length + 1,
      sender: 'user',
      text: action.text,
      time: currentTime
    };
    setMessages(prev => [...prev, userMessage]);

    // Bot response
    setTimeout(() => {
      const botResponse = {
        id: messages.length + 2,
        sender: 'bot',
        text: getBotResponse(action.text),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, botResponse]);
    }, 500);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className={`support-chat-page ${darkMode ? 'dark' : ''}`}>
      {/* Navbar */}
      <nav className="support-navbar">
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

          <button className="nav-item" onClick={() => handleNavigation('/queue')}>
            <span className="nav-icon">📊</span>
            <span className="nav-label">Tracking Queue</span>
          </button>

          <button className="nav-item" onClick={() => handleNavigation('/faq')}>
            <span className="nav-icon">❓</span>
            <span className="nav-label">FAQ</span>
          </button>

          <button className="nav-item active">
            <span className="nav-icon">💬</span>
            <span className="nav-label">Chatbot</span>
          </button>

          <button className="nav-item" onClick={() => handleNavigation('/satisfaction')}>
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
        <button className="mobile-nav-item" onClick={() => handleNavigation('/queue')}>📊 Tracking Queue</button>
        <button className="mobile-nav-item" onClick={() => handleNavigation('/faq')}>❓ FAQ</button>
        <button className="mobile-nav-item active">💬 Chatbot</button>
        <button className="mobile-nav-item" onClick={() => handleNavigation('/satisfaction')}>⭐ Satisfaction</button>
      </div>

      {/* Chat Content */}
      <div className="chat-container">
        <div className="chat-header">
          <h1>QONNEXA Support</h1>
          <p>How can we help you today?</p>
        </div>

        <div className="chat-messages">
          {messages.map((msg) => (
            <div key={msg.id} className={`message ${msg.sender}`}>
              {msg.sender === 'bot' && (
                <div className="message-avatar">
                  <span>🤖</span>
                </div>
              )}
              {msg.sender === 'user' && (
                <div className="message-avatar user-avatar">
                  <span>👤</span>
                </div>
              )}
              <div className="message-content">
                <p>{msg.text}</p>
                <span className="message-time">{msg.time}</span>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="quick-actions">
          {quickActions.map((action, index) => (
            <button
              key={index}
              className="quick-action-btn"
              onClick={() => handleQuickAction(action)}
            >
              <span className="action-icon">{action.icon}</span>
              <span className="action-text">{action.text}</span>
            </button>
          ))}
        </div>

        <div className="chat-input-area">
          <input
            type="text"
            className="chat-input"
            placeholder="Type your message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={handleKeyPress}
          />
          <button className="send-btn" onClick={handleSendMessage}>
            <span>Send</span>
            <span className="send-icon">→</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default SupportChat;