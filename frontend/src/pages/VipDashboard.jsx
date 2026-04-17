// frontend/src/pages/VipDashboard.jsx

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';
import { API_URL } from '../config';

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
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const notificationPanelRef = useRef(null);
  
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
  
  // Add animation styles
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes pulse {
        0% { transform: scale(1); }
        50% { transform: scale(1.2); }
        100% { transform: scale(1); }
      }
    `;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
  }, []);
  
  // Refresh all appointments function
 // frontend/src/pages/VipDashboard.jsx
// À remplacer dans la fonction refreshAppointments

const refreshAppointments = useCallback(async () => {
  try {
    const token = getToken();
    console.log('🔄 Refreshing VIP appointments...');
    console.log('🔑 Token:', token ? 'Present' : 'Missing');
    console.log('👤 User ID:', user?.id);
    
    const response = await fetch(`${API_URL}/api/vip/appointments`, {
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('📡 Response status:', response.status);
    const data = await response.json();
    console.log('📊 Appointments response:', data);
    
    if (data.success) {
      const allAppointments = data.appointments || [];
      console.log(`📊 Appointments loaded: ${allAppointments.length} total`);
      
      // Debug: Afficher chaque appointment
      allAppointments.forEach(apt => {
        console.log(`  - ${apt.id}: ${apt.service?.name || apt.service_id}, status: ${apt.confirmation_status}, user_id: ${apt.user_id}`);
      });
      
      // Filtrer par user_id (au cas où l'API retourne tous les rendez-vous)
      const userAppointments = allAppointments.filter(apt => apt.user_id === user?.id);
      console.log(`👤 User appointments: ${userAppointments.length}`);
      
      const waiting = userAppointments.filter(apt => 
        apt.confirmation_status === 'pending' && apt.status !== 'cancelled'
      );
      const accepted = userAppointments.filter(apt => 
        apt.confirmation_status === 'confirmed' && apt.status !== 'cancelled'
      );
      const cancelled = userAppointments.filter(apt => 
        apt.confirmation_status === 'cancelled' || apt.status === 'cancelled'
      );
      
      console.log(`📊 Stats - Waiting: ${waiting.length}, Accepted: ${accepted.length}, Cancelled: ${cancelled.length}`);
      
      setClientAppointments({ waiting, accepted, cancelled });
      
      // Save to localStorage
      localStorage.setItem('vip_appointments', JSON.stringify(userAppointments));
    } else {
      console.error('❌ API returned error:', data.error);
    }
  } catch (err) {
    console.error('❌ Error fetching appointments:', err);
  }
}, [user?.id]);
  
  // Format datetime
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
    const response = await fetch(`${API_URL}/api/notifications`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const data = await response.json();
    
    if (data.success) {
      setNotifications(data.notifications || []);
      // ✅ FIX: Count notifications with status 'pending' as unread
      const unread = (data.notifications || []).filter(n => n.status === 'pending' || n.is_read === false).length;
      setUnreadCount(unread);
      console.log(`📊 Loaded ${data.notifications?.length} notifications, ${unread} unread`);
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
      console.log(`🔍 Checking booked slots for date: ${date}, serviceId: ${serviceId}`);
      
      const response = await fetch(
        `${API_URL}/api/vip/available-slots?date=${date}&serviceId=${serviceId}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );
      const data = await response.json();
      console.log('📊 Booked slots response:', data);
      
      if (data.success) {
        const normalizedBookedSlots = (data.bookedSlots || []).map(slot => slot.substring(0, 5));
        setBookedSlots(normalizedBookedSlots);
        console.log('🚫 Booked slots:', normalizedBookedSlots);
      }
    } catch (err) {
      console.error('Error loading slots:', err);
    }
  };
  
  // Load booked slots when date or service changes
  useEffect(() => {
    if (formData.date && formData.serviceId) {
      console.log('📅 Date or service changed, loading available slots...');
      loadBookedSlots(formData.date, formData.serviceId);
      setFormData(prev => ({ ...prev, time: '' }));
    }
  }, [formData.date, formData.serviceId]);
  
  // Setup WebSocket for real-time updates
