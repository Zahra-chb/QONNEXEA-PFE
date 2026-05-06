// frontend/src/pages/CreateTicket.jsx

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import agbLogo from '../assets/agb-logo.png';
import ticketOnlineImage from '../assets/ticketonline.png';
import './CreateTicket.css';

import { API_URL } from '../config';

// Mapping function for service names to codes
const getServiceCodeFromName = (serviceName) => {
  const mapping = {
    'Account Opening': 'A',
    'Withdrawal': 'W',
    'Deposit': 'D',
    'Loan': 'L',
    'Complaint': 'C',
    'Currency Exchange': 'XCH'
  };
  return mapping[serviceName] || serviceName;
};

// Get display info for services
const getServiceDisplay = (serviceCode) => {
  const serviceMap = {
    'A': { name: 'Account Opening', icon: '👤', time: '30 min' },
    'W': { name: 'Withdrawal', icon: '💰', time: '5 min' },
    'D': { name: 'Deposit', icon: '💵', time: '10 min' },
    'L': { name: 'Loan', icon: '🏦', time: '45 min' },
    'C': { name: 'Complaint', icon: '💬', time: '20 min' },
    'XCH': { name: 'Currency Exchange', icon: '💱', time: '20 min' }
  };
  return serviceMap[serviceCode] || { name: serviceCode, icon: '🏢', time: '15 min' };
};

const CreateTicket = () => {
  const navigate = useNavigate();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadServices = async () => {
      try {
        setLoading(true);
        console.log('📡 Fetching from:', `${API_URL}/api/services`);
        const response = await fetch(`${API_URL}/api/services`);
        const data = await response.json();
        console.log('📡 Response:', data);
        
        if (data.success && data.services && data.services.length > 0) {
          setServices(data.services);
          setError('');
        } else {
          setError('No services available');
        }
      } catch (err) {
        console.error('Error in loadServices:', err);
        setError('Cannot connect to backend. Please make sure backend is running on port 5000');
      } finally {
        setLoading(false);
      }
    };

    loadServices();
  }, []);

  const handleServiceClick = async (service) => {
    if (creating) return;
    
    try {
      setCreating(true);
      setError('');
      
      // FIX: Convert full name to code using the mapping function
      const serviceCode = getServiceCodeFromName(service.name);
      console.log('📡 Service code being sent:', serviceCode);
      
      if (!serviceCode) {
        setError('Service code is missing for this service');
        setCreating(false);
        return;
      }
      
      const requestBody = { 
        serviceCode: serviceCode, 
        customerName: 'Mobile User', 
        ticketType: 'virtual' 
      };
      
      console.log('📡 Request body:', requestBody);
      
      const response = await fetch(`${API_URL}/api/tickets/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });
      
      const data = await response.json();
      console.log('📡 Ticket response:', data);
      
      if (data.success && data.ticket) {
        const ticketToSave = {
          id: data.ticket.id,
          number: data.ticket.number,
          service: serviceCode,
          service_code: serviceCode,
          position_in_queue: data.ticket.position_in_queue || 1,
          estimated_wait: data.ticket.estimated_wait,
          code: serviceCode,
          ticket_number: data.ticket.number
        };
        
        localStorage.setItem('currentTicket', JSON.stringify(ticketToSave));
        navigate(`/track-queue/${data.ticket.number}`, { state: { ticket: data.ticket } });
      } else {
        setError(data.error || 'Error creating ticket');
      }
    } catch (err) {
      console.error('Error:', err);
      setError('Failed to create ticket. Please try again.');
    } finally {
      setCreating(false);
    }
  };

  const sortedServices = () => {
    const order = ['A', 'W', 'D', 'L', 'C', 'XCH'];
    return [...services].sort((a, b) => {
      return order.indexOf(a.name) - order.indexOf(b.name);
    });
  };

  if (loading) {
    return (
      <div className="create-ticket-page">
        <div className="loading-spinner" style={{ textAlign: 'center', padding: '50px' }}>
          Loading services...
        </div>
      </div>
    );
  }

  return (
    <div className="create-ticket-page">
      <nav className="create-ticket-navbar">
        <div className="nav-logo-section">
          <img src={agbLogo} alt="AGB" className="nav-logo" />
          <div className="nav-text">
            <h1 className="nav-title">QONNEXA</h1>
            <p className="nav-subtitle">Smart Queue Management System</p>
          </div>
        </div>
      </nav>

      <div className="create-ticket-main">
        <div className="services-container">
          <h2 className="services-title">Choose Your Service</h2>
          
          {error && (
            <div className="error-message">
              {error}
              <button onClick={() => setError('')}>✕</button>
            </div>
          )}

          {services.length === 0 ? (
            <div className="error-message">No services available. Please check backend.</div>
          ) : (
            <div className="services-grid">
              {sortedServices().map((service) => {
                const display = getServiceDisplay(service.name);
                return (
                  <button
                    key={service.id}
                    onClick={() => handleServiceClick(service)}
                    className="service-card"
                    disabled={creating}
                  >
                    <span className="service-icon">{display.icon}</span>
                    <span className="service-name">{display.name}</span>
                    <span className="service-time">{display.time}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="illustration-container">
          <div className="animated-image-wrapper">
            <img 
              src={ticketOnlineImage} 
              alt="Online Ticket" 
              className="animated-ticket-image"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateTicket;