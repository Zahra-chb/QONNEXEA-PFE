// frontend/src/pages/Satisfaction.jsx

import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import surveyService from '../services/surveyService';
import agbLogo from '../assets/agb-logo.png';
import './Satisfaction.css';

const Satisfaction = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [darkMode, setDarkMode] = useState(false);
  const [currentDateTime, setCurrentDateTime] = useState(new Date());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Form state
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  
  // Questions state
  const [questions, setQuestions] = useState({
    q1: 0, // Platform usability
    q2: 0, // Service selection
    q3: 0, // Waiting experience
    q4: 0, // Employee interaction
    q5: 0  // Overall satisfaction
  });
  
  const [comments, setComments] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Get ticket info from multiple sources
  const ticketInfo = location.state?.ticket;
  let ticketNumber = 'Unknown';
  let ticketServiceName = 'Unknown';
  let ticketId = null;

  // Try to get ticket from state
  if (ticketInfo) {
    ticketNumber = ticketInfo.number || 'Unknown';
    ticketServiceName = ticketInfo.service || 'Unknown';
    ticketId = ticketInfo.id;
  }
  
  // If not in state, try localStorage
  if (ticketNumber === 'Unknown') {
    const savedTicketData = localStorage.getItem('completedTicketData');
    if (savedTicketData) {
      try {
        const savedTicket = JSON.parse(savedTicketData);
        ticketNumber = savedTicket.number || 'Unknown';
        ticketServiceName = savedTicket.service || 'Unknown';
        ticketId = savedTicket.id;
      } catch (e) {
        console.error('Error parsing saved ticket:', e);
      }
    }
  }
  
  // Also try currentTicket
  if (ticketNumber === 'Unknown') {
    const currentTicket = localStorage.getItem('currentTicket');
    if (currentTicket) {
      try {
        const ticket = JSON.parse(currentTicket);
        ticketNumber = ticket.number || ticket.ticket_number || 'Unknown';
        ticketServiceName = ticket.service || 'Unknown';
        ticketId = ticket.id;
      } catch (e) {
        console.error('Error parsing current ticket:', e);
      }
    }
  }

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

  const handleQuestionChange = (question, value) => {
    setQuestions({
      ...questions,
      [question]: value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (rating === 0) {
      alert('Please give a rating');
      return;
    }
    
    if (questions.q1 === 0 || questions.q2 === 0 || questions.q3 === 0 || questions.q4 === 0 || questions.q5 === 0) {
      alert('Please answer all questions');
      return;
    }

    setLoading(true);
    setError('');

    try {
      if (!ticketId) {
        alert('No ticket ID found. Please create a ticket first.');
        navigate('/create-ticket');
        return;
      }
      
      const response = await surveyService.submitSurvey(
        ticketId,
        rating,
        comments
      );

      if (response.success) {
        setSubmitted(true);
        // Clear completed ticket data
        localStorage.removeItem('completedTicketData');
      } else {
        setError(response.error || 'Failed to submit survey');
      }
    } catch (err) {
      console.error('Error submitting survey:', err);
      setError('Error submitting survey. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const StarRating = ({ value, onChange, label, description }) => {
    const [localHover, setLocalHover] = useState(0);
    
    return (
      <div className="star-rating-container">
        <p className="rating-question">{label}</p>
        <div className="stars-container-small">
          {[1, 2, 3, 4, 5].map((star) => (
            <span
              key={star}
              className={`star-small ${star <= (localHover || value) ? 'filled' : ''}`}
              onClick={() => onChange(star)}
              onMouseEnter={() => setLocalHover(star)}
              onMouseLeave={() => setLocalHover(0)}
            >
              ★
            </span>
          ))}
        </div>
        <p className="rating-description-small">{description}</p>
      </div>
    );
  };

  if (submitted) {
    return (
      <div className={`satisfaction-page ${darkMode ? 'dark' : ''}`}>
        <nav className="satisfaction-navbar">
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
            <button className="dark-mode-btn" onClick={toggleDarkMode}>
              {darkMode ? '☀️' : '🌙'}
            </button>
          </div>
        </nav>
        
        <div className="satisfaction-container">
          <div className="thank-you-card">
            <div className="thank-you-icon">🎉</div>
            <h2 className="thank-you-title">Thank you for your feedback!</h2>
            <p className="thank-you-message">
              Your response has been recorded and will help us improve our services.
            </p>
            <button className="thank-you-btn" onClick={() => navigate('/queue')}>
              Return to Queue
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`satisfaction-page ${darkMode ? 'dark' : ''}`}>
      {/* Navbar */}
      <nav className="satisfaction-navbar">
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
          <button className="nav-item" onClick={() => handleNavigation('/support')}>
            <span className="nav-icon">💬</span>
            <span className="nav-label">Chatbot</span>
          </button>
          <button className="nav-item active">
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
        <button className="mobile-nav-item" onClick={() => handleNavigation('/support')}>💬 Chatbot</button>
        <button className="mobile-nav-item active">⭐ Satisfaction</button>
      </div>

      <div className="satisfaction-container">
        {/* Ticket Info - Shows actual ticket number */}
        <div className="ticket-info-simple">
          <span className="ticket-label-simple">Ticket</span>
          <span className="ticket-number-simple">{ticketNumber}</span>
        </div>

        <h1 className="satisfaction-title">How was your experience?</h1>
        <p className="satisfaction-subtitle">Your feedback helps us serve you better</p>

        {error && (
          <div className="error-message">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="satisfaction-form">
          {/* Overall Rating */}
          <div className="rating-section">
            <label className="section-label">Rate your experience</label>
            <div className="stars-container">
              {[1, 2, 3, 4, 5].map((star) => (
                <span
                  key={star}
                  className={`star ${star <= (hover || rating) ? 'filled' : ''}`}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHover(star)}
                  onMouseLeave={() => setHover(0)}
                >
                  ★
                </span>
              ))}
            </div>
            <p className="rating-text">
              {rating === 0 && "Tap to rate"}
              {rating === 1 && "Poor"}
              {rating === 2 && "Fair"}
              {rating === 3 && "Good"}
              {rating === 4 && "Very Good"}
              {rating === 5 && "Excellent"}
            </p>
          </div>

          {/* Questions Section */}
          <div className="questions-section">
            <h3>Rate Your Experience</h3>
            
            <StarRating
              value={questions.q1}
              onChange={(val) => handleQuestionChange('q1', val)}
              label="1. Platform usability"
              description="How easy was it to use the platform (creating or tracking a ticket)?"
            />
            
            <StarRating
              value={questions.q2}
              onChange={(val) => handleQuestionChange('q2', val)}
              label="2. Service selection"
              description="How satisfied are you with the process of selecting the service you needed?"
            />
            
            <StarRating
              value={questions.q3}
              onChange={(val) => handleQuestionChange('q3', val)}
              label="3. Waiting experience"
              description="How satisfied are you with your overall waiting experience?"
            />
            
            <StarRating
              value={questions.q4}
              onChange={(val) => handleQuestionChange('q4', val)}
              label="4. Employee interaction"
              description="How would you rate the way employees treated you during your visit?"
            />
            
            <StarRating
              value={questions.q5}
              onChange={(val) => handleQuestionChange('q5', val)}
              label="5. Overall satisfaction"
              description="How satisfied are you with the services provided today?"
            />
          </div>

          {/* Comments Section */}
          <div className="comments-section">
            <label className="comments-label">Your feedback</label>
            <textarea
              className="comments-input"
              placeholder="Tell us about your experience..."
              value={comments}
              onChange={(e) => setComments(e.target.value)}
              rows="4"
            />
          </div>

          {/* Submit Button */}
          <button 
            type="submit" 
            className="submit-btn"
            disabled={loading}
          >
            {loading ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Satisfaction;