// frontend/src/pages/Qonnexea.jsx

import React from 'react';
import { useNavigate } from 'react-router-dom';
import agbLogo from '../assets/agb-logo.png';

const Qonnexea = () => {
  const navigate = useNavigate();

  const handleCreateTicket = () => {
    // Navigate to create ticket page
    navigate('/create-ticket');
  };

  const handleTrackQueue = () => {
    // Navigate to track queue page
    navigate('/track-queue');
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #0b2b5c 0%, #1e3a8a 100%)',
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      padding: '20px',
      fontFamily: 'Arial, sans-serif'
    }}>
      <div style={{ 
        background: 'white', 
        borderRadius: '24px', 
        padding: '40px', 
        maxWidth: '500px', 
        width: '100%', 
        textAlign: 'center',
        boxShadow: '0 20px 40px rgba(0,0,0,0.2)'
      }}>
        {/* AGB Logo */}
        <img 
          src={agbLogo} 
          alt="AGB" 
          style={{ 
            height: '80px', 
            width: 'auto', 
            marginBottom: '30px',
            objectFit: 'contain'
          }} 
        />
        
        {/* Welcome Text */}
        <h2 style={{ fontSize: '28px', color: '#d71920', marginBottom: '10px' }}>Welcome to QONNEXA</h2>
        <p style={{ color: '#666', marginBottom: '40px' }}>Smart Virtual Queue Management Platform</p>
        
        {/* Buttons */}
        <button 
          onClick={handleCreateTicket}
          style={{
            width: '100%',
            padding: '16px',
            background: '#d71920',
            color: 'white',
            border: 'none',
            borderRadius: '12px',
            fontSize: '16px',
            fontWeight: 'bold',
            cursor: 'pointer',
            marginBottom: '15px',
            transition: 'all 0.3s'
          }}
          onMouseEnter={(e) => e.target.style.transform = 'translateY(-2px)'}
          onMouseLeave={(e) => e.target.style.transform = 'translateY(0)'}
        >
          🎫 CREATE VIRTUAL TICKET
        </button>
        
        <button 
          onClick={handleTrackQueue}
          style={{
            width: '100%',
            padding: '16px',
            background: 'white',
            color: '#0b2b5c',
            border: '2px solid #d71920',
            borderRadius: '12px',
            fontSize: '16px',
            fontWeight: 'bold',
            cursor: 'pointer',
            transition: 'all 0.3s'
          }}
          onMouseEnter={(e) => e.target.style.background = '#fff5f5'}
          onMouseLeave={(e) => e.target.style.background = 'white'}
        >
          📍 TRACK MY QUEUE
        </button>
      </div>
    </div>
  );
};

export default Qonnexea;