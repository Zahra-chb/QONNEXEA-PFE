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
  const [exporting, setExporting] = useState(false);

  const [dashboardData, setDashboardData] = useState({
    totalClients: 0,
    avgWaitTime: 0,
    activeCounters: 0,
    totalCounters: 0,
    satisfactionRate: '0%',
    avgRating: 0,
    totalServed: 0,
    missedTickets: 0,
    completedTickets: 0,
    ticketsByService: [],
    queueEvolution: [],
    alerts: [],
    counters: []
  });

  const [dailyTickets, setDailyTickets] = useState([]);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [savedReports, setSavedReports] = useState([]);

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
    console.log('🔄 Loading dashboard data for date:', selectedDate);
    
    // 1. Récupérer les tickets du jour
    const token = getToken();
    const ticketsResponse = await fetch(`${API_BASE}/api/tickets/by-date?date=${selectedDate}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const ticketsData = await ticketsResponse.json();
    
    let ticketsList = [];
    if (ticketsData.success) {
      ticketsList = ticketsData.tickets || [];
    }
    
    // 2. Calculer les stats
    const totalClients = ticketsList.length;
    const completedTickets = ticketsList.filter(t => t.status === 'completed').length;
    const missedTickets = ticketsList.filter(t => t.status === 'missed').length;
    
    // 3. Calculer le temps d'attente moyen
// Calculer le temps d'attente moyen (basé sur wait_time de tous les tickets)
let totalWait = 0;
let waitCount = 0;
ticketsList.forEach(t => {
  // Pour les tickets complétés, on prend wait_time
  // Pour les tickets en attente, on calcule depuis création jusqu'à maintenant
  let waitTime = t.wait_time;
  if (t.status === 'waiting' && t.created_at) {
    waitTime = Math.floor((new Date() - new Date(t.created_at)) / 60000);
  }
  if (waitTime && waitTime > 0 && waitTime <= 120) { // Max 2h
    totalWait += waitTime;
    waitCount++;
  }
});
const avgWaitTime = waitCount > 0 ? Math.round(totalWait / waitCount) : 0;

// Afficher comme "45 min" au lieu de "44.6 min"
// Déjà fait avec Math.round
    
    // 4. Répartition par service
    const serviceMap = {};
    ticketsList.forEach(t => {
      const serviceName = t.service || 'Unknown';
      serviceMap[serviceName] = (serviceMap[serviceName] || 0) + 1;
    });
    const ticketsByService = Object.entries(serviceMap).map(([service, count]) => ({
      service,
      count
    }));
    
    // 5. Évolution horaire
    const hourlyMap = {};
    for (let i = 0; i < 24; i++) hourlyMap[i] = 0;
    ticketsList.forEach(t => {
      if (t.created_at) {
        const hour = new Date(t.created_at).getHours();
        hourlyMap[hour]++;
      }
    });
    const queueEvolution = Object.entries(hourlyMap).map(([hour, count]) => ({
      time: hour.toString().padStart(2, '0') + ':00',
      tickets: count
    }));
    
    // 6. Récupérer les compteurs
    const countersResponse = await counterService.getAllCounters();
    let countersList = [];
    if (countersResponse.success) {
      countersList = countersResponse.counters || [];
    }
    
    // 7. Compter les tickets servis par guichet
    const counterStats = {};
    countersList.forEach(c => {
      counterStats[c.number] = { ticketsServed: 0 };
    });
    ticketsList.forEach(t => {
      if (t.counter && counterStats[t.counter]) {
        counterStats[t.counter].ticketsServed++;
      }
    });
    
    const activeCounters = countersList.filter(c => c.status === 'active' || c.status === 'busy').length;
    const totalCounters = countersList.length;
    
    // 8. Récupérer les stats de satisfaction
    const surveyResponse = await fetchAPI('/api/survey/stats');
    let avgRating = 0;
    let satisfactionRate = '0%';
    let totalServed = 0;
    if (surveyResponse.success && surveyResponse.data) {
      avgRating = surveyResponse.data.average_rating || 0;
      satisfactionRate = surveyResponse.data.satisfaction_rate || '0%';
      totalServed = surveyResponse.data.total_surveys || 0;
    }
    
    setDashboardData({
      totalClients,
      avgWaitTime,
      activeCounters,
      totalCounters,
      satisfactionRate,
      avgRating,
      totalServed,
      missedTickets,
      completedTickets,
      ticketsByService,
      queueEvolution,
      alerts: [],
      counters: countersList.map(c => ({
        ...c,
        ticketsServed: counterStats[c.number]?.ticketsServed || 0
      }))
    });
    
    console.log('✅ Dashboard data loaded:', {
      totalClients,
      completedTickets,
      missedTickets,
      avgWaitTime
    });
    
  } catch (err) {
    console.error('Error loading dashboard:', err);
    setError('Failed to load dashboard data');
  } finally {
    setLoading(false);
  }
};

 const loadDailyReport = async (date = reportDate) => {
  try {
    setLoadingReport(true);
    console.log('📅 Loading daily report for date:', date);
    
    const token = getToken();
    // ✅ CORRIGE L'URL ICI
    const response = await fetch(`${API_BASE}/api/tickets/by-date?date=${date}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    const data = await response.json();
    console.log('📥 Daily report response:', data);
    
    if (data.success) {
      setDailyTickets(data.tickets || []);
      console.log(`✅ Loaded ${data.tickets?.length || 0} tickets`);
    } else {
      console.error('❌ Error:', data.error);
    }
  } catch (err) {
    console.error('❌ Error loading daily report:', err);
  } finally {
    setLoadingReport(false);
  }
};

  const loadSavedReports = async () => {
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/api/reports/list`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setSavedReports(data.reports || []);
      }
    } catch (err) {
      console.error('Error loading saved reports:', err);
    }
  };

 const exportReportPDF = async () => {
  setExporting(true);
  try {
    const token = getToken();
    const response = await fetch(`${API_BASE}/api/reports/export?date=${reportDate}`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    if (response.ok) {
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `report_${reportDate}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      alert('✅ Report generated and saved!');
      
      // Ajouter le rapport à la liste des rapports sauvegardés
      const newReport = {
        id: Date.now(),
        date: reportDate,
        ticket_count: dailyTickets.length,
        completed_count: dailyTickets.filter(t => t.status === 'completed').length,
        avg_wait: calculateAvgWait()
      };
      setSavedReports(prev => [newReport, ...prev]);
      
    } else {
      alert('❌ Failed to generate report');
    }
  } catch (err) {
    console.error('Error exporting report:', err);
    alert('Error generating report');
  } finally {
    setExporting(false);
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

  const formatTime = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'completed': return '#28a745';
      case 'waiting': return '#ffc107';
      case 'serving': return '#17a2b8';
      case 'called': return '#0B2E59';
      case 'missed': return '#6c757d';
      default: return '#6c757d';
    }
  };

  const getStatusText = (status) => {
    switch(status) {
      case 'completed': return '✅ Completed';
      case 'waiting': return '⏳ Waiting';
      case 'serving': return '🔄 Serving';
      case 'called': return '📞 Called';
      case 'missed': return '⏰ Missed';
      default: return status;
    }
  };

  const formatWaitTime = (createdAt, calledAt) => {
    if (!createdAt) return 'N/A';
    const created = new Date(createdAt);
    const called = calledAt ? new Date(calledAt) : new Date();
    const waitMinutes = Math.floor((called - created) / 60000);
    if (waitMinutes < 1) return '< 1 min';
    if (waitMinutes < 60) return `${waitMinutes} min`;
    return `${Math.floor(waitMinutes / 60)}h ${waitMinutes % 60}m`;
  };

