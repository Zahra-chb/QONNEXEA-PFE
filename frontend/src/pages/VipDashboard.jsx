// frontend/src/pages/VipDashboard.jsx - Updated for real-time updates

import React, { useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import { API_URL } from '../config';

const getServiceFullName = (code) => {
  const names = {
    'A': 'Account Opening',
    'C': 'Complaint',
    'D': 'Deposit',
    'L': 'Loan',
    'W': 'Withdrawal',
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
  const [connected, setConnected] = useState(false);
  const [socket, setSocket] = useState(null);
  
  // Appointments organized by status
  const [clientAppointments, setClientAppointments] = useState({
    waiting: [],
    accepted: [],
    cancelled: []
  });
  
  // Form state
  const [formData, setFormData] = useState({
    serviceId: '',
    serviceCode: '',
    date: '',
    time: '',
    branch: 'Algiers Main',
    notes: ''
  });
  
  const getToken = () => localStorage.getItem('token') || localStorage.getItem('auth_token');
  
  // Format datetime
  const formatDateTimeFrench = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }) + ' at ' + date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };
  
  // Fetch client appointments
 const fetchClientAppointments = useCallback(async () => {
  try {
    const token = getToken();
    console.log('🔑 Fetching appointments...');
    
    const response = await fetch(`${API_URL}/api/vip/appointments`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    console.log('📥 Appointments response:', data);
    
    if (data.success) {
      const allAppointments = data.appointments || [];
      
      // Sauvegarde dans localStorage
      localStorage.setItem('vip_appointments', JSON.stringify(allAppointments));
      localStorage.setItem('vip_appointments_last_update', new Date().toISOString());
      
      const waiting = allAppointments.filter(apt => apt.confirmation_status === 'pending');
      const accepted = allAppointments.filter(apt => apt.confirmation_status === 'confirmed');
      const cancelled = allAppointments.filter(apt => apt.confirmation_status === 'cancelled');
      
      console.log(`✅ Waiting: ${waiting.length}, Accepted: ${accepted.length}, Cancelled: ${cancelled.length}`);
      
      setClientAppointments({ waiting, accepted, cancelled });
    }
  } catch (err) {
    console.error('Error fetching appointments:', err);
    
    // En cas d'erreur, charge depuis localStorage
    const saved = localStorage.getItem('vip_appointments');
    if (saved) {
      try {
        const allAppointments = JSON.parse(saved);
        setClientAppointments({
          waiting: allAppointments.filter(apt => apt.confirmation_status === 'pending'),
          accepted: allAppointments.filter(apt => apt.confirmation_status === 'confirmed'),
          cancelled: allAppointments.filter(apt => apt.confirmation_status === 'cancelled')
        });
        console.log('📦 Loaded from localStorage');
      } catch(e) {}
    }
  }
}, []);
  
  // Load services
  const loadServices = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/services`);
      const data = await response.json();
      if (data.success && data.services) {
        setServices(data.services);
      } else if (data.services) {
        setServices(data.services);
      }
    } catch (err) {
      console.error('Error loading services:', err);
    }
  }, []);
  
  // Load notifications
  const loadNotifications = useCallback(async () => {
    try {
      const token = getToken();
      const response = await fetch(`${API_URL}/api/notifications?unreadOnly=true&_=${Date.now()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setNotifications(data.notifications || []);
        setUnreadCount(data.notifications?.length || 0);
      }
    } catch (err) {
      console.error('Error loading notifications:', err);
    }
  }, []);
  
  // Mark notification as read
  const markAsRead = async (id) => {
    try {
      const token = getToken();
      await fetch(`${API_URL}/api/notifications/${id}/read`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setNotifications(prev => prev.filter(n => n.id !== id));
      setUnreadCount(prev => prev - 1);
    } catch (err) {
      console.error('Error marking as read:', err);
    }
  };
  
  // Clear all notifications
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
  
  // Load booked slots
  const loadBookedSlots = async (date, serviceId) => {
    try {
      const token = getToken();
      const response = await fetch(
        `${API_URL}/api/vip/available-slots?date=${date}&serviceId=${serviceId}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );
      const data = await response.json();
      if (data.success) {
        setBookedSlots(data.bookedSlots || []);
      }
    } catch (err) {
      console.error('Error loading slots:', err);
    }
  };
  
  // Setup WebSocket for real-time updates
  useEffect(() => {
    const token = getToken();
    if (!token) return;
    
    const newSocket = io(API_URL, {
      transports: ['websocket', 'polling'],
      withCredentials: true,
      auth: { token }
    });
    
    // Dans le useEffect du WebSocket, ajoute ces listeners:

newSocket.on('connect', () => {
  console.log('✅ VIP WebSocket connected');
  setConnected(true);
  
  // Rejoindre la room des appointments pour ce user
  if (user?.id) {
    newSocket.emit('track-appointments', user.id);
  }
});

// Écouter les mises à jour des appointments
newSocket.on('appointment_updated', (data) => {
  console.log('📢 Appointment updated:', data);
  fetchClientAppointments();
  loadNotifications();
});

// Écouter les nouveaux appointments créés
newSocket.on('appointment_created', () => {
  console.log('📢 New appointment created');
  fetchClientAppointments();
});

// Écouter les notifications
newSocket.on(`notification_${user?.id}`, (notification) => {
  console.log('📢 New notification:', notification);
  setNotifications(prev => [notification, ...prev]);
  setUnreadCount(prev => prev + 1);
  
  // Rafraîchir les appointments aussi
  fetchClientAppointments();
});
    
    newSocket.on('disconnect', () => {
      console.log('🔴 VIP WebSocket disconnected');
      setConnected(false);
    });
    
    // Listen for appointment updates specific to this client
    newSocket.on(`appointment_${user?.id}`, (data) => {
      console.log('📢 Your appointment was updated:', data);
      fetchClientAppointments();
      
      // Show notification popup
      if (data.action === 'confirmed') {
        alert(`✅ Your appointment for ${data.appointment?.service_name || 'service'} has been ACCEPTED!`);
      } else if (data.action === 'cancelled') {
        alert(`❌ Your appointment for ${data.appointment?.service_name || 'service'} has been CANCELLED. Reason: ${data.appointment?.cancellation_reason || 'No reason provided'}`);
      }
    });
    
    // Listen for general appointment updates
    newSocket.on('appointment_updated', (data) => {
      console.log('📢 Appointment updated:', data);
      fetchClientAppointments();
    });
    
    // Listen for new notifications
    newSocket.on(`notification_${user?.id}`, (notification) => {
      console.log('📢 New notification:', notification);
      setNotifications(prev => [notification, ...prev]);
      setUnreadCount(prev => prev + 1);
      
      // Show browser notification
      if (Notification.permission === 'granted') {
        new Notification(notification.title, {
          body: notification.message,
          icon: '/vip-icon.png'
        });
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission();
      }
    });
    
    setSocket(newSocket);
    
    return () => {
      if (newSocket) newSocket.disconnect();
    };
  }, [user?.id, fetchClientAppointments]);
  
  // Initial data load
  useEffect(() => {
    fetchClientAppointments();
    loadServices();
    loadNotifications();
    
    const interval = setInterval(() => {
      if (!connected) {
        fetchClientAppointments();
        loadNotifications();
      }
    }, 30000);
    
    return () => clearInterval(interval);
  }, [fetchClientAppointments, loadServices, loadNotifications, connected]);
  
  // Load booked slots when date or service changes
  useEffect(() => {
    if (formData.date && formData.serviceId) {
      loadBookedSlots(formData.date, formData.serviceId);
    }
  }, [formData.date, formData.serviceId]);
  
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
        fetchClientAppointments();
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
  
  // Notification Bell Component
  const NotificationBell = () => (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setShowNotifications(!showNotifications)}
        style={{
          background: 'transparent',
          border: 'none',
          fontSize: '24px',
          cursor: 'pointer',
          position: 'relative',
          marginRight: '15px'
        }}
      >
        🔔
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute',
            top: '-5px',
            right: '-5px',
            background: '#D71920',
            color: 'white',
            borderRadius: '50%',
            padding: '2px 6px',
            fontSize: '12px',
            minWidth: '18px',
            textAlign: 'center'
          }}>
            {unreadCount}
          </span>
        )}
      </button>
      
      {showNotifications && (
        <div style={{
          position: 'absolute',
          top: '40px',
          right: '0',
          width: '380px',
          maxHeight: '500px',
          overflowY: 'auto',
          background: 'white',
          borderRadius: '12px',
          boxShadow: '0 5px 20px rgba(0,0,0,0.2)',
          zIndex: 1000,
          padding: '0'
        }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            padding: '15px 20px',
            borderBottom: '1px solid #E0E0E0',
            background: '#0B2E59',
            color: 'white',
            borderRadius: '12px 12px 0 0'
          }}>
            <h3 style={{ margin: 0, fontSize: '16px' }}>🔔 Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={clearAllNotifications}
                style={{ 
                  background: '#D71920', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '20px',
                  padding: '5px 12px',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: '500'
                }}
              >
                Clear All
              </button>
            )}
          </div>
          
          <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
            {notifications.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                <span style={{ fontSize: '32px' }}>✨</span>
                <p style={{ marginTop: '10px' }}>All caught up!</p>
                <p style={{ fontSize: '12px', color: '#bbb' }}>No new notifications</p>
              </div>
            ) : (
              notifications.map(notif => (
                <div
                  key={notif.id}
                  onClick={() => markAsRead(notif.id)}
                  style={{
                    padding: '15px 20px',
                    margin: '0',
                    borderBottom: '1px solid #F0F0F0',
                    background: '#E8F0FE',
                    borderLeft: '3px solid #0B2E59',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = '#dfebf9'}
                  onMouseLeave={(e) => e.currentTarget.style.background = '#E8F0FE'}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <p style={{ margin: '0 0 5px 0', fontWeight: '500', color: '#1e2a3e', fontSize: '14px', lineHeight: '1.4' }}>
                        {notif.message}
                      </p>
                      <p style={{ margin: '0', fontSize: '11px', color: '#999' }}>
                        {new Date(notif.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span style={{ width: '8px', height: '8px', background: '#D71920', borderRadius: '50%', display: 'inline-block', marginLeft: '10px' }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
  
  // Render appointments with 3 clear sections
  const renderAppointments = () => (
    <div style={{ marginTop: '30px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '15px' }}>
        <h2 style={{ fontSize: '22px', color: '#0B2E59', fontWeight: 'bold' }}>📅 My VIP Appointments</h2>
        <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
          <span style={{ 
            width: '10px', 
            height: '10px', 
            borderRadius: '50%', 
            background: connected ? '#28a745' : '#dc3545',
            display: 'inline-block'
          }} />
          <span style={{ fontSize: '12px', color: connected ? '#28a745' : '#999' }}>
            {connected ? '● LIVE' : '○ OFFLINE'}
          </span>
          <button 
            onClick={() => { fetchClientAppointments(); loadNotifications(); }}
            style={{ background: '#0B2E59', color: 'white', padding: '8px 16px', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '13px' }}
          >
            🔄 Refresh
          </button>
          <button 
            onClick={() => setShowAppointmentForm(true)}
            style={{ background: '#D71920', color: 'white', padding: '8px 16px', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold' }}
          >
            + New Appointment
          </button>
        </div>
      </div>
      
      {/* Section 1: WAITING */}
      <div style={{ marginBottom: '30px' }}>
        <h3 style={{ 
          fontSize: '18px', 
          marginBottom: '16px', 
          color: '#FFA500',
          borderLeft: '4px solid #FFA500',
          paddingLeft: '12px'
        }}>
          ⏳ Waiting for confirmation ({clientAppointments.waiting.length})
        </h3>
        
        {clientAppointments.waiting.length === 0 ? (
          <div style={{ background: '#f8f9fa', padding: '30px', textAlign: 'center', borderRadius: '12px', color: '#999' }}>
            No waiting appointments
          </div>
        ) : (
          clientAppointments.waiting.map(apt => (
            <div key={apt.id} style={{ 
              background: '#FFF8E7', 
              padding: '16px', 
              borderRadius: '12px', 
              marginBottom: '12px',
              borderLeft: '4px solid #FFA500'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px', flexWrap: 'wrap' }}>
                <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 'bold', color: '#0B2E59' }}>
                  {apt.service?.name || getServiceFullName(apt.service?.code) || getServiceName(apt.service_id)}
                </h4>
                <span style={{ background: '#D71920', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>VIP</span>
                <span style={{ background: '#FFA500', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '11px' }}>Pending</span>
              </div>
              <p style={{ margin: '5px 0', color: '#666', fontSize: '14px' }}>
                <strong>Date:</strong> {formatDateTimeFrench(apt.scheduled_time)}
              </p>
              {apt.notes && (
                <p style={{ margin: '5px 0', fontSize: '12px', color: '#666', fontStyle: 'italic' }}>
                  <strong>Notes:</strong> {apt.notes}
                </p>
              )}
              <p style={{ margin: '5px 0', fontSize: '12px', color: '#FFA500' }}>
                ⏳ Waiting for admin confirmation...
              </p>
            </div>
          ))
        )}
      </div>
      
      {/* Section 2: ACCEPTED */}
      <div style={{ marginBottom: '30px' }}>
        <h3 style={{ 
          fontSize: '18px', 
          marginBottom: '16px', 
          color: '#28a745',
          borderLeft: '4px solid #28a745',
          paddingLeft: '12px'
        }}>
          ✅ Accepted ({clientAppointments.accepted.length})
        </h3>
        
        {clientAppointments.accepted.length === 0 ? (
          <div style={{ background: '#f8f9fa', padding: '30px', textAlign: 'center', borderRadius: '12px', color: '#999' }}>
            No accepted appointments
          </div>
        ) : (
          clientAppointments.accepted.map(apt => (
            <div key={apt.id} style={{ 
              background: '#E8F5E9', 
              padding: '16px', 
              borderRadius: '12px', 
              marginBottom: '12px',
              borderLeft: '4px solid #28a745'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px', flexWrap: 'wrap' }}>
                <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 'bold', color: '#0B2E59' }}>
                  {apt.service?.name || getServiceFullName(apt.service?.code) || getServiceName(apt.service_id)}
                </h4>
                <span style={{ background: '#D71920', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>VIP</span>
                <span style={{ background: '#28a745', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '11px' }}>Confirmed</span>
              </div>
              <p style={{ margin: '5px 0', color: '#666', fontSize: '14px' }}>
                <strong>Date:</strong> {formatDateTimeFrench(apt.scheduled_time)}
              </p>
              {apt.advisor?.user && (
                <p style={{ margin: '5px 0', color: '#0B2E59', fontSize: '13px' }}>
                  <strong>Advisor:</strong> {apt.advisor.user.first_name} {apt.advisor.user.last_name}
                </p>
              )}
              {apt.notes && (
                <p style={{ margin: '5px 0', fontSize: '12px', color: '#666', fontStyle: 'italic' }}>
                  <strong>Notes:</strong> {apt.notes}
                </p>
              )}
              {apt.confirmed_at && (
                <p style={{ margin: '5px 0', fontSize: '11px', color: '#28a745' }}>
                  ✅ Confirmed on: {formatDateTimeFrench(apt.confirmed_at)}
                </p>
              )}
            </div>
          ))
        )}
      </div>
      
      {/* Section 3: CANCELLED */}
      <div>
        <h3 style={{ 
          fontSize: '18px', 
          marginBottom: '16px', 
          color: '#dc3545',
          borderLeft: '4px solid #dc3545',
          paddingLeft: '12px'
        }}>
          ❌ Cancelled ({clientAppointments.cancelled.length})
        </h3>
        
        {clientAppointments.cancelled.length === 0 ? (
          <div style={{ background: '#f8f9fa', padding: '30px', textAlign: 'center', borderRadius: '12px', color: '#999' }}>
            No cancelled appointments
          </div>
        ) : (
          clientAppointments.cancelled.map(apt => (
            <div key={apt.id} style={{ 
              background: '#FFEBEE', 
              padding: '16px', 
              borderRadius: '12px', 
              marginBottom: '12px',
              borderLeft: '4px solid #dc3545',
              opacity: 0.8
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px', flexWrap: 'wrap' }}>
                <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 'bold', color: '#0B2E59' }}>
                  {apt.service?.name || getServiceFullName(apt.service?.code) || getServiceName(apt.service_id)}
                </h4>
                <span style={{ background: '#D71920', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' }}>VIP</span>
                <span style={{ background: '#dc3545', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '11px' }}>Cancelled</span>
              </div>
              <p style={{ margin: '5px 0', color: '#666', fontSize: '14px' }}>
                <strong>Date:</strong> {formatDateTimeFrench(apt.scheduled_time)}
              </p>
              {apt.cancellation_reason && (
                <p style={{ margin: '5px 0', color: '#dc3545', fontSize: '13px' }}>
                  <strong>Reason:</strong> {apt.cancellation_reason}
                </p>
              )}
              {apt.notes && (
                <p style={{ margin: '5px 0', fontSize: '12px', color: '#666', fontStyle: 'italic' }}>
                  <strong>Notes:</strong> {apt.notes}
                </p>
              )}
              {apt.cancelled_at && (
                <p style={{ margin: '5px 0', fontSize: '11px', color: '#dc3545' }}>
                  ❌ Cancelled on: {formatDateTimeFrench(apt.cancelled_at)}
                </p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
  
  // Appointment Form Modal
  const renderAppointmentForm = () => (
    <div style={{ 
      position: 'fixed', 
      top: 0, 
      left: 0, 
      right: 0, 
      bottom: 0, 
      background: 'rgba(0,0,0,0.5)', 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'center', 
      zIndex: 1000 
    }}>
      <div style={{ 
        background: 'white', 
        borderRadius: '16px', 
        padding: '32px', 
        width: '90%', 
        maxWidth: '600px', 
        maxHeight: '90vh', 
        overflow: 'auto',
        boxShadow: '0 10px 40px rgba(0,0,0,0.2)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '24px', color: '#0B2E59', margin: 0, fontWeight: '600' }}>Schedule VIP Appointment</h2>
          <button onClick={() => setShowAppointmentForm(false)} style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: '#666' }}>×</button>
        </div>
        
        {error && (
          <div style={{ background: '#fee', color: '#c00', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px' }}>
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmitAppointment}>
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#0B2E59', fontWeight: '500', fontSize: '14px' }}>Service *</label>
            <select name="serviceId" value={formData.serviceId} onChange={handleInputChange} required style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '8px', fontSize: '16px', background: 'white' }}>
              <option value="">Select a service</option>
              {services.map(s => (
                <option key={s.id} value={s.id}>{getServiceFullName(s.name)}</option>
              ))}
            </select>
          </div>
          
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#0B2E59', fontWeight: '500', fontSize: '14px' }}>Date *</label>
            <input type="date" name="date" value={formData.date} onChange={handleInputChange} required min={today} style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '8px', fontSize: '16px' }} />
          </div>
          
          {formData.date && (
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', marginBottom: '12px', color: '#0B2E59', fontWeight: '500', fontSize: '14px' }}>Available Time Slots *</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
                {timeSlots.map(time => {
                  const isBooked = bookedSlots.includes(time);
                  const isSelected = formData.time === time;
                  return (
                    <button
                      key={time}
                      type="button"
                      onClick={() => !isBooked && setFormData({...formData, time})}
                      disabled={isBooked}
                      style={{
                        padding: '12px 8px',
                        background: isSelected ? '#0B2E59' : isBooked ? '#f0f0f0' : '#f5f5f5',
                        color: isSelected ? 'white' : isBooked ? '#ccc' : '#333',
                        border: isSelected ? '1px solid #0B2E59' : '1px solid #ddd',
                        borderRadius: '8px',
                        cursor: isBooked ? 'not-allowed' : 'pointer',
                        fontSize: '14px'
                      }}
                    >
                      {time}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#0B2E59', fontWeight: '500', fontSize: '14px' }}>Branch *</label>
            <select name="branch" value={formData.branch} onChange={handleInputChange} required style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '8px', fontSize: '16px', background: 'white' }}>
              {branches.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
          
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#0B2E59', fontWeight: '500', fontSize: '14px' }}>Notes (optional)</label>
            <textarea name="notes" value={formData.notes} onChange={handleInputChange} rows="3" placeholder="Any special requests?" style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '8px', fontSize: '14px', fontFamily: 'inherit', resize: 'vertical' }} />
          </div>
          
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', borderTop: '1px solid #eee', paddingTop: '20px' }}>
            <button type="button" onClick={() => setShowAppointmentForm(false)} style={{ padding: '12px 24px', background: 'white', color: '#666', border: '1px solid #ddd', borderRadius: '8px', fontSize: '15px', cursor: 'pointer' }}>Cancel</button>
            <button type="submit" disabled={loading || !formData.time} style={{ padding: '12px 32px', background: '#0B2E59', color: 'white', border: 'none', borderRadius: '8px', fontSize: '15px', fontWeight: '500', cursor: (loading || !formData.time) ? 'not-allowed' : 'pointer', opacity: (loading || !formData.time) ? 0.7 : 1 }}>
              {loading ? 'Scheduling...' : 'Schedule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
  
  return (
    <div style={{ minHeight: '100vh', background: '#F5F7FA', fontFamily: 'Arial, sans-serif' }}>
      {/* Header */}
      <div style={{ background: '#0B2E59', color: 'white', padding: '20px 30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <button onClick={onLogout} style={{ background: 'transparent', color: 'white', border: '2px solid white', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer' }}>← Logout</button>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>VIP Client Space</h1>
            <p style={{ fontSize: '14px', opacity: '0.9' }}>Welcome, {user?.first_name} {user?.last_name}</p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <NotificationBell />
          <div style={{ background: '#D71920', padding: '8px 20px', borderRadius: '25px', fontSize: '14px', fontWeight: 'bold' }}>⭐ VIP</div>
        </div>
      </div>
      
      {/* Content */}
      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '30px' }}>
        {renderAppointments()}
      </div>
      
      {showAppointmentForm && renderAppointmentForm()}
    </div>
  );
};

export default VipDashboard;