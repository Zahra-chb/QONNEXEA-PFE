// frontend/src/pages/CreateTicket.jsx

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ticketService from '../services/ticketService';
import agbLogo from '../assets/agb-logo.png';
import ticketOnlineImage from '../assets/ticketonline.png';
import './CreateTicket.css';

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
        const response = await ticketService.getServices();
        
        if (response.success && response.services && response.services.length > 0) {
          setServices(response.services);
          setError('');
        } else {
          setError('No services available');
        }
      } catch (err) {
        console.error('Error in loadServices:', err);
        setError('Cannot connect to backend.');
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
      
      const response = await ticketService.createNormalTicket(
        service.name,
        'Mobile User',
        'virtual'
      );
      
      if (response.success && response.ticket) {
        const ticketToSave = {
          id: response.ticket.id,
          number: response.ticket.number,
          service: response.ticket.service,
          service_code: service.name,
          position_in_queue: response.ticket.position_in_queue || 1,
          estimated_wait: response.ticket.estimated_wait,
          code: service.name,
          ticket_number: response.ticket.number
        };
        
        localStorage.setItem('currentTicket', JSON.stringify(ticketToSave));
        navigate('/queue', { state: { ticket: response.ticket } });
      } else {
        setError(response.error || 'Error creating ticket');
      }
    } catch (err) {
      setError('Failed to create ticket. Please try again.');
    } finally {
      setCreating(false);
    }
  };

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

  const sortedServices = () => {
    const order = ['A', 'W', 'D', 'L', 'C', 'XCH'];
    return [...services].sort((a, b) => {
      return order.indexOf(a.name) - order.indexOf(b.name);
    });
  };

  if (loading) {
    return (
      <div className="create-ticket-page">
        <div className="loading-spinner">Loading services...</div>
      </div>
    );
  }

  return (
    <div className="create-ticket-page">
      {/* Navbar */}
      <nav className="create-ticket-navbar">
        <div className="nav-logo-section">
          <img src={agbLogo} alt="AGB" className="nav-logo" />
          <div className="nav-text">
            <h1 className="nav-title">QONNEXA</h1>
            <p className="nav-subtitle">Smart Queue Management System</p>
          </div>
        </div>
      </nav>

      {/* Main Content - Horizontal Split */}
      <div className="create-ticket-main">
        {/* Left Side - Services */}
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

        {/* Right Side - Animated Image */}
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