const calculateAvgWait = () => {
  const completed = dailyTickets.filter(t => t.status === 'completed');
  if (completed.length === 0) return '0';
  
  const validWaits = completed.filter(t => t.wait_time && t.wait_time > 0 && t.wait_time <= 60);
  if (validWaits.length === 0) return '0';
  
  const totalWait = validWaits.reduce((sum, t) => sum + t.wait_time, 0);
  const avg = totalWait / validWaits.length;
  
  // ✅ Arrondi à l'entier le plus proche
  return Math.round(avg) + ' min';
};

  // ==================== LOAD DATA ON MOUNT ====================
  useEffect(() => {
    loadDashboardData();
  }, []);

  // WebSocket for real-time updates
  useEffect(() => {
    const socket = io(API_BASE);
    
    socket.on('connect', () => {
      console.log('✅ WebSocket connected - Admin dashboard');
    });
    
    const refreshData = () => {
      console.log('🔄 Real-time update received');
      loadDashboardData();
      if (activeTab === 'report') {
        loadDailyReport();
      }
    };
    
    socket.on('ticket_created', refreshData);
    socket.on('ticket_called', refreshData);
    socket.on('ticket_completed', refreshData);
    socket.on('counter_update', refreshData);
    socket.on('stats_update', refreshData);
    socket.on('daily_report_update', (data) => {
      if (activeTab === 'report' && data.date === reportDate) {
        loadDailyReport();
      }
    });
    
    return () => {
      socket.disconnect();
    };
  }, [activeTab, reportDate]);

  // Auto-refresh every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      console.log('🔄 Auto-refresh (30s)');
      loadDashboardData();
      if (activeTab === 'report') {
        loadDailyReport();
      }
    }, 30000);
    
    return () => clearInterval(interval);
  }, [activeTab]);

  // Refresh daily report when date changes
  useEffect(() => {
    if (activeTab === 'report') {
      loadDailyReport();
      loadSavedReports();
    }
  }, [reportDate, activeTab]);

  // Load appointments
  useEffect(() => {
    if (activeTab === 'appointments') {
      loadAppointmentsData();
      loadAdvisorsData();
    }
  }, [activeTab]);

  // ==================== RENDER DASHBOARD ====================
  const renderDashboard = () => (
    <div>
      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '30px' }}>
        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderTop: '4px solid #0B2E59' }}>
          <p style={{ color: '#666', fontSize: '14px', marginBottom: '8px' }}>👥 Today's Clients</p>
          <p style={{ fontSize: '36px', fontWeight: 'bold', color: '#0B2E59' }}>{dashboardData.totalClients}</p>
        </div>
        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderTop: '4px solid #0B2E59' }}>
          <p style={{ color: '#666', fontSize: '14px', marginBottom: '8px' }}>⏱️ Avg Wait Time</p>
