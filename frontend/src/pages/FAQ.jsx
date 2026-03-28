// frontend/src/pages/FAQ.jsx

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import agbLogo from '../assets/agb-logo.png';
import './FAQ.css';

const FAQ = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [darkMode, setDarkMode] = useState(false);
  const [currentDateTime, setCurrentDateTime] = useState(new Date());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [openItems, setOpenItems] = useState({});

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

  const faqItems = [
    {
      id: 1,
      question: "Is my personal data safe when using QONNEXA?",
      answer: "Yes. All personal information (such as ticket numbers and notifications) is processed securely and used only for queue management purposes. We do not share your data with third parties without your consent."
    },
    {
      id: 2,
      question: "Do I need to register to use the platform?",
      answer: "No. You can access QONNEXA directly via the tablet in the bank or by scanning the QR code. Registration is not required for ticket creation or queue tracking."
    },
    {
      id: 3,
      question: "What documents are required for Gold credit card?",
      answer: "For a Gold credit card, you typically need: valid ID (passport or national ID), proof of income (salary slips or tax returns), bank statements for the last 3 months, and a good credit history."
    },
    {
      id: 4,
      question: "How do I apply for a personal loan?",
      answer: "You can apply for a personal loan by visiting any AGB branch, using our online banking platform, or through the QONNEXA app. Required documents include ID, proof of income, and bank statements."
    },
    {
      id: 5,
      question: "How can I check my account balance online?",
      answer: "You can check your account balance through our online banking portal, mobile app, or by visiting any ATM. Simply log in to your account and your balance will be displayed on the dashboard."
    },
    {
      id: 6,
      question: "What is mobile deposit?",
      answer: "Mobile deposit allows you to deposit checks using your smartphone camera through our banking app. Simply endorse the check, take photos of both sides, and submit. The funds are typically available within 1-2 business days."
    },
    {
      id: 7,
      question: "Is my feedback important?",
      answer: "Yes. After completing your procedure, you'll be invited to fill out a short satisfaction form. Your feedback helps us improve services and optimize queue management."
    }
  ];

  const toggleItem = (id) => {
    setOpenItems(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const filteredFaq = faqItems.filter(item =>
    item.question.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Debug log
  console.log('FAQ Page rendered with', faqItems.length, 'questions');

  return (
    <div className={`faq-page ${darkMode ? 'dark' : ''}`}>
      {/* Navbar */}
      <nav className="faq-navbar">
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

          <button className="nav-item active">
            <span className="nav-icon">❓</span>
            <span className="nav-label">FAQ</span>
          </button>

          <button className="nav-item" onClick={() => handleNavigation('/support')}>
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
        <button className="mobile-nav-item active">❓ FAQ</button>
        <button className="mobile-nav-item" onClick={() => handleNavigation('/support')}>💬 Chatbot</button>
        <button className="mobile-nav-item" onClick={() => handleNavigation('/satisfaction')}>⭐ Satisfaction</button>
      </div>

      {/* FAQ Content - Different from Queue page */}
      <div className="faq-container">
        <div className="faq-header">
          <h1 className="faq-main-title">Frequently Asked Questions</h1>
        </div>
        
        <div className="faq-search-section">
          <input
            type="text"
            placeholder="Search for a topic or keyword..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="faq-search-input"
          />
        </div>

        <div className="faq-content">
          <h2 className="faq-title">FAQ</h2>
          
          <div className="faq-list">
            {filteredFaq.length === 0 ? (
              <p className="no-results">No questions found matching your search.</p>
            ) : (
              filteredFaq.map((item) => (
                <div key={item.id} className="faq-item">
                  <button
                    className="faq-question"
                    onClick={() => toggleItem(item.id)}
                  >
                    <span>{item.question}</span>
                    <span className="faq-icon">{openItems[item.id] ? '−' : '+'}</span>
                  </button>
                  {openItems[item.id] && (
                    <div className="faq-answer">
                      {item.answer}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FAQ;