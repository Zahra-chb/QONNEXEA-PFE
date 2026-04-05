import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import agbLogo from '../assets/agb-logo.png';
import './Navbar.css';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [darkMode, setDarkMode] = useState(false);
  const [currentDateTime, setCurrentDateTime] = useState(new Date());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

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
            <span className="nav-slogan">Smart Queue Management Platform</span>
          </div>
        </div>
        
        <div className="nav-center">
          <span className="datetime">
            {formatDate(currentDateTime)} | {formatTime(currentDateTime)}
          </span>
        </div>
  
        <div className="nav-right">
          <button 
            className={`nav-item ${isActive('/queue')}`} 
            onClick={() => handleNavigation('/queue')}
          >
            <span className="nav-icon">📊</span>
            <span className="nav-label">Tracking Queue</span>
          </button>
          <button 
            className={`nav-item ${isActive('/faq')}`} 
            onClick={() => handleNavigation('/faq')}
          >
            <span className="nav-icon">❓</span>
            <span className="nav-label">FAQ</span>
          </button>
          <button 
            className={`nav-item ${isActive('/support')}`} 
            onClick={() => handleNavigation('/support')}
          >
            <span className="nav-icon">💬</span>
            <span className="nav-label">Chatbot</span>
          </button>
          <button 
            className={`nav-item ${isActive('/satisfaction')}`} 
            onClick={() => handleNavigation('/satisfaction')}
          >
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
  
      <div className={`mobile-menu ${mobileMenuOpen ? 'open' : ''}`}>
        <button 
          className={`mobile-nav-item ${isActive('/queue')}`} 
          onClick={() => handleNavigation('/queue')}
        >
          📊 Tracking Queue
        </button>
        <button 
          className={`mobile-nav-item ${isActive('/faq')}`} 
          onClick={() => handleNavigation('/faq')}
        >
          ❓ FAQ
        </button>
        <button 
          className={`mobile-nav-item ${isActive('/support')}`} 
          onClick={() => handleNavigation('/support')}
        >
          💬 Chatbot
        </button>
        <button 
          className={`mobile-nav-item ${isActive('/satisfaction')}`} 
          onClick={() => handleNavigation('/satisfaction')}
        >
          ⭐ Satisfaction
        </button>
      </div>
    </>
  );
};

export default Navbar;
