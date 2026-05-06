import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ticketService from '../services/ticketService';
import qrService from '../services/qrService';
import './Tablet.css';

import qonnexaLogo from '../assets/LOgo QONNEXEA.png';
import backgroundImage from '../assets/image.png';

const Tablet = () => {
  const navigate = useNavigate();
  const [language, setLanguage] = useState('en');
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creatingTicket, setCreatingTicket] = useState(false);
  const [error, setError] = useState('');
  const [qrUrl, setQrUrl] = useState('');

  // Initialize QR service
  useEffect(() => {
    qrService.startAutoRefresh();
    setQrUrl(qrService.getCurrentQRUrl());
    
    qrService.addListener((newToken) => {
      setQrUrl(qrService.getCurrentQRUrl());
    });
    
    return () => {
      qrService.stopAutoRefresh();
    };
  }, []);

  // Load services from API
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError('');
        
        const servicesResponse = await ticketService.getServices();
        
        if (servicesResponse.success && servicesResponse.services) {
          setServices(servicesResponse.services);
        } else {
          setError('Failed to load services');
        }
      } catch (error) {
        console.error('Error loading tablet data:', error);
        setError('Cannot connect to server');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const content = {
    en: {
      welcome: "Welcome to AGB",
      selectService: "Please select your service",
      waiting: "Wait",
      scanCode: "Scan this code to access",
      qonnexea: "QONNEXA",
      trackTurn: "track your turn",
      physicalTicket: "PHYSICAL TICKET"
    },
    fr: {
      welcome: "Bienvenue chez AGB",
      selectService: "Veuillez choisir votre service",
      waiting: "Attente",
      scanCode: "Scannez ce code pour accéder à",
      qonnexea: "QONNEXA",
      trackTurn: "suivez votre tour",
      physicalTicket: "TICKET PHYSIQUE"
    }
  };

  const t = content[language];

  // Get service display name (full name, no abbreviation)
  const getServiceDisplayName = (code) => {
    const serviceNames = {
      'A': { en: 'Account Opening', fr: 'Ouverture de compte' },
      'W': { en: 'Withdrawal', fr: 'Retrait' },
      'D': { en: 'Deposit', fr: 'Dépôt' },
      'L': { en: 'Loan', fr: 'Prêt' },
      'C': { en: 'Complaint', fr: 'Réclamation' },
      'XCH': { en: 'Currency Exchange', fr: 'Change' }
    };
    return serviceNames[code] ? serviceNames[code][language] : code;
  };

  // Service icons
  const getServiceIcon = (code) => {
    const icons = {
      'A': '🏦',
      'W': '💸',
      'D': '💵',
      'L': '📋',
      'C': '💬',
      'XCH': '💱'
    };
    return icons[code] || '🎫';
  };

  const getWaitTimeDisplay = (code) => {
    const baseTimes = {
      'A': 5,
      'W': 3,
      'D': 5,
      'L': 15,
      'C': 10,
      'XCH': 5
    };
    const baseTime = baseTimes[code] || 5;
    return `${baseTime}-${baseTime * 2}`;
  };

  const getSortedServices = () => {
    const order = ['A', 'W', 'D', 'L', 'C', 'XCH'];
    return [...services].sort((a, b) => {
      return order.indexOf(a.name) - order.indexOf(b.name);
    });
  };

const handlePhysicalTicket = async (service) => {
  try {
    setCreatingTicket(true);
    setError('');
    
    // Debug - See what service contains
    console.log('=== DEBUGGING SERVICE OBJECT ===');
    console.log('Full service object:', service);
    console.log('service.name:', service.name);
    console.log('service.code:', service.code);
    
    // Get the service code
    let serviceCode = service.code || service.name;
    
    // If it's a full name, map it to code
    if (serviceCode === 'Account Opening') serviceCode = 'A';
    if (serviceCode === 'Withdrawal') serviceCode = 'W';
    if (serviceCode === 'Deposit') serviceCode = 'D';
    if (serviceCode === 'Loan') serviceCode = 'L';
    if (serviceCode === 'Complaint') serviceCode = 'C';
    if (serviceCode === 'Currency Exchange') serviceCode = 'XCH';
    
    console.log('📡 FINAL SERVICE CODE TO SEND:', serviceCode);
    
    if (!serviceCode) {
      setError('Invalid service - no code found');
      setCreatingTicket(false);
      return;
    }
    
    const response = await ticketService.createNormalTicket(
      serviceCode, 
      'Walk-in Client',
      'physical'
    );
    
    console.log('📡 Ticket response:', response);
    
    if (response.success && response.ticket) {
      navigate('/physical-ticket', { 
        state: { 
          ticket: {
            id: response.ticket.id,
            number: response.ticket.number,
            service: serviceCode,
            code: serviceCode,
            counter: Math.floor(Math.random() * 3) + 1,
            estimated_wait: response.ticket.estimated_wait,
            type: 'physical'
          }
        }
      });
    } else {
      setError('Error creating ticket: ' + (response.error || 'Unknown error'));
    }
  } catch (error) {
    console.error('Exception in handlePhysicalTicket:', error);
    setError('Failed to create ticket. Please try again.');
  } finally {
    setCreatingTicket(false);
  }
};

  return (
    <div className="tablet-container">
      <div className="tablet-background" style={{ backgroundImage: `url(${backgroundImage})` }}></div>
      <div className="background-overlay"></div>
      <div className="tablet-header">
        <div className="logo-section">
          <img src={qonnexaLogo} alt="QONNEXA" className="header-qonnexa-logo-large" />
        </div>
        <div className="welcome-text">
          <h2>{t.welcome}</h2>
        </div>
        <div className="language-section">
          <span className="frenar">FRENAR</span>
          <div className="lang-buttons">
            <button 
              className={`lang-btn ${language === 'en' ? 'active' : ''}`}
              onClick={() => setLanguage('en')}
            >
              EN
            </button>
            <button 
              className={`lang-btn ${language === 'fr' ? 'active' : ''}`}
              onClick={() => setLanguage('fr')}
            >
              FR
            </button>
          </div>
        </div>
      </div>
      <div className="tablet-main">
        <div className="services-panel glass-effect">
          <h3 className="services-title">{t.selectService}</h3>
          
          {error && (
            <div className="error-message">
              {error}
              <button onClick={() => setError('')}>✕</button>
            </div>
          )}
          
          <div className="services-grid">
            {loading ? (
              <div className="loading-spinner">Loading services...</div>
            ) : (
              getSortedServices().map((service) => (
                <button 
                  key={service.id} 
                  className="service-card" 
                  onClick={() => handlePhysicalTicket(service)}
                  disabled={creatingTicket}
                >
                  <span className="service-icon">{getServiceIcon(service.name)}</span>
                  <span className="service-name">{getServiceDisplayName(service.name)}</span>
                  <span className="service-wait">{t.waiting}: {getWaitTimeDisplay(service.name)} min</span>
                  <span className="ticket-type-badge physical">{t.physicalTicket}</span>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="qr-panel glass-effect">
          <p className="scan-text">{t.scanCode}</p>
          <p className="virtual-label">VIRTUAL TICKETS</p>
          
          <div className="qr-container">
            <div className="qr-code">
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrUrl)}`} 
                alt="QR Code"
                className="qr-image"
              />
            </div>
            <div className="qr-brand">
              <span className="qr-brand-name">QONNEXA</span>
              <span className="qr-brand-tagline">{t.trackTurn}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Tablet;