<p style={{ fontSize: '36px', fontWeight: 'bold', color: '#0B2E59' }}>
  {Math.round(dashboardData.avgWaitTime)} min
</p>        </div>
        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderTop: '4px solid #0B2E59' }}>
          <p style={{ color: '#666', fontSize: '14px', marginBottom: '8px' }}>⭐ Satisfaction</p>
          <p style={{ fontSize: '36px', fontWeight: 'bold', color: '#0B2E59' }}>{dashboardData.avgRating} / 5</p>
        </div>
        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderTop: '4px solid #0B2E59' }}>
          <p style={{ color: '#666', fontSize: '14px', marginBottom: '8px' }}>🪟 Active Counters</p>
          <p style={{ fontSize: '36px', fontWeight: 'bold', color: '#0B2E59' }}>{dashboardData.activeCounters}/{dashboardData.totalCounters}</p>
        </div>
      </div>

      {/* Completed & Missed Tickets */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px', marginBottom: '30px' }}>
        <div style={{ background: 'linear-gradient(135deg, #28a745 0%, #20c997 100%)', padding: '20px', borderRadius: '12px', color: 'white', textAlign: 'center' }}>
          <p style={{ fontSize: '14px', opacity: 0.9 }}>✅ Completed Tickets</p>
          <p style={{ fontSize: '42px', fontWeight: 'bold' }}>{dashboardData.completedTickets}</p>
        </div>
        <div style={{ background: 'linear-gradient(135deg, #ffc107 0%, #e0a800 100%)', padding: '20px', borderRadius: '12px', color: '#333', textAlign: 'center' }}>
          <p style={{ fontSize: '14px', opacity: 0.9 }}>⏰ Missed Tickets</p>
          <p style={{ fontSize: '42px', fontWeight: 'bold' }}>{dashboardData.missedTickets}</p>
        </div>
      </div>

      {/* Service Distribution */}
      <div style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginBottom: '30px' }}>
        <h3 style={{ fontSize: '18px', color: '#0B2E59', marginBottom: '15px' }}>📋 Service Distribution</h3>
        {dashboardData.ticketsByService.length === 0 ? (
          <p style={{ color: '#999', textAlign: 'center', padding: '20px' }}>No tickets today</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '10px' }}>
            {dashboardData.ticketsByService.map((service, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', background: '#f8f9fa', borderRadius: '8px' }}>
                <span style={{ fontWeight: '500' }}>{service.service}</span>
                <span style={{ background: '#0B2E59', color: 'white', padding: '2px 10px', borderRadius: '20px', fontSize: '13px' }}>{service.count} tickets</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Performance Summary */}
      <div style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginBottom: '30px' }}>
        <h3 style={{ fontSize: '18px', color: '#0B2E59', marginBottom: '15px' }}>📊 Performance Summary</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
          <div>
            <p style={{ color: '#666', fontSize: '13px', marginBottom: '5px' }}>Satisfaction Rate</p>
            <p style={{ fontSize: '28px', fontWeight: 'bold', color: '#0B2E59' }}>{dashboardData.satisfactionRate}</p>
            <div style={{ height: '6px', background: '#E0E0E0', borderRadius: '3px', marginTop: '8px' }}>
              <div style={{ width: dashboardData.satisfactionRate, height: '100%', background: '#0B2E59', borderRadius: '3px' }} />
            </div>
          </div>
          <div>
            <p style={{ color: '#666', fontSize: '13px', marginBottom: '5px' }}>Total Surveys</p>
            <p style={{ fontSize: '28px', fontWeight: 'bold', color: '#0B2E59' }}>{dashboardData.totalServed}</p>
          </div>
          <div>
            <p style={{ color: '#666', fontSize: '13px', marginBottom: '5px' }}>Completion Rate</p>
            <p style={{ fontSize: '28px', fontWeight: 'bold', color: '#28a745' }}>
              {dashboardData.totalClients > 0 ? Math.round((dashboardData.completedTickets / dashboardData.totalClients) * 100) : 0}%
            </p>
          </div>
        </div>
      </div>

      {/* Queue Evolution */}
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

      {/* Counters Monitoring */}
      <div style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
        <h3 style={{ fontSize: '18px', color: '#0B2E59', marginBottom: '15px' }}>🪟 Counters Monitoring</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '15px' }}>
          {dashboardData.counters.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#999', padding: '20px' }}>No counters configured</p>
          ) : (
            dashboardData.counters.map(counter => (
              <div key={counter.id} style={{ 
                background: counter.status === 'busy' ? '#FFF5F5' : '#F8F9FA', 
                padding: '16px', 
                borderRadius: '12px', 
                borderLeft: `4px solid ${counter.status === 'busy' ? '#D71920' : counter.status === 'active' ? '#28a745' : '#999'}`,
                transition: 'all 0.2s ease'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <span style={{ fontWeight: 'bold', fontSize: '18px', color: '#0B2E59' }}>Counter #{counter.number}</span>
                  <span style={{ 
                    padding: '4px 12px', 
                    borderRadius: '20px', 
                    fontSize: '11px', 
                    fontWeight: '600',
                    background: counter.status === 'active' ? '#28a745' : counter.status === 'busy' ? '#D71920' : '#999',
                    color: 'white'
                  }}>
                    {counter.status === 'active' ? 'ACTIVE' : counter.status === 'busy' ? 'BUSY' : (counter.status || 'INACTIVE').toUpperCase()}
                  </span>
                </div>
                
                {counter.employee && (
                  <div style={{ fontSize: '13px', color: '#666', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>👤</span> {counter.employee.first_name} {counter.employee.last_name}
                  </div>
                )}
                
                <div style={{ fontSize: '13px', color: '#666', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>🕐 Opened:</span> {formatTime(counter.openedAt || counter.createdAt)}
                </div>
                
                {counter.closedAt && (
                  <div style={{ fontSize: '13px', color: '#666', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span>🔒 Closed:</span> {formatTime(counter.closedAt)}
                  </div>
                )}
                
                <div style={{ fontSize: '13px', color: '#0B2E59', marginTop: '8px', paddingTop: '8px', borderTop: '1px solid #eee', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>🎫</span> {counter.ticketsServed || 0} clients served
                </div>
                
                {counter.currentTicket && (
                  <div style={{ fontSize: '13px', color: '#D71920', marginTop: '5px' }}>
                    Currently serving: {counter.currentTicket.ticket_number}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );

  // ==================== RENDER DAILY REPORT ====================
const renderDailyReport = () => (
  <div>
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '15px' }}>
      <h2 style={{ fontSize: '22px', color: '#0B2E59', margin: 0 }}>📊 Daily Report</h2>
      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
        <input 
          type="date" 
          value={reportDate} 
          onChange={(e) => setReportDate(e.target.value)} 
          style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '14px' }} 
        />
      </div>
    </div>

    {/* Summary Cards */}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '30px' }}>
      <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', textAlign: 'center' }}>
        <p style={{ color: '#666', fontSize: '14px' }}>Total Tickets</p>
        <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#0B2E59' }}>{dailyTickets.length}</p>
      </div>
      <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', textAlign: 'center' }}>
        <p style={{ color: '#666', fontSize: '14px' }}>Completed</p>
        <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#28a745' }}>{dailyTickets.filter(t => t.status === 'completed').length}</p>
      </div>
      <div style={{ background: 'white', padding: '20px', borderRadius: '12px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', textAlign: 'center' }}>
        <p style={{ color: '#666', fontSize: '14px' }}>Avg Wait Time</p>
        <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#0B2E59' }}>{calculateAvgWait()}</p>
      </div>
    </div>

    {/* Tickets Table */}
    <div style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', overflowX: 'auto' }}>
      <h3 style={{ fontSize: '18px', color: '#0B2E59', marginBottom: '20px' }}>🎫 Ticket Details</h3>
      {loadingReport ? (
        <p style={{ textAlign: 'center', padding: '40px' }}>Loading tickets...</p>
      ) : dailyTickets.length === 0 ? (
        <p style={{ textAlign: 'center', color: '#999', padding: '40px' }}>No tickets found for {reportDate}</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f8f9fa', borderBottom: '2px solid #0B2E59' }}>
              <th style={{ padding: '12px', textAlign: 'left' }}>Ticket #</th>
              <th style={{ padding: '12px', textAlign: 'left' }}>Service</th>
              <th style={{ padding: '12px', textAlign: 'left' }}>Customer</th>
              <th style={{ padding: '12px', textAlign: 'left' }}>Status</th>
              <th style={{ padding: '12px', textAlign: 'left' }}>Wait Time</th>
              <th style={{ padding: '12px', textAlign: 'left' }}>Created At</th>
              <th style={{ padding: '12px', textAlign: 'left' }}>Completed At</th>
             </tr>
          </thead>
          <tbody>
            {dailyTickets.map(ticket => (
              <tr key={ticket.id} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '12px', fontWeight: 'bold', fontFamily: 'monospace' }}>{ticket.ticket_number}</td>
                <td style={{ padding: '12px' }}>{ticket.service || 'N/A'}</td>
                <td style={{ padding: '12px' }}>{ticket.customer_name || 'Anonymous'}</td>
                <td style={{ padding: '12px' }}>
                  <span style={{ 
                    background: ticket.status === 'completed' ? '#28a745' : 
                               ticket.status === 'waiting' ? '#ffc107' : 
                               ticket.status === 'serving' ? '#17a2b8' : 
                               ticket.status === 'missed' ? '#6c757d' : '#999',
                    color: 'white', 
                    padding: '4px 8px', 
                    borderRadius: '12px', 
                    fontSize: '12px' 
                  }}>
                    {ticket.status === 'completed' ? '✅ Completed' : 
                     ticket.status === 'waiting' ? '⏳ Waiting' : 
                     ticket.status === 'serving' ? '🔄 Serving' : 
                     ticket.status === 'missed' ? '⏰ Missed' : 
                     ticket.status === 'called' ? '📞 Called' : ticket.status}
                  </span>
                </td>
<td style={{ padding: '12px' }}>
  {(() => {
    if (ticket.wait_time !== null && ticket.wait_time !== undefined) {
      return `${ticket.wait_time} min`;
    }
    if (ticket.status === 'waiting' && ticket.created_at) {
      const wait = Math.floor((new Date() - new Date(ticket.created_at)) / 60000);
      return `${wait} min`;
    }
    return '0 min';
  })()}
</td>                <td style={{ padding: '12px', fontSize: '12px', color: '#666' }}>{ticket.created_at ? new Date(ticket.created_at).toLocaleString() : 'N/A'}</td>
                <td style={{ padding: '12px', fontSize: '12px', color: '#666' }}>{ticket.completed_at ? new Date(ticket.completed_at).toLocaleString() : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  </div>
);

  // ==================== RENDER APPOINTMENTS ====================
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
          <button onClick={() => setActiveTab('report')} style={{ padding: '15px 25px', background: 'none', border: 'none', borderBottom: activeTab === 'report' ? '3px solid #0B2E59' : 'none', color: activeTab === 'report' ? '#0B2E59' : '#666', cursor: 'pointer', fontWeight: activeTab === 'report' ? 'bold' : 'normal' }}>📄 Daily Report</button>
          <button onClick={() => setActiveTab('appointments')} style={{ padding: '15px 25px', background: 'none', border: 'none', borderBottom: activeTab === 'appointments' ? '3px solid #0B2E59' : 'none', color: activeTab === 'appointments' ? '#0B2E59' : '#666', cursor: 'pointer', fontWeight: activeTab === 'appointments' ? 'bold' : 'normal' }}>📅 VIP Appointments</button>
        </div>
      </div>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '30px' }}>
        {error && <div style={{ background: '#FFEBEE', color: '#D71920', padding: '12px', borderRadius: '8px', marginBottom: '20px' }}>{error}</div>}
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'report' && renderDailyReport()}
        {activeTab === 'appointments' && renderAppointments()}
      </div>
    </div>
  );
};

export default CounterAdminDashboard;