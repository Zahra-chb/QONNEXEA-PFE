// frontend/src/pages/VipDashboard.jsx

import React, { useState, useEffect } from 'react';
import authService from '../services/authService';
import { API_URL } from '../config';

const VipDashboard = ({ user, onLogout }) => {
  const [showAppointmentForm, setShowAppointmentForm] = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookedSlots, setBookedSlots] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  
  // Form state
  const [formData, setFormData] = useState({
    serviceId: '',
    serviceCode: '',
    date: '',
    time: '',
    branch: 'Algiers Main',
    notes: ''
  });

  // Function to play notification sound on user click
  const playNotificationSound = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        const audioCtx = new AudioContext();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        oscillator.frequency.value = 800;
        gainNode.gain.value = 0.3;
        
        oscillator.start();
        gainNode.gain.exponentialRampToValueAtTime(0.00001, audioCtx.currentTime + 0.5);
        oscillator.stop(audioCtx.currentTime + 0.5);
        
        if (audioCtx.state === 'suspended') {
          audioCtx.resume();
        }
      }
    } catch (err) {
      console.log('Audio not supported or blocked:', err);
    }
  };

  // Load appointments
  const loadAppointments = async () => {
    try {
      setLoading(true);
      const token = authService.getToken();
      const response = await fetch(`${API_URL}/api/vip/appointments`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      console.log('📦 Appointments data:', data);
      
      if (data.success) {
        setAppointments(data.appointments || []);
      } else {
        setError('Error loading appointments');
      }
    } catch (err) {
      console.error('Error loading appointments:', err);
      setError('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  // Load services
  const loadServices = async () => {
    try {
      const response = await fetch(`${API_URL}/api/services`);
      const data = await response.json();
      console.log('📦 Services response:', data);
      
      if (data.success && data.services) {
        setServices(data.services);
      } else if (data.services) {
        setServices(data.services);
      } else {
        console.error('Unexpected response format:', data);
      }
    } catch (err) {
      console.error('Error loading services:', err);
    }
  };

  // Load notifications (without auto-sound)
  const loadNotifications = async () => {
    try {
      const token = authService.getToken();
      const response = await fetch(`${API_URL}/api/notifications`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();
      if (data.success) {
        const oldCount = unreadCount;
        const newNotifications = data.notifications;
        setNotifications(newNotifications);
        const newUnreadCount = newNotifications.filter(n => !n.is_read).length;
        setUnreadCount(newUnreadCount);
        
        if (newUnreadCount > oldCount && Notification.permission === 'granted') {
          const lastNotification = newNotifications.find(n => !n.is_read);
          if (lastNotification) {
            new Notification('QONNEXA VIP', {
              body: lastNotification.message,
              icon: '/logo192.png'
            });
          }
        } else if (Notification.permission !== 'denied') {
          Notification.requestPermission();
        }
      }
    } catch (err) {
      console.error('Error loading notifications:', err);
    }
  };

  // Mark as read
  const markAsRead = async (id) => {
    try {
      const token = authService.getToken();
      await fetch(`${API_URL}/api/notifications/${id}/read`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      loadNotifications();
    } catch (err) {
      console.error('Error marking as read:', err);
    }
  };

  // Mark all as read
  const markAllAsRead = async () => {
    try {
      const token = authService.getToken();
      await fetch(`${API_URL}/api/notifications/read-all`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      loadNotifications();
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  // Load booked slots
  const loadBookedSlots = async (date, serviceId) => {
    try {
      const token = authService.getToken();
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

  // Initial load
  useEffect(() => {
    loadAppointments();
    loadServices();
    loadNotifications();

    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  // Load booked slots when date or service changes
  useEffect(() => {
    if (formData.date && formData.serviceId) {
      loadBookedSlots(formData.date, formData.serviceId);
    }
  }, [formData.date, formData.serviceId]);

  const branches = [
    'Algiers Main',
    'Chéraga',
    'Dely Ibrahim',
    'Hydra',
    'Bab Ezzouar'
  ];

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmitAppointment = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const token = authService.getToken();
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
        alert('✅ Appointment request sent');
        setShowAppointmentForm(false);
        setFormData({
          serviceId: '',
          serviceCode: '',
          date: '',
          time: '',
          branch: 'Algiers Main',
          notes: ''
        });
        
        loadAppointments();
        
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
    return service ? (service.description || service.name || service.code || serviceId) : serviceId;
  };

  // ==================== RENDER FUNCTIONS ====================

  const renderAppointments = () => {
    const now = new Date();
    
    const pastAppointments = appointments.filter(apt => {
      const aptDate = new Date(apt.scheduled_time);
      return aptDate < now;
    });
    
    const pendingAppointments = appointments.filter(apt => {
      const aptDate = new Date(apt.scheduled_time);
      return aptDate >= now && (apt.status === 'pending' || apt.confirmation_status === 'pending');
    });
    
    const confirmedAppointments = appointments.filter(apt => {
      const aptDate = new Date(apt.scheduled_time);
      return aptDate >= now && (apt.status === 'confirmed' || apt.confirmation_status === 'confirmed');
    });

    const renderAppointmentCard = (apt, type) => {
      const isPending = apt.status === 'pending' || apt.confirmation_status === 'pending';
      const isConfirmed = apt.status === 'confirmed' || apt.confirmation_status === 'confirmed';
      
      let borderColor = '#999';
      if (type === 'pending') borderColor = '#FFA500';
      if (type === 'confirmed') borderColor = '#0B2E59';
      
      return (
        <div key={apt.id} style={{ 
          background: 'white', 
          padding: '20px', 
          borderRadius: '10px', 
          boxShadow: '0 2px 8px rgba(0,0,0,0.1)', 
          borderLeft: `4px solid ${borderColor}`,
          marginBottom: '10px',
          opacity: type === 'past' ? 0.7 : 1
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '10px' }}>
                <h3 style={{ fontSize: '20px', color: '#0B2E59', fontWeight: 'bold' }}>
                  {apt.service?.name || getServiceName(apt.service_id)}
                </h3>
                <span style={{ 
                  background: '#D71920', 
                  color: 'white', 
                  padding: '3px 10px', 
                  borderRadius: '12px', 
                  fontSize: '12px',
                  fontWeight: 'bold'
                }}>
                  VIP
                </span>
                <span style={{ 
                  background: isConfirmed ? '#0B2E59' : isPending ? '#FFA500' : '#999', 
                  color: 'white', 
                  padding: '3px 10px', 
                  borderRadius: '12px', 
                  fontSize: '12px'
                }}>
                  {type === 'past' ? 'Passé' : isConfirmed ? 'Confirmé' : 'En attente'}
                </span>
              </div>
              
              <p style={{ color: '#666', marginBottom: '5px' }}>
                📅 {apt.scheduled_time ? new Date(apt.scheduled_time).toLocaleDateString('fr-FR') : 'Date non définie'} 
                {apt.scheduled_time && ` à ${new Date(apt.scheduled_time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`}
              </p>
              
              {apt.advisor && (
                <p style={{ color: '#0B2E59', marginBottom: '5px' }}>
                  👤 Conseiller: {apt.advisor.user?.first_name} {apt.advisor.user?.last_name}
                </p>
              )}
              
              {apt.notes && (
                <p style={{ color: '#666', fontSize: '14px', fontStyle: 'italic' }}>
                  Notes: {apt.notes}
                </p>
              )}

              {apt.confirmed_at && (
                <p style={{ color: '#0B2E59', fontSize: '12px', marginTop: '5px' }}>
                  ✔ Confirmé le: {new Date(apt.confirmed_at).toLocaleDateString('fr-FR')} à {new Date(apt.confirmed_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                </p>
              )}
            </div>
          </div>
        </div>
      );
    };

    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '22px', color: '#0B2E59' }}>Mes Rendez-vous VIP</h2>
          <div style={{ display: 'flex', gap: '10px' }}>
            <button 
              onClick={() => {
                loadAppointments();
                loadNotifications();
              }}
              style={{ 
                background: '#0B2E59', 
                color: 'white', 
                padding: '8px 15px', 
                border: 'none', 
                borderRadius: '5px', 
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              🔄 Refresh
            </button>
            <button 
              onClick={() => setShowAppointmentForm(true)}
              style={{ background: '#0B2E59', color: 'white', padding: '8px 15px', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
            >
              + Nouveau rendez-vous
            </button>
          </div>
        </div>

        {loading && <p>Chargement...</p>}
        {error && <p style={{ color: '#D71920' }}>{error}</p>}

        {!loading && appointments.length === 0 ? (
          <p style={{ color: '#999', textAlign: 'center', padding: '40px' }}>Aucun rendez-vous trouvé</p>
        ) : (
          <div>
            {confirmedAppointments.length > 0 && (
              <div style={{ marginBottom: '30px' }}>
                <h3 style={{ color: '#0B2E59', marginBottom: '15px', fontSize: '18px' }}>
                  ✅ À venir - Confirmés ({confirmedAppointments.length})
                </h3>
                {confirmedAppointments.map(apt => renderAppointmentCard(apt, 'confirmed'))}
              </div>
            )}

            {pendingAppointments.length > 0 && (
              <div style={{ marginBottom: '30px' }}>
                <h3 style={{ color: '#FFA500', marginBottom: '15px', fontSize: '18px' }}>
                  ⏳ À venir - En attente ({pendingAppointments.length})
                </h3>
                {pendingAppointments.map(apt => renderAppointmentCard(apt, 'pending'))}
              </div>
            )}

            {pastAppointments.length > 0 && (
              <div style={{ marginBottom: '30px' }}>
                <h3 style={{ color: '#999', marginBottom: '15px', fontSize: '18px' }}>
                  📅 Passés ({pastAppointments.length})
                </h3>
                {pastAppointments.map(apt => renderAppointmentCard(apt, 'past'))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderAppointmentForm = () => {
    const timeSlots = [
      '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
      '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'
    ];

    return (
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
            <h2 style={{ fontSize: '24px', color: '#0B2E59', margin: 0, fontWeight: '600' }}>
              Schedule VIP Appointment
            </h2>
            <button 
              onClick={() => setShowAppointmentForm(false)} 
              style={{ 
                background: 'none', 
                border: 'none', 
                fontSize: '24px', 
                cursor: 'pointer',
                color: '#666'
              }}
            >
              ×
            </button>
          </div>

          {error && (
            <div style={{ 
              background: '#fee', 
              color: '#c00', 
              padding: '12px', 
              borderRadius: '8px', 
              marginBottom: '20px',
              fontSize: '14px'
            }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmitAppointment}>
            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', marginBottom: '8px', color: '#0B2E59', fontWeight: '500', fontSize: '14px' }}>
                Service *
              </label>
              <select 
                name="serviceId" 
                value={formData.serviceId} 
                onChange={handleInputChange} 
                required 
                style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '8px', fontSize: '16px', background: 'white' }}
              >
                <option value="">Select a service</option>
                {services.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.description || s.name || s.code}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', marginBottom: '8px', color: '#0B2E59', fontWeight: '500', fontSize: '14px' }}>
                Date *
              </label>
              <input 
                type="date" 
                name="date" 
                value={formData.date} 
                onChange={handleInputChange} 
                required 
                min={new Date().toISOString().split('T')[0]} 
                style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '8px', fontSize: '16px' }} 
              />
            </div>

            {formData.date && (
              <div style={{ marginBottom: '24px' }}>
                <label style={{ display: 'block', marginBottom: '12px', color: '#0B2E59', fontWeight: '500', fontSize: '14px' }}>
                  Available Time Slots *
                </label>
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
              <label style={{ display: 'block', marginBottom: '8px', color: '#0B2E59', fontWeight: '500', fontSize: '14px' }}>
                Branch *
              </label>
              <select 
                name="branch" 
                value={formData.branch} 
                onChange={handleInputChange} 
                required 
                style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '8px', fontSize: '16px', background: 'white' }}
              >
                {branches.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>

            <div style={{ marginBottom: '24px' }}>
              <label style={{ display: 'block', marginBottom: '8px', color: '#0B2E59', fontWeight: '500', fontSize: '14px' }}>
                Notes (optional)
              </label>
              <textarea 
                name="notes" 
                value={formData.notes} 
                onChange={handleInputChange} 
                rows="3" 
                placeholder="Any special requests?"
                style={{ width: '100%', padding: '12px', border: '1px solid #ddd', borderRadius: '8px', fontSize: '14px', fontFamily: 'inherit', resize: 'vertical' }} 
              />
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', borderTop: '1px solid #eee', paddingTop: '20px' }}>
              <button 
                type="button" 
                onClick={() => setShowAppointmentForm(false)} 
                style={{ padding: '12px 24px', background: 'white', color: '#666', border: '1px solid #ddd', borderRadius: '8px', fontSize: '15px', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={loading || !formData.time}
                style={{ padding: '12px 32px', background: '#0B2E59', color: 'white', border: 'none', borderRadius: '8px', fontSize: '15px', fontWeight: '500', cursor: (loading || !formData.time) ? 'not-allowed' : 'pointer', opacity: (loading || !formData.time) ? 0.7 : 1 }}
              >
                {loading ? 'Scheduling...' : 'Schedule'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  // Notification Bell Component
  const NotificationBell = () => (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => {
          setShowNotifications(!showNotifications);
          loadNotifications();
          playNotificationSound();
        }}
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
          width: '400px',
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
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => {
                  loadNotifications();
                  setShowNotifications(true);
                  playNotificationSound();
                }}
                style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', cursor: 'pointer', fontSize: '14px', padding: '4px 10px', borderRadius: '5px' }}
                title="Refresh notifications"
              >
                🔄
              </button>
              {unreadCount > 0 && (
                <button
                  onClick={() => {
                    markAllAsRead();
                    setShowNotifications(true);
                  }}
                  style={{ background: 'rgba(255,255,255,0.2)', border: 'none', color: 'white', cursor: 'pointer', fontSize: '12px', padding: '4px 10px', borderRadius: '5px' }}
                >
                  Mark all read
                </button>
              )}
            </div>
          </div>
          
          <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
            {notifications.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px', color: '#999' }}>
                <span style={{ fontSize: '32px' }}>🔔</span>
                <p style={{ marginTop: '10px' }}>No notifications yet</p>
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
                    background: notif.is_read ? 'white' : '#E8F0FE',
                    borderLeft: notif.is_read ? 'none' : '3px solid #0B2E59',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ flex: 1 }}>
                      <p style={{ margin: '0 0 5px 0', fontWeight: 'bold', color: '#333', fontSize: '14px' }}>
                        {notif.type === 'appointment_confirmed' && '✅ '}
                        {notif.type === 'appointment_cancelled' && '❌ '}
                        {notif.message}
                      </p>
                      <p style={{ margin: '0', fontSize: '11px', color: '#999' }}>
                        {new Date(notif.createdAt).toLocaleString()}
                      </p>
                    </div>
                    {!notif.is_read && (
                      <span style={{ width: '8px', height: '8px', background: '#D71920', borderRadius: '50%', display: 'inline-block' }} />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
          
          <div style={{ padding: '10px 20px', borderTop: '1px solid #E0E0E0', textAlign: 'center', background: '#F8F9FA', borderRadius: '0 0 12px 12px' }}>
            <button onClick={() => loadNotifications()} style={{ background: 'none', border: 'none', color: '#0B2E59', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}>
              🔄 Pull to refresh
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', background: '#F5F7FA', fontFamily: 'Arial, sans-serif' }}>
      <div style={{ background: '#0B2E59', color: 'white', padding: '20px 30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <button onClick={onLogout} style={{ background: 'transparent', color: 'white', border: '2px solid white', padding: '8px 16px', borderRadius: '5px', cursor: 'pointer' }}>
            ← Logout
          </button>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>VIP Client Space</h1>
            <p style={{ fontSize: '14px', opacity: '0.9' }}>Welcome, {user?.first_name} {user?.last_name}</p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <NotificationBell />
          <div style={{ background: '#D71920', padding: '8px 20px', borderRadius: '25px', fontSize: '14px', fontWeight: 'bold' }}>
            ⭐ VIP
          </div>
        </div>
      </div>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '30px' }}>
        {renderAppointments()}
      </div>

      {showAppointmentForm && renderAppointmentForm()}
    </div>
  );
};

export default VipDashboard;