import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import agbLogo from '../assets/agb-logo.png';
import './Navbar.css';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentDateTime, setCurrentDateTime] = useState(new Date());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDate = (date) => {
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleNavigation = (path) => {
    setMobileMenuOpen(false);
    window.location.href = path;
  };

  const isActive = (path) => {
    return location.pathname === path ? 'active' : '';
  };

  return (
    <>
      <nav className="queue-navbar">
        <div className="nav-left">
          <img src={agbLogo} alt="AGB" className="nav-logo-img" />
          <div className="brand-text">
            <span className="nav-brand">QONNEXA</span>
            <span className="nav-slogan">Smart Queue Management System</span>
          </div>
        </div>
  
        <div className="nav-right">
          <button 
            className={`nav-item ${isActive('/queue')}`} 
            onClick={() => handleNavigation('/queue')}
          >
            <span className="nav-icon">📊</span>
            <span className="nav-label">Queue</span>
          </button>
          <button 
            className={`nav-item ${isActive('/faq')}`} 
            onClick={() => handleNavigation('/faq')}
          >
            <span className="nav-icon">❓</span>
            <span className="nav-label">FAQ</span>
          </button>
          <button 
            className={`nav-item ${isActive('/support-chat')}`} 
            onClick={() => handleNavigation('/support-chat')}
          >
            <span className="nav-icon">💬</span>
            <span className="nav-label">Support</span>
          </button>
          <button 
            className={`nav-item ${isActive('/satisfaction')}`} 
            onClick={() => handleNavigation('/satisfaction')}
          >
            <span className="nav-icon">⭐</span>
            <span className="nav-label">Feedback</span>
          </button>
          <button className="mobile-menu-btn" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
            ☰
          </button>
        </div>
      </nav>

      {/* Date and Time BELOW the navbar */}
      <div className="navbar-datetime">
        {formatDate(currentDateTime)} • {formatTime(currentDateTime)}
      </div>
  
      <div className={`mobile-menu ${mobileMenuOpen ? 'open' : ''}`}>
        <button 
          className={`mobile-nav-item ${isActive('/queue')}`} 
          onClick={() => handleNavigation('/queue')}
        >
          📊 Queue
        </button>
        <button 
          className={`mobile-nav-item ${isActive('/faq')}`} 
          onClick={() => handleNavigation('/faq')}
        >
          ❓ FAQ
        </button>
        <button 
          className={`mobile-nav-item ${isActive('/support-chat')}`} 
          onClick={() => handleNavigation('/support-chat')}
        >
          💬 Support
        </button>
        <button 
          className={`mobile-nav-item ${isActive('/satisfaction')}`} 
          onClick={() => handleNavigation('/satisfaction')}
        >
          ⭐ Feedback
        </button>
      </div>
    </>
  );
};

export default Navbar;