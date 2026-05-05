// frontend/src/pages/VipDashboard.jsx

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import { API_URL } from '../config';
import agbLogo from '../assets/AGBLOGO.png';
import './VipDashboard.css';

const getServiceDisplayName = (code) => {
  const names = {
    'A': 'Account Opening',
    'W': 'Withdrawal',
    'D': 'Deposit',
    'L': 'Loan',
    'C': 'Complaint',
    'XCH': 'Currency Exchange'
  };
  return names[code] || code;
};

const VipDashboard = ({ user, onLogout }) => {
  const [showAppointmentForm, setShowAppointmentForm] = useState(false);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bookedSlots, setBookedSlots] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const notificationPanelRef = useRef(null);
  const sidebarRef = useRef(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const [clientAppointments, setClientAppointments] = useState({
    waiting: [],
    accepted: [],
    cancelled: []
  });
  
  const [formData, setFormData] = useState({
  serviceId: '',
  serviceCode: '',
  date: new Date().toISOString().split('T')[0],  // Set today's date as default
  time: '',
  branch: 'Algiers Main',
  notes: ''
});
  
  const getToken = () => localStorage.getItem('token') || localStorage.getItem('auth_token');
  
  // Close sidebar when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (mobileMenuOpen && sidebarRef.current && !sidebarRef.current.contains(event.target)) {
        // Don't close if clicking on the menu button
        if (!event.target.closest('.vip-menu-btn')) {
          setMobileMenuOpen(false);
        }
      }
    };
    
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [mobileMenuOpen]);
  
  const refreshAppointments = useCallback(async () => {
    try {
      const token = getToken();
      const response = await fetch(`${API_URL}/api/vip/appointments`, {
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      const data = await response.json();
      
      if (data.success) {
        const allAppointments = data.appointments || [];
        const userAppointments = allAppointments.filter(apt => apt.user_id === user?.id);
        
        const waiting = userAppointments.filter(apt => 
          apt.confirmation_status === 'pending' && apt.status !== 'cancelled'
        );
        const accepted = userAppointments.filter(apt => 
          apt.confirmation_status === 'confirmed' && apt.status !== 'cancelled'
        );
        const cancelled = userAppointments.filter(apt => 
          apt.confirmation_status === 'cancelled' || apt.status === 'cancelled'
        );
        
        setClientAppointments({ waiting, accepted, cancelled });
      }
    } catch (err) {
      console.error('Error fetching appointments:', err);
    }
  }, [user?.id]);
  
  const formatDateTimeFrench = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Date invalide';
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }) + ' à ' + date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };
  
  const loadServices = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/services`);
      const data = await response.json();
      if (data.success && data.services) {
        setServices(data.services);
      }
    } catch (err) {
      console.error('Error loading services:', err);
    }
  }, []);
  
  const loadNotifications = useCallback(async () => {
    try {
      const token = getToken();
      const response = await fetch(`${API_URL}/api/notifications`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      
      if (data.success) {
        setNotifications(data.notifications || []);
        const unread = (data.notifications || []).filter(n => n.status === 'pending' || n.is_read === false).length;
        setUnreadCount(unread);
      }
    } catch (err) {
      console.error('Error loading notifications:', err);
    }
  }, []);
  
  const markAsRead = async (id) => {
    try {
      const token = getToken();
      await fetch(`${API_URL}/api/notifications/${id}/read`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      setNotifications(prev => {
        const notification = prev.find(n => n.id === id);
        const wasUnread = notification && (notification.status === 'pending' || !notification.is_read);
        
        if (wasUnread) {
          setUnreadCount(prevCount => Math.max(0, prevCount - 1));
        }
        
        return prev.map(n => 
          n.id === id ? { ...n, status: 'read', is_read: true } : n
        );
      });
    } catch (err) {
      console.error('Error marking as read:', err);
    }
  };
  
  const clearAllNotifications = async () => {
    if (!window.confirm('Delete all notifications? This cannot be undone.')) return;
    try {
      const token = getToken();
      await fetch(`${API_URL}/api/notifications/clear-all`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setNotifications([]);
      setUnreadCount(0);
      setShowNotifications(false);
    } catch (err) {
      console.error('Error clearing notifications:', err);
    }
  };
  
  const loadBookedSlots = useCallback(async (date, serviceId) => {
    try {
      const token = getToken();
      const response = await fetch(
        `${API_URL}/api/vip/available-slots?date=${date}&serviceId=${serviceId}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );
      const data = await response.json();
      
      if (data.success) {
        const normalizedBookedSlots = (data.bookedSlots || []).map(slot => slot.substring(0, 5));
        setBookedSlots(normalizedBookedSlots);
      }
    } catch (err) {
      console.error('Error loading slots:', err);
    }
  }, []);
  
  useEffect(() => {
    if (formData.date && formData.serviceId) {
      loadBookedSlots(formData.date, formData.serviceId);
      setFormData(prev => ({ ...prev, time: '' }));
    }
  }, [formData.date, formData.serviceId, loadBookedSlots]);
  
