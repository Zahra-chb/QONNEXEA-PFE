// frontend/src/pages/CounterAdminDashboard.jsx

import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import ticketService from '../services/ticketService';
import counterService from '../services/counterService';
import statsService from '../services/statsService';

const getBackendUrl = () => {
  const hostname = window.location.hostname;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:5000';
  }
  return `http://${hostname}:5000`;
};

const API_BASE = getBackendUrl();

const CounterAdminDashboard = ({ admin, onLogout }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [dashboardData, setDashboardData] = useState({
    totalClients: 0,
    avgWaitTime: 0,
    activeCounters: 0,
    totalCounters: 0,
    satisfactionRate: '0%',
    avgRating: 0,
    totalServed: 0,
    cancelledTickets: 0,
    ticketsByService: [],
    queueEvolution: [],
    alerts: [],
    counters: []
  });

  const [appointments, setAppointments] = useState([]);
  const [advisors, setAdvisors] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [appointmentError, setAppointmentError] = useState('');

  const getToken = () => {
    return localStorage.getItem('token') || localStorage.getItem('auth_token');
  };

  const fetchAPI = async (url, options = {}) => {
    const token = getToken();
    if (!token) return { success: false, error: 'Not authenticated' };
    try {
      const response = await fetch(`${API_BASE}${url}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
          ...options.headers
        }
      });
      return await response.json();
    } catch (err) {
      return { success: false, error: err.message };
    }
  };

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      const countersResponse = await counterService.getAllCounters();
      let countersList = [];
      if (countersResponse.success) {
        countersList = countersResponse.counters || [];
      }
      
      const dailyResponse = await statsService.getDailyStats(selectedDate);
      let evolution = [];
      let ticketsByService = [];
      let totalClients = 0;
      let avgWaitTime = 0;
      
      if (dailyResponse.success && dailyResponse.data) {
        totalClients = dailyResponse.data.summary?.total_tickets || 0;
        avgWaitTime = parseFloat(dailyResponse.data.summary?.avg_wait_time) || 0;
        ticketsByService = dailyResponse.data.service_breakdown || [];
        evolution = dailyResponse.data.hourly_distribution?.map(stat => ({
          time: stat.hour,
          tickets: stat.tickets || 0
        })) || [];
      }
      
      const realtimeResponse = await statsService.getRealTimeStats();
      let alertsList = [];
      if (realtimeResponse.success && realtimeResponse.data) {
        alertsList = realtimeResponse.data.alerts?.map((alert, index) => ({
          id: Date.now() + index,
          message: alert.message,
          severity: alert.priority || 'medium'
        })) || [];
      }
      
      const surveyResponse = await fetchAPI('/api/survey/stats');
      let avgRating = 0;
      let satisfactionRate = '0%';
      let totalServed = 0;
      
      if (surveyResponse.success && surveyResponse.data) {
        avgRating = surveyResponse.data.average_rating || 0;
        satisfactionRate = surveyResponse.data.satisfaction_rate || '0%';
        totalServed = surveyResponse.data.total_surveys || 0;
      }
      
      const cancelledResponse = await fetchAPI('/api/tickets?status=cancelled&limit=1');
      let cancelledTickets = 0;
      if (cancelledResponse.success && cancelledResponse.data) {
        cancelledTickets = cancelledResponse.data.total || 0;
      }
      
      const activeCounters = countersList.filter(c => c.status === 'active' || c.status === 'busy').length;
      const totalCounters = countersList.length;
      
      setDashboardData({
        totalClients,
        avgWaitTime,
        activeCounters,
        totalCounters,
        satisfactionRate,
        avgRating,
        totalServed,
        cancelledTickets,
        ticketsByService,
        queueEvolution: evolution,
        alerts: alertsList,
        counters: countersList
      });
      
    } catch (err) {
      console.error('Error loading dashboard:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const loadAppointmentsData = async () => {
    try {
      setLoadingAppointments(true);
      setAppointmentError('');
      const token = getToken();
      if (!token) {
        setAppointmentError('Not authenticated');
        setLoadingAppointments(false);
        return;
      }
      const response = await fetch(`${API_BASE}/api/admin/appointments`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setAppointments(data.appointments || []);
      } else {
        setAppointmentError(data.error || 'Error loading appointments');
      }
    } catch (err) {
      console.error('Error loading appointments:', err);
      setAppointmentError('Failed to load appointments');
    } finally {
      setLoadingAppointments(false);
    }
  };

  const loadAdvisorsData = async () => {
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/api/vip/advisors`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setAdvisors(data.advisors);
      }
    } catch (err) {
      console.error('Error loading advisors:', err);
    }
  };

  const confirmAppointment = async (appointmentId, advisorId) => {
    if (!advisorId) {
      alert('Please select an advisor first');
      return;
    }
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/api/admin/appointments/${appointmentId}/confirm`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ advisorId })
      });
      const data = await response.json();
      if (data.success) {
        alert('✅ Appointment confirmed');
        loadAppointmentsData();
        loadDashboardData();
      } else {
        alert('❌ Error: ' + data.error);
      }
    } catch (err) {
      console.error('Error confirming appointment:', err);
      alert('Network error');
    }
  };

  const cancelAppointment = async (appointmentId) => {
    const cancelReason = prompt('Cancellation reason (optional):');
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/api/admin/appointments/${appointmentId}/cancel`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ reason: cancelReason || '' })
      });
      const data = await response.json();
      if (data.success) {
        alert('✅ Appointment cancelled');
        loadAppointmentsData();
        loadDashboardData();
      } else {
        alert('❌ Error: ' + data.error);
      }
    } catch (err) {
      console.error('Error cancelling appointment:', err);
      alert('Network error');
    }
  };

  const handleDismissAlert = (alertId) => {
    setDashboardData(prev => ({
      ...prev,
      alerts: prev.alerts.filter(a => a.id !== alertId)
    }));
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      loadDashboardData();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const socket = io(API_BASE);
    socket.on('connect', () => console.log('✅ WebSocket connected'));
    socket.on('stats_update', () => loadDashboardData());
    socket.on('ticket_update', () => loadDashboardData());
    socket.on('counter_update', () => loadDashboardData());
    return () => socket.disconnect();
  }, []);

  useEffect(() => {
    if (activeTab === 'appointments') {
      loadAppointmentsData();
      loadAdvisorsData();
    }
  }, [activeTab]);

  const renderDashboard = () => (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '30px' }}>
        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderTop: '4px solid #0B2E59' }}>
          <p style={{ color: '#666', fontSize: '14px', marginBottom: '8px' }}>👥 Today's Clients</p>
          <p style={{ fontSize: '36px', fontWeight: 'bold', color: '#0B2E59' }}>{dashboardData.totalClients}</p>
        </div>
        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderTop: '4px solid #0B2E59' }}>
          <p style={{ color: '#666', fontSize: '14px', marginBottom: '8px' }}>⏱️ Avg Wait Time</p>
          <p style={{ fontSize: '36px', fontWeight: 'bold', color: '#0B2E59' }}>{dashboardData.avgWaitTime} min</p>
        </div>
        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderTop: '4px solid #0B2E59' }}>
          <p style={{ color: '#666', fontSize: '14px', marginBottom: '8px' }}>⭐ Satisfaction</p>
          <p style={{ fontSize: '36px', fontWeight: 'bold', color: '#0B2E59' }}>{dashboardData.avgRating} / 5</p>
        </div>
        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderTop: '4px solid #0B2E59' }}>
          <p style={{ color: '#666', fontSize: '14px', marginBottom: '8px' }}>🪟 Active Counters</p>
          <p style={{ fontSize: '36px', fontWeight: 'bold', color: '#0B2E59' }}>{dashboardData.activeCounters}/{dashboardData.totalCounters}</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px', marginBottom: '30px' }}>
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <h3 style={{ fontSize: '18px', color: '#0B2E59', marginBottom: '15px' }}>📋 Service Distribution</h3>
          {dashboardData.ticketsByService.length === 0 ? (
            <p style={{ color: '#999', textAlign: 'center', padding: '20px' }}>No tickets today</p>
          ) : (
            dashboardData.ticketsByService.map((service, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: idx < dashboardData.ticketsByService.length - 1 ? '1px solid #eee' : 'none' }}>
                <span style={{ fontWeight: '500' }}>{service.service}</span>
                <span style={{ background: '#f0f0f0', padding: '2px 10px', borderRadius: '20px' }}>{service.count} tickets</span>
              </div>
            ))
          )}
        </div>
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <h3 style={{ fontSize: '18px', color: '#0B2E59', marginBottom: '15px' }}>📊 Satisfaction Details</h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
            <span>Satisfaction Rate:</span>
            <span style={{ fontWeight: 'bold', color: '#0B2E59' }}>{dashboardData.satisfactionRate}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
            <span>Total Surveys:</span>
            <span style={{ fontWeight: 'bold', color: '#0B2E59' }}>{dashboardData.totalServed}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Cancelled Tickets:</span>
            <span style={{ fontWeight: 'bold', color: '#D71920' }}>{dashboardData.cancelledTickets}</span>
          </div>
        </div>
      </div>

      <div style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginBottom: '30px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '18px', color: '#0B2E59' }}>📈 Queue Evolution</h3>
          <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} style={{ padding: '5px 10px', borderRadius: '5px', border: '1px solid #ddd' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', height: '200px', gap: '10px', overflowX: 'auto', paddingBottom: '10px' }}>
          {dashboardData.queueEvolution.length === 0 ? (
            <p style={{ textAlign: 'center', width: '100%', color: '#999' }}>No data available</p>
          ) : (
            dashboardData.queueEvolution.map((item, idx) => (
              <div key={idx} style={{ flex: 1, minWidth: '40px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ height: `${Math.min((item.tickets / 50) * 180, 180)}px`, width: '100%', background: '#0B2E59', borderRadius: '4px 4px 0 0', transition: 'height 0.3s ease' }} />
                <span style={{ marginTop: '8px', fontSize: '11px', color: '#666' }}>{item.time}</span>
              </div>
            ))
          )}
        </div>
      </div>

      <div style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginBottom: '30px' }}>
        <h3 style={{ fontSize: '18px', color: '#0B2E59', marginBottom: '15px' }}>⚠️ Alerts</h3>
        {dashboardData.alerts.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#999', padding: '20px' }}>No active alerts</p>
        ) : (
          dashboardData.alerts.map(alert => (
            <div key={alert.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: alert.severity === 'high' ? '#FFEBEE' : '#FFF3CD', borderRadius: '8px', marginBottom: '8px' }}>
              <span>{alert.message}</span>
              <button onClick={() => handleDismissAlert(alert.id)} style={{ background: 'none', border: 'none', color: '#999', cursor: 'pointer', fontSize: '18px' }}>✖</button>
            </div>
          ))
        )}
      </div>

      <div style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
        <h3 style={{ fontSize: '18px', color: '#0B2E59', marginBottom: '15px' }}>🪟 Counters Monitoring</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '15px' }}>
          {dashboardData.counters.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#999', padding: '20px' }}>No counters configured</p>
          ) : (
            dashboardData.counters.map(counter => (
              <div key={counter.id} style={{ background: '#f8f9fa', padding: '15px', borderRadius: '10px', borderLeft: counter.status === 'busy' ? '4px solid #D71920' : '4px solid #0B2E59' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={{ fontWeight: 'bold', fontSize: '16px' }}>Counter {counter.number}</span>
                  <span style={{ padding: '3px 10px', borderRadius: '20px', fontSize: '11px', background: counter.status === 'active' ? '#0B2E59' : counter.status === 'busy' ? '#D71920' : '#999', color: 'white' }}>
                    {counter.status === 'active' ? 'Active' : counter.status === 'busy' ? 'Busy' : counter.status || 'Inactive'}
                  </span>
                </div>
                {counter.employee && (
                  <div style={{ fontSize: '13px', color: '#666', marginBottom: '5px' }}>
                    👤 {counter.employee.first_name} {counter.employee.last_name}
                  </div>
                )}
                {counter.currentTicket && (
                  <div style={{ fontSize: '13px', color: '#0B2E59', marginTop: '5px' }}>
                    Ticket: {counter.currentTicket.ticket_number}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );

  const renderAppointments = () => (
    <div>
      <h2 style={{ fontSize: '22px', color: '#0B2E59', marginBottom: '20px', fontWeight: 'bold' }}>📅 VIP Appointment Management</h2>
      {loadingAppointments && <p>Loading appointments...</p>}
      {appointmentError && <p style={{ color: '#D71920' }}>{appointmentError}</p>}
      {!loadingAppointments && appointments.filter(apt => apt.confirmation_status === 'pending').length === 0 ? (
        <p style={{ color: '#999', textAlign: 'center', padding: '40px' }}>No pending appointments</p>
      ) : (
        <div style={{ display: 'grid', gap: '15px' }}>
          {appointments.filter(apt => apt.confirmation_status === 'pending').map(apt => (
            <div key={apt.id} style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderLeft: '4px solid #FFA500' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '15px' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '10px', flexWrap: 'wrap' }}>
                    <h3 style={{ fontSize: '18px', color: '#0B2E59', fontWeight: 'bold' }}>{apt.client?.first_name} {apt.client?.last_name}</h3>
                    <span style={{ background: '#D71920', color: 'white', padding: '3px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}>VIP</span>
                    <span style={{ background: '#FFA500', color: 'white', padding: '3px 10px', borderRadius: '12px', fontSize: '12px' }}>Pending</span>
                  </div>
                  <p style={{ color: '#666', marginBottom: '5px' }}><strong>Service:</strong> {apt.service?.name || apt.service_id}</p>
                  <p style={{ color: '#666', marginBottom: '5px' }}><strong>Date:</strong> {new Date(apt.scheduled_time).toLocaleString()}</p>
                  {apt.notes && <p style={{ color: '#666', fontSize: '14px', fontStyle: 'italic' }}><strong>Notes:</strong> {apt.notes}</p>}
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <select onChange={(e) => confirmAppointment(apt.id, e.target.value)} style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #0B2E59', background: 'white' }} defaultValue="">
                    <option value="" disabled>Select advisor</option>
                    {advisors.map(adv => (
                      <option key={adv.id} value={adv.id}>{adv.user?.first_name} {adv.user?.last_name}</option>
                    ))}
                  </select>
                  <button onClick={() => cancelAppointment(apt.id)} style={{ background: '#D71920', color: 'white', padding: '8px 15px', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>Cancel</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  if (loading && dashboardData.counters.length === 0) {
    return (
      <div style={{ minHeight: '100vh', background: '#F5F7FA', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid #0B2E59', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 15px' }} />
          <p>Loading dashboard...</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#F5F7FA', fontFamily: 'Arial, sans-serif' }}>
      <div style={{ background: '#0B2E59', color: 'white', padding: '20px 30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <button onClick={onLogout} style={{ background: 'transparent', color: 'white', border: '2px solid white', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer' }}>← Logout</button>
          <div><h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Counter Administration</h1><p style={{ fontSize: '14px', opacity: '0.9' }}>{admin?.first_name} {admin?.last_name}</p></div>
        </div>
        <div style={{ background: '#D71920', padding: '8px 20px', borderRadius: '25px', fontSize: '14px' }}>{new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</div>
      </div>

      <div style={{ background: 'white', borderBottom: '2px solid #E0E0E0', padding: '0 30px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', gap: '20px' }}>
          <button onClick={() => setActiveTab('dashboard')} style={{ padding: '15px 25px', background: 'none', border: 'none', borderBottom: activeTab === 'dashboard' ? '3px solid #0B2E59' : 'none', color: activeTab === 'dashboard' ? '#0B2E59' : '#666', cursor: 'pointer', fontWeight: activeTab === 'dashboard' ? 'bold' : 'normal' }}>📊 Dashboard</button>
          <button onClick={() => setActiveTab('appointments')} style={{ padding: '15px 25px', background: 'none', border: 'none', borderBottom: activeTab === 'appointments' ? '3px solid #0B2E59' : 'none', color: activeTab === 'appointments' ? '#0B2E59' : '#666', cursor: 'pointer', fontWeight: activeTab === 'appointments' ? 'bold' : 'normal' }}>📅 VIP Appointments</button>
        </div>
      </div>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '30px' }}>
        {error && <div style={{ background: '#FFEBEE', color: '#D71920', padding: '12px', borderRadius: '8px', marginBottom: '20px' }}>{error}</div>}
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'appointments' && renderAppointments()}
      </div>
    </div>
  );
};

export default CounterAdminDashboard;