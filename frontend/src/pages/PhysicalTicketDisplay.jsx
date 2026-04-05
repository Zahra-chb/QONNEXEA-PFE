// frontend/src/pages/PhysicalTicketDisplay.jsx

import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import './PhysicalTicketDisplay.css';

const PhysicalTicketDisplay = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [ticketData, setTicketData] = useState(null);
  const [timeLeft, setTimeLeft] = useState(120); // 2 minutes in seconds

  // Get service full name from code
  const getServiceFullName = (code) => {
    const serviceNames = {
      'A': 'Account Opening',
      'W': 'Withdrawal',
      'D': 'Deposit',
      'L': 'Loan',
      'C': 'Complaint',
      'XCH': 'Currency Exchange'
    };
    return serviceNames[code] || code;
  };

  // Go back to tablet immediately
  const goBackToTablet = () => {
    navigate('/tablet');
  };

  useEffect(() => {
    if (location.state?.ticket) {
      setTicketData(location.state.ticket);
    } else {
      navigate('/tablet');
    }
  }, [location, navigate]);

  // Auto-return to tablet after 2 minutes
  useEffect(() => {
    if (!ticketData) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          navigate('/tablet');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [ticketData, navigate]);

  if (!ticketData) {
    return null;
  }

  const fullServiceName = getServiceFullName(ticketData.code || ticketData.service);
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <div className="physical-display-container" onClick={goBackToTablet}>
      <div className="ticket-display">
        <div className="qmatic-header">
          <h1>QONNEXA</h1>
        </div>

        <div className="ticket-message">
          <h2>It's your turn!</h2>
          <p className="ready-message">Please proceed to:</p>
        </div>

        <div className="ticket-details">
          <div className="ticket-number-large">{ticketData.number}</div>
          <div className="service-name">{fullServiceName}</div>
          <div className="web-service-point">
            <p>{fullServiceName}</p>
          </div>
        </div>

        <div className="ticket-footer">
          <p>Please wait for your number to be called</p>
          <p className="auto-redirect">Tap anywhere or wait {minutes}:{seconds.toString().padStart(2, '0')} to return</p>
        </div>
      </div>
    </div>
  );
};

export default PhysicalTicketDisplay;