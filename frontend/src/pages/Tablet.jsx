// frontend/src/pages/Tablet.jsx

import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import ticketService from '../services/ticketService';
import qrService from '../services/qrService';
import './Tablet.css';

// Import images and video from src/assets
//import agbLogo from '../assets/AGBLOGO.png';
import qonnexaLogo from '../assets/LOgo QONNEXEA.png';
import backgroundImage from '../assets/image.png';
import welcomeVideo from '../assets/wellcom.mp4';

const Tablet = () => {
  const navigate = useNavigate();
  const [language, setLanguage] = useState('en');
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creatingTicket, setCreatingTicket] = useState(false);
  const [error, setError] = useState('');
  const [qrUrl, setQrUrl] = useState('');
  const [showVideo, setShowVideo] = useState(true);
  const videoRef = useRef(null);

  // Handle video end
  const handleVideoEnd = () => {
    setShowVideo(false);
  };

  // Handle click on video - go to tablet immediately
  const handleVideoClick = () => {
    if (videoRef.current) {
      videoRef.current.pause();
    }
    setShowVideo(false);
  };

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
      'A': '👤',
      'W': '💰',
      'D': '💵',
      'L': '🏦',
      'C': '💬',
      'XCH': '💱'
    };
    return icons[code] || '🏢';
  };

  const getWaitTimeDisplay = (code) => {
    const baseTimes = {
      'A': 10,
      'W': 3,
      'D': 5,
      'L': 20,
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
      
      const serviceCode = service.name;
      
      const response = await ticketService.createNormalTicket(
        serviceCode, 
        'Walk-in Client',
        'physical'
      );
      
      if (response.success && response.ticket) {
        navigate('/physical-ticket', { 
          state: { 
            ticket: {
              id: response.ticket.id,
              number: response.ticket.number,
              service: getServiceDisplayName(serviceCode),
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
      setError('Failed to create ticket. Please try again.');
    } finally {
      setCreatingTicket(false);
    }
  };

  // Video Welcome Screen
  if (showVideo) {
    return (
      <div className="video-welcome-screen" onClick={handleVideoClick}>
        <div className="video-container">
          <video 
            ref={videoRef}
            src={welcomeVideo}
            autoPlay 
            muted={false}
            playsInline
            className="welcome-video"
            onEnded={handleVideoEnd}
          />
          <div className="video-overlay"></div>
        </div>
        
        <div className="tap-to-skip">
          <span>Tap anywhere to skip →</span>
        </div>
      </div>
    );
  }

  // Main Tablet Interface
  return (
    <div className="tablet-container">
      <div className="tablet-background" style={{ backgroundImage: `url(${backgroundImage})` }}></div>
      <div className="background-overlay"></div>
<div className="tablet-header">
  <div className="logo-section">
    {/* ONLY QONNEXA LOGO - LARGER AND VISIBLE */}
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
              getSortedServices().map((service) => {
                const fullName = getServiceDisplayName(service.name);
                return (
                  <button 
                    key={service.id} 
                    className="service-card" 
                    onClick={() => handlePhysicalTicket(service)}
                    disabled={creatingTicket}
                  >
                    <span className="service-icon">{getServiceIcon(service.name)}</span>
                    {/* REMOVED abbreviation - only full name */}
                    <span className="service-name">{fullName}</span>
                    <span className="service-wait">{t.waiting}: {getWaitTimeDisplay(service.name)} min</span>
                    <span className="ticket-type-badge physical">{t.physicalTicket}</span>
                  </button>
                );
              })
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