// WebSocket connection - VERSION CORRIGÉE AVEC NOTIFICATIONS
useEffect(() => {
  const token = getToken();
  if (!token) {
    console.log('❌ No token, cannot connect WebSocket');
    return;
  }
  
  console.log('🔌 VIP WebSocket connecting...');
  
  const newSocket = io(API_URL, {
    transports: ['websocket', 'polling'],
    withCredentials: true,
    auth: { token }
  });
  
  newSocket.on('connect', () => {
    console.log('🟢 VIP WebSocket connected');
    if (user?.id) {
      newSocket.emit('join', user.id);
      newSocket.emit('track-appointments', user.id);
      console.log(`📡 VIP joined room user_${user.id}`);
      setTimeout(() => {
        refreshAppointments();
        loadNotifications();
      }, 500);
    }
  });
  
  newSocket.on('disconnect', () => {
    console.log('🔴 VIP WebSocket disconnected');
  });
  
  newSocket.on('connect_error', (err) => {
    console.error('❌ WebSocket connection error:', err.message);
  });
  
  // ✅ CES 4 LISTENERS SONT POUR LES NOTIFICATIONS
  newSocket.on('new_notification', (notification) => {
    console.log('📢 VIP received notification:', notification);
    setNotifications(prev => [notification, ...prev]);
    setUnreadCount(prev => prev + 1);
    
    // Afficher la notification dans le navigateur
    if (Notification.permission === 'granted') {
      new Notification(notification.title, {
        body: notification.message,
        icon: '/vip-icon.png'
      });
    }
    refreshAppointments();
  });
  
  newSocket.on('appointment_confirmed', (data) => {
    console.log('✅ Appointment confirmed via WebSocket:', data);
    refreshAppointments();
    loadNotifications();
  });
  
  newSocket.on('appointment_cancelled', (data) => {
    console.log('❌ Appointment cancelled via WebSocket:', data);
    refreshAppointments();
    loadNotifications();
  });
  
  newSocket.on('appointment_updated', (data) => {
    console.log('🔄 Appointment updated via WebSocket:', data);
    refreshAppointments();
  });
  
  newSocket.on('appointment_created', (data) => {
    console.log('📅 Appointment created via WebSocket:', data);
    if (data.userId === user?.id) {
      refreshAppointments();
      loadNotifications();
    }
  });
  
  return () => { 
    if (newSocket) newSocket.disconnect();
  };
}, [user?.id, refreshAppointments, loadNotifications]);

  useEffect(() => {
    refreshAppointments();
    loadServices();
    loadNotifications();
  }, [refreshAppointments, loadServices, loadNotifications]);
  
  const branches = ['Algiers Main', 'Chéraga', 'Dely Ibrahim', 'Hydra', 'Bab Ezzouar'];
  const timeSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'];
  const today = new Date().toISOString().split('T')[0];
  
  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };
  
  const handleSubmitAppointment = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      const token = getToken();
      const appointmentDateTime = `${formData.date}T${formData.time}:00`;
      
      const response = await fetch(`${API_URL}/api/vip/appointment/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          serviceId: formData.serviceId,
          scheduledTime: appointmentDateTime,
          notes: formData.notes
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert('✅ Appointment request sent! An admin will review it shortly.');
        setShowAppointmentForm(false);
        setFormData({
          serviceId: '',
          serviceCode: '',
          date: '',
          time: '',
          branch: 'Algiers Main',
          notes: ''
        });
        await refreshAppointments();
      } else {
        setError(data.error || 'Failed to book appointment');
      }
    } catch (err) {
      console.error('Error booking appointment:', err);
      setError('Failed to book appointment');
    } finally {
      setLoading(false);
    }
  };
  
  const getServiceName = (serviceId) => {
    const service = services.find(s => s.id === serviceId);
    return service ? (service.name || service.code || serviceId) : serviceId;
  };
  
  const totalAppointments = clientAppointments.waiting.length + clientAppointments.accepted.length + clientAppointments.cancelled.length;

  const NotificationBell = () => (
    <div className="vip-notification-bell" ref={notificationPanelRef}>
      <button onClick={() => setShowNotifications(!showNotifications)} className="vip-bell-btn">
        🔔
        {unreadCount > 0 && <span className="vip-bell-badge">{unreadCount}</span>}
      </button>
      
      {showNotifications && (
        <div className="vip-notification-panel">
          <div className="vip-notification-header">
            <span>🔔 Notifications ({unreadCount} new)</span>
            {notifications.length > 0 && (
              <button onClick={clearAllNotifications} className="vip-notification-clear">Clear All</button>
            )}
          </div>
          
          {notifications.length === 0 ? (
            <div className="vip-notification-empty">No notifications</div>
          ) : (
            notifications.map(notif => (
              <div key={notif.id} onClick={() => markAsRead(notif.id)} className={`vip-notification-item ${!notif.is_read ? 'unread' : ''}`}>
                <p>{notif.message}</p>
                <span>{new Date(notif.createdAt).toLocaleString()}</span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );

  const renderAppointments = () => (
    <div className="vip-appointments-container">
      {/* Welcome Section with Menu Button */}
      <div className="vip-welcome-section">
        <div className="vip-welcome-left">
          <div className="vip-menu-btn-wrapper">
            <button 
              className="vip-menu-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              ☰
            </button>
            <div>
              <h1 className="vip-greeting">Welcome back, <span className="vip-name">{user?.first_name || 'VIP'}</span></h1>
              <p className="vip-subtitle">Manage your VIP appointments and track your requests.</p>
            </div>
          </div>
        </div>
        <div className="vip-header-actions">
          <NotificationBell />
          <button onClick={() => setShowAppointmentForm(true)} className="vip-book-btn">
            + New Appointment
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="vip-stats-grid">
        <div className="vip-stat-card">
          <div className="vip-stat-icon">📅</div>
          <div className="vip-stat-info">
            <div className="vip-stat-value">{totalAppointments}</div>
            <div className="vip-stat-label">Total Appointments</div>
          </div>
        </div>
        <div className="vip-stat-card">
          <div className="vip-stat-icon">⏳</div>
          <div className="vip-stat-info">
            <div className="vip-stat-value">{clientAppointments.waiting.length}</div>
            <div className="vip-stat-label">Pending</div>
          </div>
        </div>
        <div className="vip-stat-card">
          <div className="vip-stat-icon">✅</div>
          <div className="vip-stat-info">
            <div className="vip-stat-value">{clientAppointments.accepted.length}</div>
            <div className="vip-stat-label">Confirmed</div>
          </div>
        </div>
      </div>

      {/* 3 Columns */}
      <div className="vip-columns">
        {/* Pending Column */}
        <div className="vip-column pending">
          <div className="vip-column-header">
            <span className="vip-column-icon">⏳</span>
            <h3>Pending</h3>
            <span className="vip-column-count">{clientAppointments.waiting.length}</span>
          </div>
          <div className="vip-column-content">
            {clientAppointments.waiting.length === 0 ? (
              <div className="vip-empty-state">No pending appointments</div>
            ) : (
              clientAppointments.waiting.map(apt => (
                <div key={apt.id} className="vip-appointment-card pending">
                  <div className="vip-card-service">{getServiceDisplayName(apt.service?.code) || getServiceName(apt.service_id)}</div>
                  <div className="vip-card-date">{formatDateTimeFrench(apt.scheduled_time)}</div>
                  <div className="vip-card-status waiting">Awaiting confirmation</div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Confirmed Column */}
        <div className="vip-column confirmed">
          <div className="vip-column-header">
            <span className="vip-column-icon">✅</span>
            <h3>Confirmed</h3>
            <span className="vip-column-count">{clientAppointments.accepted.length}</span>
          </div>
          <div className="vip-column-content">
            {clientAppointments.accepted.length === 0 ? (
              <div className="vip-empty-state">No confirmed appointments</div>
            ) : (
              clientAppointments.accepted.map(apt => (
                <div key={apt.id} className="vip-appointment-card confirmed">
                  <div className="vip-card-service">{getServiceDisplayName(apt.service?.code) || getServiceName(apt.service_id)}</div>
                  <div className="vip-card-date">{formatDateTimeFrench(apt.scheduled_time)}</div>
                  {apt.advisor?.user && (
                    <div className="vip-card-advisor">Advisor: {apt.advisor.user.first_name} {apt.advisor.user.last_name}</div>
                  )}
                  <div className="vip-card-status confirmed">✓ Confirmed</div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Cancelled Column */}
        <div className="vip-column cancelled">
          <div className="vip-column-header">
            <span className="vip-column-icon">❌</span>
            <h3>Cancelled</h3>
            <span className="vip-column-count">{clientAppointments.cancelled.length}</span>
          </div>
          <div className="vip-column-content">
            {clientAppointments.cancelled.length === 0 ? (
              <div className="vip-empty-state">No cancelled appointments</div>
            ) : (
              clientAppointments.cancelled.map(apt => (
                <div key={apt.id} className="vip-appointment-card cancelled">
                  <div className="vip-card-service">{getServiceDisplayName(apt.service?.code) || getServiceName(apt.service_id)}</div>
                  <div className="vip-card-date">{formatDateTimeFrench(apt.scheduled_time)}</div>
                  {apt.cancellation_reason && (
                    <div className="vip-card-reason">{apt.cancellation_reason}</div>
                  )}
                  <div className="vip-card-status cancelled">Cancelled</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );

  const renderAppointmentForm = () => (
    <div className="vip-modal-overlay" onClick={() => setShowAppointmentForm(false)}>
      <div className="vip-modal" onClick={(e) => e.stopPropagation()}>
        <div className="vip-modal-header">
          <h2>Schedule Appointment</h2>
          <button className="vip-modal-close" onClick={() => setShowAppointmentForm(false)}>×</button>
        </div>
        
        {error && <div className="vip-error">{error}</div>}
        
        <form onSubmit={handleSubmitAppointment}>
          <div className="vip-form-group">
            <label>Service *</label>
            <select name="serviceId" value={formData.serviceId} onChange={handleInputChange} required>
              <option value="">Select a service</option>
              {services.map(s => (
                <option key={s.id} value={s.id}>{getServiceDisplayName(s.name)}</option>
              ))}
            </select>
          </div>
          
<div className="vip-form-group">
  <label>Date *</label>
  <div className="vip-date-wrapper">
    <input 
      type="date" 
      name="date" 
      id="appointment-date"
      value={formData.date} 
      onChange={(e) => {
        setFormData({ ...formData, date: e.target.value, time: '' });
      }} 
      required 
      min={today}
      className="vip-date-input"
    />
    <button 
      type="button"
      className="vip-date-icon-btn"
      onClick={() => {
        const dateInput = document.getElementById('appointment-date');
        if (dateInput) {
          dateInput.showPicker();
        }
      }}
    >
      📅
    </button>
  </div>
</div>
          
          {formData.date && (
            <div className="vip-form-group">
              <label>Available Time Slots *</label>
              <div className="vip-time-slots">
                {timeSlots.map(time => {
                  const now = new Date();
                  const [hours, minutes] = time.split(':');
                  const slotDateTime = new Date(formData.date);
                  slotDateTime.setHours(parseInt(hours), parseInt(minutes), 0);
                  const isPast = slotDateTime < now;
                  const isBooked = bookedSlots.includes(time);
                  const isDisabled = isBooked || isPast;
                  const isSelected = formData.time === time;
                  
                  return (
                    <button
                      key={time}
                      type="button"
                      onClick={() => !isDisabled && setFormData({...formData, time})}
                      disabled={isDisabled}
                      className={`vip-time-slot ${isSelected ? 'selected' : ''} ${isDisabled ? 'disabled' : ''}`}
                    >
                      {time}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          
          <div className="vip-form-group">
            <label>Branch *</label>
            <select name="branch" value={formData.branch} onChange={handleInputChange} required>
              {branches.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
          
          <div className="vip-form-group">
            <label>Notes (optional)</label>
            <textarea name="notes" value={formData.notes} onChange={handleInputChange} rows="3" placeholder="Any special requests?" />
          </div>
          
          <div className="vip-modal-actions">
            <button type="button" onClick={() => setShowAppointmentForm(false)} className="vip-btn-cancel">Cancel</button>
            <button type="submit" disabled={loading || !formData.time} className="vip-btn-submit">
              {loading ? 'Scheduling...' : 'Confirm Appointment →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return (
    <div className="vip-dashboard">
      {/* Sidebar */}
      <div ref={sidebarRef} className={`vip-sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="vip-sidebar-header">
          <div className="vip-logo-area">
            <img src={agbLogo} alt="AGB" className="vip-sidebar-logo" />
            <div className="vip-logo-text">
              <h2>QONNEXA</h2>
              <p>VIP Portal</p>
            </div>
          </div>
        </div>

        <div className="vip-user-info">
          <div className="vip-avatar">⭐</div>
          <div className="vip-user-name">{user?.first_name} {user?.last_name}</div>
          <div className="vip-user-role">Premium VIP Client</div>
        </div>

        <nav className="vip-sidebar-nav">
          <button className="vip-nav-item active">
            <span className="vip-nav-icon">📅</span>
            <span className="vip-nav-label">Appointments</span>
          </button>
          <button onClick={onLogout} className="vip-nav-item logout">
            <span className="vip-nav-icon">🚪</span>
            <span className="vip-nav-label">Logout</span>
          </button>
        </nav>
      </div>

      {/* Overlay for mobile */}
      <div 
        className={`vip-sidebar-overlay ${mobileMenuOpen ? 'open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      ></div>

      {/* Main Content */}
      <div className={`vip-main ${mobileMenuOpen ? 'blur-background' : ''}`}>
        {renderAppointments()}
      </div>

      {showAppointmentForm && renderAppointmentForm()}
    </div>
  );
};

export default VipDashboard;