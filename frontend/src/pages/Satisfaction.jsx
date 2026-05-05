// frontend/src/pages/Satisfaction.jsx - COMPLETE FIXED VERSION (NO ERRORS)

import Navbar from "../common/Navbar";
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import surveyService from '../services/surveyService';
import './Satisfaction.css';
import { API_URL } from '../config';


const Satisfaction = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  // Basic rating
  const [rating, setRating] = useState(0);
  const [comments, setComments] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Questions
  const [waitingAcceptable, setWaitingAcceptable] = useState(null);
  const [waitingComment, setWaitingComment] = useState('');
  const [serviceQuality, setServiceQuality] = useState(0);
  const [clarityInfo, setClarityInfo] = useState(null);
  const [easeOfUse, setEaseOfUse] = useState(0);

  // Ticket state
  const [ticketNumber, setTicketNumber] = useState('Unknown');
  const [ticketServiceName, setTicketServiceName] = useState('Unknown');
  const [ticketId, setTicketId] = useState(null);

  // Load ticket information on page load
  useEffect(() => {
const loadTicketInfo = () => {
  console.log('🔍 Loading ticket info...');
  
  // 1. Vérifier les différents endroits où le ticket peut être stocké
  const possibleSources = [
    location.state?.ticket,
    localStorage.getItem('ticketToEvaluate'),
    localStorage.getItem('completedTicket'),
    localStorage.getItem('lastCompletedTicket'),
    localStorage.getItem('currentTicket')
  ];
  
  for (const source of possibleSources) {
    if (source) {
      try {
        const ticket = typeof source === 'string' ? JSON.parse(source) : source;
        if (ticket && (ticket.id || ticket.number)) {
          console.log('✅ Ticket found:', ticket.number);
          setTicketId(ticket.id);
          setTicketNumber(ticket.number || ticket.ticket_number || 'Unknown');
          setTicketServiceName(ticket.service || 'Unknown');
          return;
        }
      } catch(e) {
        console.error('Error parsing:', e);
      }
    }
  }
  
  // 2. Vérifier l'URL
  const urlTicketId = window.location.pathname.split('/').pop();
  if (urlTicketId && urlTicketId !== 'satisfaction') {
    console.log('🔍 Trying URL ticket:', urlTicketId);
    setTicketNumber(urlTicketId);
    fetch(`${API_URL}/api/tickets/${urlTicketId}`)
      .then(res => res.json())
      .then(data => {
        if (data.success && data.ticket) {
          setTicketId(data.ticket.id);
          setTicketNumber(data.ticket.number);
          setTicketServiceName(data.ticket.service);
        }
      })
      .catch(err => console.error('Error:', err));
    return;
  }
  
  console.log('❌ No ticket found');
};

    loadTicketInfo();
  }, [location.key, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (rating === 0) {
      alert('Please give a rating');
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
      
      const response = await surveyService.submitSurvey(ticketId, rating, comments);
      
      if (response.success) {
        setSubmitted(true);
        localStorage.removeItem('completedTicketData');
        localStorage.removeItem('completedTicket');
        localStorage.removeItem('currentTicket');
      } else {
        setError(response.error || 'Failed to submit survey');
      }
    } catch (err) {
      setError('Error submitting survey: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const StarRating = ({ value, setValue, label }) => (
    <div className="rating-question-item">
      <p className="rating-question-label">{label}</p>
      <div className="stars-container">
        {[1, 2, 3, 4, 5].map((star) => (
          <span 
            key={star} 
            className={`star ${star <= (value || 0) ? 'filled' : ''}`} 
            onClick={() => setValue(star)} 
          >
            ★
          </span>
        ))}
      </div>
    </div>
  );

  const YesNoQuestion = ({ value, setValue, label }) => (
    <div className="yesno-question-item">
      <p className="rating-question-label">{label}</p>
      <div className="yesno-buttons">
        <button 
          type="button"
          className={`yesno-btn ${value === true ? 'yes-active' : ''}`}
          onClick={() => setValue(true)}
        >
          ✅ Yes
        </button>
        <button 
          type="button"
          className={`yesno-btn ${value === false ? 'no-active' : ''}`}
          onClick={() => setValue(false)}
        >
          ❌ No
        </button>
      </div>
    </div>
  );

  if (submitted) {
    return (
      <div className="satisfaction-page">
        <Navbar />
        <div className="satisfaction-container">
          <div className="thank-you-card">
            <div className="thank-you-icon">🎉</div>
            <h2 className="thank-you-title">Thank you for your feedback!</h2>
            <p className="thank-you-message">Your response has been recorded and will help us improve our services.</p>
            <button className="thank-you-btn" onClick={() => navigate('/queue')}>Return to Queue</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="satisfaction-page">
      <Navbar />
      <div className="satisfaction-container">

        
        <h1 className="satisfaction-title">How was your experience?</h1>
        <p className="satisfaction-subtitle">Your feedback helps us serve you better</p>
        
        {error && <div className="error-message">{error}</div>}
        
        <form onSubmit={handleSubmit} className="satisfaction-form">
          {/* Question 1: Overall satisfaction */}
          <StarRating value={rating} setValue={setRating} label="How satisfied are you with your visit today?" />
          
          {/* Question 2: Waiting time acceptable? */}
          <YesNoQuestion value={waitingAcceptable} setValue={setWaitingAcceptable} label="Was the waiting time acceptable?" />
          
          {waitingAcceptable === false && (
            <div className="comment-field">
              <textarea
                className="comments-input-small"
                placeholder="Please tell us more about the waiting time..."
                value={waitingComment}
                onChange={(e) => setWaitingComment(e.target.value)}
                rows="2"
              />
            </div>
          )}
          
          {/* Question 3: Service Quality */}
          <StarRating value={serviceQuality} setValue={setServiceQuality} label="How would you rate the professionalism of the staff?" />
          
          {/* Question 4: Clarity of Information */}
          <YesNoQuestion value={clarityInfo} setValue={setClarityInfo} label="Did you find the information on the platform (procedures, FAQ) helpful?" />
          
          {/* Question 5: Ease of Use */}
          <StarRating value={easeOfUse} setValue={setEaseOfUse} label="Was the ticketing and tracking system easy to use?" />
          
          {/* Additional comments */}
          <div className="comments-section">
            <label className="comments-label">Additional comments</label>
            <textarea 
              className="comments-input" 
              placeholder="Tell us about your experience..." 
              value={comments} 
              onChange={(e) => setComments(e.target.value)} 
              rows="4" 
            />
          </div>
          
          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Feedback'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Satisfaction;