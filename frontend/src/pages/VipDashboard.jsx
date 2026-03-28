// frontend/src/pages/VipDashboard.jsx

import React, { useState, useEffect } from 'react';
import authService from '../services/authService';

// Helper for backend URL
const getBackendUrl = () => {
  const hostname = window.location.hostname;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:5000';
  }
  return `http://${hostname}:5000`;
};

const API_BASE = getBackendUrl();

// CSS animations
const notificationStyles = `
@keyframes slideDown {
  from { opacity: 0; transform: translateY(-15px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes pulse {
  0% { transform: scale(1); }
  50% { transform: scale(1.1); }
  100% { transform: scale(1); }
}
`;

const VipDashboard = ({ user, onLogout }) => {
  const [showAppointmentForm, setShowAppointmentForm] = useState(false);
  const [appointments, setAppointments] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookedSlots, setBookedSlots] = useState([]);
  
  // ==================== NOTIFICATIONS STATE ====================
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

  const branches = [
    'Algiers Main',
    'Chéraga',
    'Dely Ibrahim',
    'Hydra',
    'Bab Ezzouar'
  ];

  // ==================== NOTIFICATIONS FUNCTIONS ====================
  const loadNotifications = async () => {
    try {
      const token = authService.getToken();
      const response = await fetch(`${API_BASE}/api/notifications?unreadOnly=true&_=${Date.now()}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();
      if (data.success) {
        setNotifications(data.notifications || []);
        setUnreadCount(data.notifications?.length || 0);
        console.log(`✅ Loaded ${data.notifications?.length || 0} unread notifications`);
      }
    } catch (err) {
      console.error('Error loading notifications:', err);
    }
  };

  const clearAllNotifications = async () => {
    try {
      const token = authService.getToken();
      const response = await fetch(`${API_BASE}/api/notifications/clear-all`, {
        method: 'DELETE',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        setNotifications([]);
        setUnreadCount(0);
        setShowNotifications(false);
        console.log('✅ All notifications cleared');
      }
    } catch (err) {
      console.error('Error clearing notifications:', err);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      const token = authService.getToken();
      await fetch(`${API_BASE}/api/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      setUnreadCount(prev => prev - 1);
      
    } catch (err) {
      console.error('Error marking as read:', err);
    }
  };

  // MODERN NOTIFICATION BELL COMPONENT
  const NotificationBell = () => (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => setShowNotifications(!showNotifications)}
        style={{
          background: 'transparent',
          border: 'none',
          fontSize: '22px',
          cursor: 'pointer',
          position: 'relative',
          padding: '10px',
          borderRadius: '50%',
          transition: 'all 0.2s ease',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '44px',
          height: '44px'
        }}
        onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
      >
        <span style={{ fontSize: '22px' }}>🔔</span>
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute',
            top: '2px',
            right: '2px',
            background: 'linear-gradient(135deg, #D71920 0%, #b3131a 100%)',
            color: 'white',
            borderRadius: '30px',
            padding: '2px 7px',
            fontSize: '10px',
            fontWeight: 'bold',
            minWidth: '18px',
            textAlign: 'center',
            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
            animation: 'pulse 1.5s infinite'
          }}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {showNotifications && (
        <>
          <div 
            onClick={() => setShowNotifications(false)}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 998,
              background: 'transparent'
            }}
          />
          
          <div style={{
            position: 'absolute',
            top: '55px',
            right: '0',
            width: '400px',
            maxHeight: '520px',
            background: 'white',
            borderRadius: '20px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.15), 0 0 0 1px rgba(0,0,0,0.03)',
            zIndex: 999,
            overflow: 'hidden',
            animation: 'slideDown 0.25s ease'
          }}>
            {/* Header with gradient */}
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              padding: '18px 20px',
              background: 'linear-gradient(135deg, #0B2E59 0%, #1E5AA8 100%)',
              color: 'white'
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600', letterSpacing: '-0.3px' }}>Notifications</h3>
                <p style={{ margin: '4px 0 0 0', fontSize: '12px', opacity: 0.8 }}>
                  {unreadCount === 0 ? 'All caught up!' : `${unreadCount} new notification${unreadCount > 1 ? 's' : ''}`}
                </p>
              </div>
              <button
                onClick={clearAllNotifications}
                style={{ 
                  background: '#D71920', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '30px',
                  padding: '6px 14px',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: '500',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={(e) => e.target.style.background = '#b3131a'}
                onMouseLeave={(e) => e.target.style.background = '#D71920'}
              >
                Clear All
              </button>
            </div>
            
            {/* Notifications List */}
            <div style={{ maxHeight: '440px', overflowY: 'auto' }}>
              {notifications.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '50px 20px' }}>
                  <div style={{ fontSize: '56px', marginBottom: '16px' }}>✨</div>
                  <p style={{ color: '#666', margin: 0, fontSize: '16px', fontWeight: '500' }}>All caught up!</p>
                  <p style={{ color: '#999', fontSize: '13px', marginTop: '6px' }}>No new notifications</p>
                </div>
              ) : (
                notifications.map((notif, index) => (
                  <div
                    key={notif.id}
                    onClick={() => markAsRead(notif.id)}
                    style={{
                      padding: '16px 20px',
                      borderBottom: index === notifications.length - 1 ? 'none' : '1px solid #f0f0f0',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      background: '#fff'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = '#fafbfc'}
                    onMouseLeave={(e) => e.currentTarget.style.background = '#fff'}
                  >
                    <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
                      <div style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '14px',
                        background: 'linear-gradient(135deg, #E8F0FE 0%, #dfebf9 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '22px',
                        flexShrink: 0
                      }}>
                        {notif.type === 'appointment_confirmed' ? '✅' : '📅'}
                      </div>
                      <div style={{ flex: 1 }}>
                        <p style={{ 
                          margin: '0 0 8px 0', 
                          fontSize: '14px', 
                          fontWeight: '500', 
                          color: '#1e2a3e',
                          lineHeight: '1.45'
                        }}>
                          {notif.message}
                        </p>
                        <div style={{ 
                          display: 'flex', 
                          alignItems: 'center', 
                          gap: '8px',
                          fontSize: '11px',
                          color: '#aaa'
                        }}>
                          <span>🕒 {new Date(notif.createdAt).toLocaleString()}</span>
                          <span style={{ 
                            width: '4px', 
                            height: '4px', 
                            background: '#D71920', 
                            borderRadius: '50%'
                          }} />
                          <span style={{ color: '#D71920', fontWeight: '500' }}>New</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );

  // ==================== APPOINTMENT FUNCTIONS ====================
  
  const loadBookedSlots = async (date, serviceId) => {
    try {
      const token = authService.getToken();
      const response = await fetch(
        `${API_BASE}/api/vip/available-slots?date=${date}&serviceId=${serviceId}`,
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

  const loadAppointments = async () => {
    try {
      setLoading(true);
      const token = authService.getToken();
      const response = await fetch(`${API_BASE}/api/vip/appointments`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      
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

  const loadServices = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/services`);
      const data = await response.json();
      
      if (data.success && data.services) {
        setServices(data.services);
      } else if (data.services) {
        setServices(data.services);
      }
    } catch (err) {
      console.error('Error loading services:', err);
    }
  };

  useEffect(() => {
    if (formData.date && formData.serviceId) {
      loadBookedSlots(formData.date, formData.serviceId);
    }
  }, [formData.date, formData.serviceId]);

  useEffect(() => {
    loadAppointments();
    loadServices();
    loadNotifications();

    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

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
      
      const response = await fetch(`${API_BASE}/api/vip/appointment/create`, {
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

  const renderAppointments = () => {
    const now = new Date();
    
    const pastAppointments = appointments.filter(apt => {
      const aptDate = new Date(apt.scheduled_time);
      return aptDate < now;
    });
    
    const pendingAppointments = appointments.filter(apt => {
      const aptDate = new Date(apt.scheduled_time);
      return aptDate >= now && apt.confirmation_status === 'pending';
    });
    
    const confirmedAppointments = appointments.filter(apt => {
      const aptDate = new Date(apt.scheduled_time);
      return aptDate >= now && apt.confirmation_status === 'confirmed';
    });

    const renderAppointmentCard = (apt, type) => {
      let borderColor = '#999';
      if (type === 'pending') borderColor = '#FFA500';
      if (type === 'confirmed') borderColor = '#0B2E59';
      
      const isConfirmed = apt.confirmation_status === 'confirmed';
      const isPending = apt.confirmation_status === 'pending';
      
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
                  {type === 'past' ? 'Past' : isConfirmed ? 'Confirmed' : 'Pending'}
                </span>
              </div>
              
              <p style={{ color: '#666', marginBottom: '5px' }}>
                📅 {apt.scheduled_time ? new Date(apt.scheduled_time).toLocaleDateString() : 'Date not set'} 
                {apt.scheduled_time && ` at ${new Date(apt.scheduled_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
              </p>
              
              {apt.advisor && (
                <p style={{ color: '#0B2E59', marginBottom: '5px' }}>
                  👤 Advisor: {apt.advisor.user?.first_name} {apt.advisor.user?.last_name}
                </p>
              )}
              
              {apt.notes && (
                <p style={{ color: '#666', fontSize: '14px', fontStyle: 'italic' }}>
                  Notes: {apt.notes}
                </p>
              )}

              {apt.confirmed_at && (
                <p style={{ color: '#0B2E59', fontSize: '12px', marginTop: '5px' }}>
                  ✔ Confirmed on: {new Date(apt.confirmed_at).toLocaleString()}
                </p>
              )}
            </div>
          </div>
        </div>
      );
    };

    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '22px', color: '#0B2E59' }}>My VIP Appointments</h2>
          <button 
            onClick={() => setShowAppointmentForm(true)}
            style={{ background: '#0B2E59', color: 'white', padding: '10px 20px', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
          >
            + New Appointment
          </button>
        </div>

        {loading && <p>Loading...</p>}
        {error && <p style={{ color: '#D71920' }}>{error}</p>}

        {!loading && appointments.length === 0 ? (
          <p style={{ color: '#999', textAlign: 'center', padding: '40px' }}>No appointments found</p>
        ) : (
          <div>
            {confirmedAppointments.length > 0 && (
              <div style={{ marginBottom: '30px' }}>
                <h3 style={{ color: '#0B2E59', marginBottom: '15px', fontSize: '18px' }}>
                  ✅ Upcoming - Confirmed ({confirmedAppointments.length})
                </h3>
                {confirmedAppointments.map(apt => renderAppointmentCard(apt, 'confirmed'))}
              </div>
            )}

            {pendingAppointments.length > 0 && (
              <div style={{ marginBottom: '30px' }}>
                <h3 style={{ color: '#FFA500', marginBottom: '15px', fontSize: '18px' }}>
                  ⏳ Upcoming - Pending ({pendingAppointments.length})
                </h3>
                {pendingAppointments.map(apt => renderAppointmentCard(apt, 'pending'))}
              </div>
            )}

            {pastAppointments.length > 0 && (
              <div style={{ marginBottom: '30px' }}>
                <h3 style={{ color: '#999', marginBottom: '15px', fontSize: '18px' }}>
                  📅 Past ({pastAppointments.length})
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
              <label style={{ 
                display: 'block', 
                marginBottom: '8px', 
                color: '#0B2E59', 
                fontWeight: '500',
                fontSize: '14px'
              }}>
                Service *
              </label>
              <select 
                name="serviceId" 
                value={formData.serviceId} 
                onChange={handleInputChange} 
                required 
                style={{ 
                  width: '100%', 
                  padding: '12px', 
                  border: '1px solid #ddd', 
                  borderRadius: '8px', 
                  fontSize: '16px',
                  background: 'white'
                }}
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
              <label style={{ 
                display: 'block', 
                marginBottom: '8px', 
                color: '#0B2E59', 
                fontWeight: '500',
                fontSize: '14px'
              }}>
                Date *
              </label>
              <input 
                type="date" 
                name="date" 
                value={formData.date} 
                onChange={handleInputChange} 
                required 
                min={new Date().toISOString().split('T')[0]} 
                style={{ 
                  width: '100%', 
                  padding: '12px', 
                  border: '1px solid #ddd', 
                  borderRadius: '8px', 
                  fontSize: '16px'
                }} 
              />
            </div>

            {formData.date && (
              <div style={{ marginBottom: '24px' }}>
                <label style={{ 
                  display: 'block', 
                  marginBottom: '12px', 
                  color: '#0B2E59', 
                  fontWeight: '500',
                  fontSize: '14px'
                }}>
                  Available Time Slots *
                </label>
                <div style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(4, 1fr)', 
                  gap: '10px'
                }}>
                  {timeSlots.map(time => {
                    const isBooked = bookedSlots.includes(time);
                    const isSelected = formData.time === time;
                    
                    let backgroundColor = '#f5f5f5';
                    let textColor = '#333';
                    let cursor = 'pointer';
                    
                    if (isBooked) {
                      backgroundColor = '#f0f0f0';
                      textColor = '#ccc';
                      cursor = 'not-allowed';
                    } else if (isSelected) {
                      backgroundColor = '#0B2E59';
                      textColor = 'white';
                    }
                    
                    return (
                      <button
                        key={time}
                        type="button"
                        onClick={() => !isBooked && setFormData({...formData, time})}
                        disabled={isBooked}
                        style={{
                          padding: '12px 8px',
                          background: backgroundColor,
                          color: textColor,
                          border: isSelected ? '1px solid #0B2E59' : '1px solid #ddd',
                          borderRadius: '8px',
                          cursor: cursor,
                          fontSize: '14px',
                          fontWeight: isSelected ? '500' : 'normal',
                          transition: 'all 0.2s'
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
              <label style={{ 
                display: 'block', 
                marginBottom: '8px', 
                color: '#0B2E59', 
                fontWeight: '500',
                fontSize: '14px'
              }}>
                Branch *
              </label>
              <select 
                name="branch" 
                value={formData.branch} 
                onChange={handleInputChange} 
                required 
                style={{ 
                  width: '100%', 
                  padding: '12px', 
                  border: '1px solid #ddd', 
                  borderRadius: '8px', 
                  fontSize: '16px',
                  background: 'white'
                }}
              >
                {branches.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>

            <div style={{ marginBottom: '24px' }}>
              <label style={{ 
                display: 'block', 
                marginBottom: '8px', 
                color: '#0B2E59', 
                fontWeight: '500',
                fontSize: '14px'
              }}>
                Notes (optional)
              </label>
              <textarea 
                name="notes" 
                value={formData.notes} 
                onChange={handleInputChange} 
                rows="3" 
                placeholder="Any special requests?"
                style={{ 
                  width: '100%', 
                  padding: '12px', 
                  border: '1px solid #ddd', 
                  borderRadius: '8px', 
                  fontSize: '14px',
                  fontFamily: 'inherit',
                  resize: 'vertical'
                }} 
              />
            </div>

            <div style={{ 
              display: 'flex', 
              gap: '12px', 
              justifyContent: 'flex-end',
              borderTop: '1px solid #eee',
              paddingTop: '20px'
            }}>
              <button 
                type="button" 
                onClick={() => setShowAppointmentForm(false)} 
                style={{ 
                  padding: '12px 24px', 
                  background: 'white', 
                  color: '#666', 
                  border: '1px solid #ddd', 
                  borderRadius: '8px', 
                  fontSize: '15px', 
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                disabled={loading || !formData.time}
                style={{ 
                  padding: '12px 32px', 
                  background: '#0B2E59', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '8px', 
                  fontSize: '15px', 
                  fontWeight: '500', 
                  cursor: (loading || !formData.time) ? 'not-allowed' : 'pointer',
                  opacity: (loading || !formData.time) ? 0.7 : 1
                }}
              >
                {loading ? 'Scheduling...' : 'Schedule'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F5F7FA', fontFamily: 'Arial, sans-serif' }}>
      <style>{notificationStyles}</style>
      
      {/* Header */}
      <div style={{ 
        background: '#0B2E59', 
        color: 'white', 
        padding: '20px 30px', 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center' 
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <button 
            onClick={onLogout} 
            style={{ 
              background: 'transparent', 
              color: 'white', 
              border: '2px solid white', 
              padding: '8px 16px', 
              borderRadius: '5px', 
              cursor: 'pointer' 
            }}
          >
            ← Logout
          </button>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>VIP Client Space</h1>
            <p style={{ fontSize: '14px', opacity: '0.9' }}>Welcome, {user?.first_name} {user?.last_name}</p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <NotificationBell />
          <div style={{ 
            background: '#D71920', 
            padding: '8px 20px', 
            borderRadius: '25px', 
            fontSize: '14px',
            fontWeight: 'bold'
          }}>
            ⭐ VIP
          </div>
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '30px' }}>
        {renderAppointments()}
      </div>

      {/* Appointment Form Modal */}
      {showAppointmentForm && renderAppointmentForm()}
    </div>
  );
};

export default VipDashboard;