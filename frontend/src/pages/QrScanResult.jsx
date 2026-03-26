// frontend/src/pages/QrScanResult.jsx

import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import qrService from '../services/qrService';
import './QrScanResult.css';

const QrScanResult = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showWarning, setShowWarning] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const token = params.get('token');
    
    const validation = qrService.validateToken(token);
    
    // Show warning if expired, but still allow access
    if (validation.expired) {
      setShowWarning(true);
      setWarningMessage('⚠️ This QR code is about to expire. Please refresh the tablet for a new code.');
    }
  }, [location]);

  return (
    <div className="qrscan-container">
      <h1 className="agb-logo">AGB</h1>
      <p className="agency-name">Agency: Algiers Main</p>

      {showWarning && (
        <div className="warning-banner">
          {warningMessage}
        </div>
      )}

      <h2 className="welcome-title">Welcome to QONNEXEA</h2>
      <p className="welcome-subtitle">Virtual Queue Management</p>

      <div className="actions-grid">
        <button 
          className="action-btn primary"
          onClick={() => navigate('/create-ticket')}
        >
          Create Virtual Ticket
        </button>

        <button 
          className="action-btn secondary"
          onClick={() => navigate('/track-queue')}
        >
          Track My Queue
        </button>
      </div>

      <button className="back-btn" onClick={() => navigate('/')}>
        ← Back to Tablet
      </button>
    </div>
  );
};

export default QrScanResult;