useEffect(() => {
  const token = getToken();
  if (!token) {
    console.log('No token, skipping WebSocket connection');
    return;
  }
  
  console.log('🔌 Connecting to WebSocket...');
  
  const newSocket = io(API_URL, {
    transports: ['websocket', 'polling'],
    withCredentials: true,
    auth: { token }
  });
  
  newSocket.on('connect', () => {
    console.log('✅ VIP WebSocket connected');
    setConnected(true);
    if (user?.id) {
      newSocket.emit('join', user.id);
      newSocket.emit('track-appointments', user.id);
      console.log(`📡 Joined rooms for user: ${user.id}`);
      
      // ✅ FORCER UN RAFRAÎCHISSEMENT IMMÉDIAT APRÈS CONNEXION
      setTimeout(() => {
        refreshAppointments();
        loadNotifications();
      }, 500);
    }
  });

  newSocket.on('disconnect', () => {
    console.log('🔴 VIP WebSocket disconnected');
    setConnected(false);
  });
  
  // ✅ ÉCOUTER CRÉATION DE RENDEZ-VOUS
  newSocket.on('appointment_created', (data) => {
    console.log('📢 New appointment created!', data);
    if (data.userId === user?.id) {
      refreshAppointments();
      loadNotifications();
    }
  });
  
  // ✅ ÉCOUTER CONFIRMATION
  newSocket.on('appointment_confirmed', (data) => {
    console.log('📢 Appointment confirmed!', data);
    refreshAppointments();
    loadNotifications();
  });
  
  // ✅ ÉCOUTER ANNULATION
  newSocket.on('appointment_cancelled', (data) => {
    console.log('📢 Appointment cancelled!', data);
    refreshAppointments();
    loadNotifications();
  });
  
  // ✅ ÉCOUTER MISES À JOUR
  newSocket.on('appointment_updated', (data) => {
    console.log('📢 Appointment updated!', data);
    refreshAppointments();
    loadNotifications();
  });
  
  // ✅ ÉCOUTER NOTIFICATIONS
  newSocket.on('new_notification', (notification) => {
    console.log('🔔 NEW NOTIFICATION!', notification);
    setNotifications(prev => [notification, ...prev]);
    setUnreadCount(prev => prev + 1);
    refreshAppointments(); // ← IMPORTANT: recharger aussi les appointments
  });
  
  setSocket(newSocket);
  
  return () => {
    console.log('🔌 Disconnecting WebSocket...');
    if (newSocket) newSocket.disconnect();
  };
}, [user?.id, refreshAppointments, loadNotifications]);
  // Initial data load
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
  
  // Notification Bell Component
  const NotificationBell = () => (
    <div style={{ position: 'relative', display: 'inline-block' }} ref={notificationPanelRef}>
      <button
        onClick={() => setShowNotifications(!showNotifications)}
        style={{
          background: 'transparent',
          border: 'none',
          fontSize: '28px',
          cursor: 'pointer',
          position: 'relative',
          marginRight: '15px',
          padding: '5px'
        }}
      >
        🔔
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute',
            top: '-8px',
            right: '-8px',
            background: '#D71920',
            color: 'white',
            borderRadius: '50%',
            width: '20px',
            height: '20px',
            fontSize: '11px',
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '2px solid white'
          }}>
            {unreadCount}
          </span>
        )}
      </button>
      
      {/* Notification Panel */}
      {showNotifications && (
        <div style={{
          position: 'absolute',
          top: '45px',
          right: '0',
          width: '350px',
          maxHeight: '400px',
          overflowY: 'auto',
          background: 'white',
          borderRadius: '10px',
          boxShadow: '0 5px 15px rgba(0,0,0,0.2)',
          zIndex: 1000,
          border: '1px solid #ddd'
        }}>
          <div style={{ 
            padding: '12px 15px',
            borderBottom: '1px solid #ddd',
            background: '#0B2E59',
            color: 'white',
            borderRadius: '10px 10px 0 0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <span>🔔 Notifications ({unreadCount} new)</span>
            {notifications.length > 0 && (
              <button
                onClick={clearAllNotifications}
                style={{ 
                  background: '#D71920', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '5px',
                  padding: '3px 10px',
                  cursor: 'pointer',
                  fontSize: '11px'
                }}
              >
                Clear All
              </button>
            )}
          </div>
          
          {notifications.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
              No notifications
            </div>
          ) : (
            notifications.map(notif => (
              <div
                key={notif.id}
                onClick={() => markAsRead(notif.id)}
                style={{
                  padding: '12px 15px',
                  borderBottom: '1px solid #eee',
                  background: notif.is_read ? 'white' : '#FFF3CD',
                  cursor: 'pointer'
                }}
              >
                <p style={{ margin: '0 0 5px 0', fontSize: '13px', color: '#333' }}>
                  {notif.message}
                </p>
                <p style={{ margin: '0', fontSize: '10px', color: '#999' }}>
                  {new Date(notif.createdAt).toLocaleString()}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
  
  // Render appointments with 3 columns
  const renderAppointments = () => (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '22px', color: '#0B2E59', fontWeight: 'bold' }}>📅 My VIP Appointments</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <span style={{ 
            width: '10px', 
            height: '10px', 
            borderRadius: '50%', 
            background: connected ? '#28a745' : '#dc3545',
            display: 'inline-block'
          }} />
          <button 
            onClick={() => setShowAppointmentForm(true)}
            style={{ background: '#D71920', color: 'white', padding: '10px 20px', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: 'bold' }}
          >
            + New Appointment
          </button>
        </div>
      </div>
      
      {/* 3 COLUMNS SIDE BY SIDE */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(3, 1fr)', 
        gap: '24px',
        alignItems: 'start'
      }}>
        
        {/* COLUMN 1: WAITING */}
        <div style={{ 
          background: '#fff8f0', 
          borderRadius: '16px', 
          padding: '20px',
          border: '1px solid #FFA500',
          minHeight: '400px'
        }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            marginBottom: '20px',
            paddingBottom: '12px',
            borderBottom: '2px solid #FFA500'
          }}>
            <h3 style={{ fontSize: '20px', margin: 0, color: '#FFA500' }}>⏳ WAITING</h3>
            <span style={{ 
              background: '#FFA500', 
              color: 'white', 
              padding: '4px 12px', 
              borderRadius: '20px', 
              fontSize: '16px',
              fontWeight: 'bold'
            }}>
              {clientAppointments.waiting.length}
            </span>
          </div>
          
          {clientAppointments.waiting.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#999' }}>
              No waiting appointments
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {clientAppointments.waiting.map(apt => (
                <div key={apt.id} style={{ background: 'white', borderRadius: '12px', padding: '16px', borderLeft: '4px solid #FFA500', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                    <h4 style={{ fontSize: '16px', color: '#0B2E59', margin: 0, fontWeight: 'bold' }}>
                      {apt.service?.name || getServiceDisplayName(apt.service?.code) || getServiceName(apt.service_id)}
                    </h4>
                    <span style={{ background: '#D71920', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold' }}>VIP</span>
                  </div>
                  <p style={{ margin: '6px 0', fontSize: '11px', color: '#999' }}>
                    {formatDateTimeFrench(apt.scheduled_time)}
                  </p>
                  <p style={{ margin: '6px 0', fontSize: '11px', color: '#FFA500' }}>
                    ⏳ Waiting for confirmation...
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
        
        {/* COLUMN 2: ACCEPTED */}
        <div style={{ 
          background: '#f0fff4', 
          borderRadius: '16px', 
          padding: '20px',
          border: '1px solid #28a745',
          minHeight: '400px'
        }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            marginBottom: '20px',
            paddingBottom: '12px',
            borderBottom: '2px solid #28a745'
          }}>
            <h3 style={{ fontSize: '20px', margin: 0, color: '#28a745' }}>✅ ACCEPTED</h3>
            <span style={{ 
              background: '#28a745', 
              color: 'white', 
              padding: '4px 12px', 
              borderRadius: '20px', 
              fontSize: '16px',
              fontWeight: 'bold'
            }}>
              {clientAppointments.accepted.length}
            </span>
          </div>
          
          {clientAppointments.accepted.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#999' }}>
              No accepted appointments
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {clientAppointments.accepted.map(apt => (
                <div key={apt.id} style={{ background: 'white', borderRadius: '12px', padding: '16px', borderLeft: '4px solid #28a745', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                    <h4 style={{ fontSize: '16px', color: '#0B2E59', margin: 0, fontWeight: 'bold' }}>
                      {apt.service?.name || getServiceDisplayName(apt.service?.code) || getServiceName(apt.service_id)}
                    </h4>
                    <span style={{ background: '#D71920', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold' }}>VIP</span>
                  </div>
                  <p style={{ margin: '6px 0', fontSize: '11px', color: '#999' }}>
                    {formatDateTimeFrench(apt.scheduled_time)}
                  </p>
                  {apt.advisor?.user && (
                    <p style={{ margin: '6px 0', fontSize: '11px', color: '#0B2E59' }}>
                      👨‍💼 Advisor: {apt.advisor.user.first_name} {apt.advisor.user.last_name}
                    </p>
                  )}
                  {apt.confirmed_at && (
                    <p style={{ margin: '6px 0', fontSize: '10px', color: '#28a745' }}>
                      ✅ Confirmed: {new Date(apt.confirmed_at).toLocaleDateString()}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        
        {/* COLUMN 3: CANCELLED */}
        <div style={{ 
          background: '#fff0f0', 
          borderRadius: '16px', 
          padding: '20px',
          border: '1px solid #dc3545',
          minHeight: '400px'
        }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            marginBottom: '20px',
            paddingBottom: '12px',
            borderBottom: '2px solid #dc3545'
          }}>
            <h3 style={{ fontSize: '20px', margin: 0, color: '#dc3545' }}>❌ CANCELLED</h3>
            <span style={{ 
              background: '#dc3545', 
              color: 'white', 
              padding: '4px 12px', 
              borderRadius: '20px', 
              fontSize: '16px',
              fontWeight: 'bold'
            }}>
              {clientAppointments.cancelled.length}
            </span>
          </div>
          
          {clientAppointments.cancelled.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#999' }}>
              No cancelled appointments
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {clientAppointments.cancelled.map(apt => (
                <div key={apt.id} style={{ background: 'white', borderRadius: '12px', padding: '16px', borderLeft: '4px solid #dc3545', opacity: 0.8, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                    <h4 style={{ fontSize: '16px', color: '#0B2E59', margin: 0, fontWeight: 'bold' }}>
                      {apt.service?.name || getServiceDisplayName(apt.service?.code) || getServiceName(apt.service_id)}
                    </h4>
                    <span style={{ background: '#D71920', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold' }}>VIP</span>
                  </div>
                  <p style={{ margin: '6px 0', fontSize: '11px', color: '#999' }}>
                    {formatDateTimeFrench(apt.scheduled_time)}
                  </p>
                  {apt.cancellation_reason && (
                    <p style={{ margin: '6px 0', fontSize: '11px', color: '#dc3545' }}>
                      ❌ {apt.cancellation_reason}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
  
  // Appointment Form Modal
  const renderAppointmentForm = () => (
    <div 
      style={{ 
        position: 'fixed', 
        top: 0, 
        left: 0, 
        right: 0, 
        bottom: 0, 
        background: 'rgba(0,0,0,0.5)', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center', 
        zIndex: 1000,
        cursor: 'pointer'
      }}
      onClick={() => setShowAppointmentForm(false)}
    >
      <div 
        style={{ 
          background: 'white', 
          borderRadius: '16px', 
          padding: '32px', 
          width: '90%', 
          maxWidth: '600px', 
          maxHeight: '90vh', 
          overflow: 'auto',
          boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
          cursor: 'default'
        }}
        onClick={(e) => e.stopPropagation()}
      >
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
                <option key={s.id} value={s.id}>{getServiceDisplayName(s.name)}</option>
              ))}
            </select>
          </div>
          
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#0B2E59', fontWeight: '500', fontSize: '14px' }}>Date *</label>
            <input 
  type="date" 
  name="date" 
  value={formData.date} 
  onChange={handleInputChange} 
  required 
  min={today}  // ← Déjà présent, c'est bon
  style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '8px', fontSize: '16px' }} 
/>
          </div>
          
          {/* Available Time Slots */}
    {formData.date && (
  <div style={{ marginBottom: '24px' }}>
    <label style={{ display: 'block', marginBottom: '12px', color: '#0B2E59', fontWeight: '500', fontSize: '14px' }}>
      Available Time Slots *
    </label>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px' }}>
      {timeSlots.map(time => {
        // ✅ Définir isPast à l'intérieur de la map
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
            style={{
              padding: '12px 8px',
              background: isSelected ? '#0B2E59' : isDisabled ? '#e0e0e0' : '#f5f5f5',
              color: isSelected ? 'white' : isDisabled ? '#aaa' : '#333',
              border: isSelected ? '1px solid #0B2E59' : '1px solid #ddd',
              borderRadius: '8px',
              cursor: isDisabled ? 'not-allowed' : 'pointer',
              fontSize: '14px'
            }}
          >
            {time}
          </button>
        );
      })}
    </div>
    {(() => {
      const hasPastSlots = timeSlots.some(time => {
        const now = new Date();
        const [hours, minutes] = time.split(':');
        const slotDateTime = new Date(formData.date);
        slotDateTime.setHours(parseInt(hours), parseInt(minutes), 0);
        return slotDateTime < now;
      });
      return hasPastSlots && <p style={{ color: '#999', fontSize: '12px', marginTop: '8px' }}>⚠️ Past time slots are disabled</p>;
    })()}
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
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '30px' }}>
        {renderAppointments()}
      </div>
      
      {showAppointmentForm && renderAppointmentForm()}
    </div>
  );
};

export default VipDashboard;