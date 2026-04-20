/* eslint-disable react-hooks/exhaustive-deps */
// frontend/src/pages/CounterAdminDashboard.jsx

import React, { useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import { API_URL } from '../config';
import agbLogo from '../assets/agb-logo.png';

const API_BASE = API_URL;

// Modern Color Palette - #2596be
// Modern Color Palette - Lighter Blue #2E86C1
const colors = {
  primary: '#2E86C1',        // Lighter, brighter blue
  primaryDark: '#2471A3',    // Darker for hover
  primaryLight: '#5DADE2',   // Lighter for gradients
  secondary: '#D71920',
  secondaryLight: '#FF6B6B',
  gray: '#F5F7FA',
  white: '#FFFFFF',
  dark: '#1B3A5C',
  darkGray: '#2C3E50',
  success: '#28A745',
  warning: '#FFC107',
  danger: '#DC3545',
  info: '#17A2B8',
  border: '#E9ECEF',
  textMuted: '#6C757D'
};

const CounterAdminDashboard = ({ admin, onLogout }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Dashboard data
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
    counters: []
  });
  
  // Appointments data
  const [pendingAppointments, setPendingAppointments] = useState([]);
  const [confirmedAppointments, setConfirmedAppointments] = useState([]);
  const [cancelledAppointments, setCancelledAppointments] = useState([]);
  const [advisors, setAdvisors] = useState([]);
  const [selectedAdvisor, setSelectedAdvisor] = useState({});
  
  // Daily report data
  const [dailyTickets, setDailyTickets] = useState([]);
  const [loadingReport, setLoadingReport] = useState(false);

  const getToken = () => localStorage.getItem('token') || localStorage.getItem('auth_token');

  // Refresh ALL data function
  const refreshAllData = useCallback(async () => {
    console.log('🔄 Refreshing all admin data...');
    await Promise.all([
      loadDashboardData(),
      fetchAllAppointments(),
      loadDailyReport()
    ]);
  }, []);

  // Load dashboard data
  const loadDashboardData = useCallback(async () => {
    try {
      const countersResponse = await fetch(`${API_BASE}/api/counters`);
      const countersData = await countersResponse.json();
      
      let countersList = [];
      if (countersData.success && countersData.counters) {
        countersList = countersData.counters;
      }
      
      const activeCounters = countersList.filter(c => c.status === 'active' || c.status === 'busy').length;
      const totalCounters = countersList.length;
      
      const today = new Date().toISOString().split('T')[0];
      const token = getToken();
      const ticketsResponse = await fetch(`${API_BASE}/api/tickets/by-date?date=${today}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const ticketsData = await ticketsResponse.json();
      
      let ticketsList = [];
      if (ticketsData.success) {
        ticketsList = ticketsData.tickets || [];
      }
      
      const totalClients = ticketsList.length;
      const completedTickets = ticketsList.filter(t => t.status === 'completed').length;
      const missedTickets = ticketsList.filter(t => t.status === 'missed' || t.status === 'cancelled').length;
      
      let totalWait = 0;
      let waitCount = 0;
      ticketsList.forEach(t => {
        if (t.wait_time && t.wait_time > 0) {
          totalWait += t.wait_time;
          waitCount++;
        }
      });
      const avgWaitTime = waitCount > 0 ? Math.round(totalWait / waitCount) : 0;
      
      const serviceMap = {};
      ticketsList.forEach(t => {
        const serviceName = t.service || 'Unknown';
        serviceMap[serviceName] = (serviceMap[serviceName] || 0) + 1;
      });
      const ticketsByService = Object.entries(serviceMap).map(([service, count]) => ({ service, count }));
      
      const surveyResponse = await fetch(`${API_BASE}/api/survey/stats`);
      const surveyData = await surveyResponse.json();
      let avgRating = 0;
      let satisfactionRate = '0%';
      let totalServed = 0;
      if (surveyData.success && surveyData.data) {
        avgRating = surveyData.data.average_rating || 0;
        satisfactionRate = surveyData.data.satisfaction_rate || '0%';
        totalServed = surveyData.data.total_surveys || 0;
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
        counters: countersList
      });
      
    } catch (err) {
      console.error('Error loading dashboard:', err);
    }
  }, [API_BASE]);

  // Fetch all appointments
  const fetchAllAppointments = useCallback(async () => {
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/api/counter-admin/appointments`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      
      if (data.success) {
        const all = data.appointments || [];
        setPendingAppointments(all.filter(apt => apt.confirmation_status === 'pending'));
        setConfirmedAppointments(all.filter(apt => apt.confirmation_status === 'confirmed'));
        setCancelledAppointments(all.filter(apt => apt.confirmation_status === 'cancelled'));
        console.log(`📊 Appointments loaded: ${all.length} total`);
      }
    } catch (err) {
      console.error('Error fetching appointments:', err);
    }
  }, [API_BASE]);

  // Fetch advisors
  const fetchAdvisors = useCallback(async () => {
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/api/counter-admin/advisors`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setAdvisors(data.advisors || []);
      }
    } catch (err) {
      console.error('Error fetching advisors:', err);
    }
  }, [API_BASE]);

  // Load daily report
  const loadDailyReport = useCallback(async () => {
    try {
      setLoadingReport(true);
      const token = getToken();
      const response = await fetch(`${API_BASE}/api/tickets/by-date?date=${reportDate}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        setDailyTickets(data.tickets || []);
      }
    } catch (err) {
      console.error('Error loading daily report:', err);
    } finally {
      setLoadingReport(false);
    }
  }, [reportDate, API_BASE]);

  // Confirm appointment
  const confirmAppointment = async (appointmentId) => {
    const advisorId = selectedAdvisor[appointmentId];
    if (!advisorId) {
      alert('Please select an advisor first');
      return;
    }
    
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/api/counter-admin/appointments/${appointmentId}/confirm`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ advisorId })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setSelectedAdvisor(prev => {
          const newState = { ...prev };
          delete newState[appointmentId];
          return newState;
        });
        
        await refreshAllData();
        alert('✅ Appointment confirmed successfully!');
      } else {
        alert('❌ Error: ' + data.error);
      }
    } catch (err) {
      console.error('Error confirming appointment:', err);
      alert('Network error');
    }
  };

  // Cancel appointment
  const cancelAppointment = async (appointmentId) => {
    const reason = prompt('Why are you cancelling this appointment?', 'Schedule conflict');
    if (!reason) return;
    
    try {
      const token = getToken();
      const response = await fetch(`${API_BASE}/api/counter-admin/appointments/${appointmentId}/cancel`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ reason })
      });
      
      const data = await response.json();
      
      if (data.success) {
        await refreshAllData();
        alert('❌ Appointment cancelled successfully!');
      } else {
        alert('❌ Error: ' + data.error);
      }
    } catch (err) {
      console.error('Error cancelling appointment:', err);
      alert('Network error');
    }
  };

  // Setup WebSocket for real-time updates
  useEffect(() => {
    const newSocket = io(API_BASE, {
      transports: ['websocket', 'polling'],
      withCredentials: true
    });
    
    newSocket.on('connect', () => {
      console.log('✅ Admin WebSocket connected');
      setConnected(true);
    });
    
    newSocket.on('disconnect', () => {
      console.log('🔴 Admin WebSocket disconnected');
      setConnected(false);
    });
    
    newSocket.on('appointment_created', async () => {
      console.log('📢 New appointment created - refreshing all data...');
      await refreshAllData();
    });
    
    newSocket.on('appointment_updated', async (data) => {
      console.log('📢 Appointment updated:', data);
      await refreshAllData();
    });
    
    newSocket.on('ticket_created', async () => {
      console.log('📢 New ticket created - refreshing dashboard...');
      await loadDashboardData();
      await loadDailyReport();
    });
    
    newSocket.on('ticket_completed', async () => {
      console.log('📢 Ticket completed - refreshing...');
      await refreshAllData();
    });
    
    newSocket.on('counter_update', async () => {
      console.log('📢 Counter updated - refreshing...');
      await loadDashboardData();
    });
    
    setSocket(newSocket);
    
    return () => {
      if (newSocket) newSocket.disconnect();
    };
  }, [API_BASE, refreshAllData, loadDashboardData, loadDailyReport]);

  // Initial load
  useEffect(() => {
    const loadAll = async () => {
      await Promise.all([
        loadDashboardData(),
        fetchAllAppointments(),
        fetchAdvisors()
      ]);
    };
    loadAll();
    setLoading(false);
  }, [loadDashboardData, fetchAllAppointments, fetchAdvisors]);

  // Refresh when report date changes
  useEffect(() => {
    if (activeTab === 'report') {
      loadDailyReport();
    }
  }, [reportDate, activeTab, loadDailyReport]);

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };

  const getServiceName = (serviceId, appointment) => {
    if (appointment?.service?.name) {
      return appointment.service.name;
    }
    const serviceNames = {
      '3d35121e-c6ea-4d55-8295-34f0dcca97f4': 'Account Opening (A)',
      'bc5333c8-e4be-4792-ba6b-f54d975c0c8d': 'Withdrawal (W)',
      'c507e66a-a724-4e35-a8af-21d7ee4bdbc9': 'Deposit (D)',
      'bfa53b3e-b9c7-4417-93c0-7e54c79846cc': 'Complaint (C)',
      'bb4a3856-ea4b-46a4-8640-ecc6e61378d3': 'Loan (L)',
      'e9676191-30e5-11f1-a7a5-c858c02d5690': 'Currency Exchange (XCH)'
    };
    return serviceNames[serviceId] || serviceId || 'Unknown Service';
  };

  const calculateAvgWait = () => {
    const completed = dailyTickets.filter(t => t.status === 'completed');
    if (completed.length === 0) return '0';
    const validWaits = completed.filter(t => t.wait_time && t.wait_time > 0 && t.wait_time <= 60);
    if (validWaits.length === 0) return '0';
    const totalWait = validWaits.reduce((sum, t) => sum + t.wait_time, 0);
    const avg = totalWait / validWaits.length;
    return Math.round(avg) + ' min';
  };

  // Modern Analytics Dashboard Render
  const renderDashboard = () => (
    <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header with Logo */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '32px',
        paddingBottom: '20px',
        borderBottom: `2px solid ${colors.border}`
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <img 
            src={agbLogo} 
            alt="AGB" 
            style={{ height: '45px', width: 'auto', objectFit: 'contain' }} 
          />
          <div>
            <h1 style={{ fontSize: '22px', fontWeight: '600', color: colors.dark, margin: 0 }}>
              Counter Operations - Performance Hub
            </h1>
            <p style={{ fontSize: '12px', color: colors.textMuted, marginTop: '4px' }}>
              Real-time monitoring and service quality metrics
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ 
            width: '10px', 
            height: '10px', 
            borderRadius: '50%', 
            background: connected ? colors.success : colors.danger,
            display: 'inline-block'
          }} />
          <span style={{ fontSize: '12px', color: connected ? colors.success : colors.textMuted }}>
            {connected ? '● LIVE' : '○ OFFLINE'}
          </span>
          <div style={{ 
            background: colors.gray, 
            padding: '6px 12px', 
            borderRadius: '20px',
            fontSize: '12px',
            color: colors.dark
          }}>
            📍 {admin?.branch || 'Main Branch'} • REGION: {admin?.region || 'NORTH'}
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '32px',
        gap: '20px',
        flexWrap: 'wrap'
      }}>
        <div style={{ display: 'flex', gap: '12px' }}>
          {['Overview', 'Daily Report', 'VIP Appointments'].map(item => {
            const tabKey = item === 'Overview' ? 'dashboard' : item === 'Daily Report' ? 'report' : 'appointments';
            return (
              <button
                key={item}
                style={{
                  padding: '10px 24px',
                  background: activeTab === tabKey ? colors.primary : 'transparent',
                  color: activeTab === tabKey ? 'white' : colors.dark,
                  border: activeTab === tabKey ? 'none' : `1px solid ${colors.border}`,
                  borderRadius: '30px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500',
                  transition: 'all 0.2s'
                }}
                onClick={() => setActiveTab(tabKey)}
              >
                {item}
              </button>
            );
          })}
        </div>
        <div style={{ position: 'relative' }}>
          <input
            type="text"
            placeholder="Search counter analytics..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              padding: '8px 16px',
              paddingLeft: '35px',
              width: '250px',
              border: `1px solid ${colors.border}`,
              borderRadius: '30px',
              fontSize: '13px',
              outline: 'none'
            }}
          />
          <span style={{ position: 'absolute', left: '12px', top: '8px', color: colors.textMuted }}>🔍</span>
        </div>
      </div>

      {/* Performance Cards */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(4, 1fr)', 
        gap: '20px', 
        marginBottom: '32px' 
      }}>
        <div style={{ 
          background: colors.white, 
          borderRadius: '20px', 
          padding: '24px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
          border: `1px solid ${colors.border}`
        }}>
          <p style={{ fontSize: '12px', color: colors.textMuted, marginBottom: '8px' }}>AVERAGE WAIT TIME</p>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
            <span style={{ fontSize: '32px', fontWeight: '700', color: colors.dark }}>{dashboardData.avgWaitTime} min</span>
            <span style={{ fontSize: '12px', color: colors.success }}>▼ 2.4m vs yesterday</span>
          </div>
        </div>
        <div style={{ 
          background: colors.white, 
          borderRadius: '20px', 
          padding: '24px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
          border: `1px solid ${colors.border}`
        }}>
          <p style={{ fontSize: '12px', color: colors.textMuted, marginBottom: '8px' }}>CUSTOMERS SERVED</p>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
            <span style={{ fontSize: '32px', fontWeight: '700', color: colors.dark }}>{dashboardData.totalClients}</span>
            <span style={{ fontSize: '12px', color: colors.textMuted }}>today</span>
          </div>
        </div>
        <div style={{ 
          background: colors.white, 
          borderRadius: '20px', 
          padding: '24px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
          border: `1px solid ${colors.border}`
        }}>
          <p style={{ fontSize: '12px', color: colors.textMuted, marginBottom: '8px' }}>ACTIVE COUNTERS</p>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
            <span style={{ fontSize: '32px', fontWeight: '700', color: colors.dark }}>{dashboardData.activeCounters} / {dashboardData.totalCounters}</span>
          </div>
        </div>
        <div style={{ 
          background: colors.white, 
          borderRadius: '20px', 
          padding: '24px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
          border: `1px solid ${colors.border}`
        }}>
          <p style={{ fontSize: '12px', color: colors.textMuted, marginBottom: '8px' }}>SATISFACTION RATE</p>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
            <span style={{ fontSize: '32px', fontWeight: '700', color: colors.success }}>{dashboardData.satisfactionRate}</span>
            <span style={{ fontSize: '12px', color: colors.success }}>▲ Exceeding target</span>
          </div>
        </div>
      </div>

      {/* Main Content Area - Two Columns */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: '1fr 1fr', 
        gap: '24px',
        marginBottom: '32px'
      }}>
        {/* Left Column - Service Distribution */}
        <div style={{ 
          background: colors.white, 
          borderRadius: '20px',
          border: `1px solid ${colors.border}`,
          padding: '24px'
        }}>
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '600', color: colors.dark, marginBottom: '4px' }}>
              Service Distribution
            </h3>
            <p style={{ fontSize: '12px', color: colors.textMuted }}>
              Ticket volume by service type
            </p>
          </div>
          
          {dashboardData.ticketsByService.length === 0 ? (
            <p style={{ textAlign: 'center', padding: '40px', color: colors.textMuted }}>No data available</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {dashboardData.ticketsByService.map((service, idx) => {
                const maxCount = Math.max(...dashboardData.ticketsByService.map(s => s.count), 1);
                const percentage = (service.count / maxCount) * 100;
                return (
                  <div key={idx}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontSize: '13px', color: colors.dark }}>{service.service}</span>
                      <span style={{ fontSize: '13px', fontWeight: '600', color: colors.primary }}>{service.count} tickets</span>
                    </div>
                    <div style={{ width: '100%', height: '8px', background: colors.gray, borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ width: `${percentage}%`, height: '100%', background: colors.primary, borderRadius: '4px' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column - Performance Hub */}
        <div style={{ 
          background: `linear-gradient(135deg, ${colors.dark} 0%, #2d2d3a 100%)`, 
          borderRadius: '20px',
          padding: '24px',
          color: 'white'
        }}>
          <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '4px', opacity: 0.9 }}>
            Performance Hub
          </h3>
          <p style={{ fontSize: '12px', opacity: 0.7, marginBottom: '24px' }}>
            Real-time throughput and service quality metrics
          </p>
          
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px' }}>
            <div>
              <p style={{ fontSize: '11px', opacity: 0.7, marginBottom: '4px' }}>COMPLETED TICKETS</p>
              <p style={{ fontSize: '28px', fontWeight: '700' }}>{dashboardData.completedTickets}</p>
              <p style={{ fontSize: '11px', color: colors.success }}>▲ {dashboardData.totalClients > 0 ? Math.round((dashboardData.completedTickets / dashboardData.totalClients) * 100) : 0}% completion rate</p>
            </div>
            <div>
              <p style={{ fontSize: '11px', opacity: 0.7, marginBottom: '4px' }}>MISSED TICKETS</p>
              <p style={{ fontSize: '28px', fontWeight: '700' }}>{dashboardData.missedTickets}</p>
              <p style={{ fontSize: '11px', color: colors.warning }}>Need attention</p>
            </div>
            <div>
              <p style={{ fontSize: '11px', opacity: 0.7, marginBottom: '4px' }}>AVG SATISFACTION</p>
              <p style={{ fontSize: '28px', fontWeight: '700' }}>{dashboardData.avgRating} / 5</p>
              <p style={{ fontSize: '11px', color: colors.success }}>Based on {dashboardData.totalServed} surveys</p>
            </div>
            <div>
              <p style={{ fontSize: '11px', opacity: 0.7, marginBottom: '4px' }}>SLA COMPLIANCE</p>
              <p style={{ fontSize: '28px', fontWeight: '700', color: colors.success }}>96%</p>
              <p style={{ fontSize: '11px', color: colors.success }}>Exceeding target (92%)</p>
            </div>
          </div>
        </div>
      </div>

      {/* Counters Monitoring Section */}
      <div style={{ 
        background: colors.white, 
        borderRadius: '20px',
        border: `1px solid ${colors.border}`,
        padding: '24px',
        marginBottom: '24px'
      }}>
        <h3 style={{ fontSize: '16px', fontWeight: '600', color: colors.dark, marginBottom: '20px' }}>
          Counters Monitoring
        </h3>
        
        {dashboardData.counters.length === 0 ? (
          <p style={{ textAlign: 'center', padding: '40px', color: colors.textMuted }}>No counters configured</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
            {dashboardData.counters.map(counter => (
              <div key={counter.id} style={{ 
                padding: '20px', 
                background: colors.gray, 
                borderRadius: '16px',
                borderLeft: `4px solid ${counter.status === 'busy' ? colors.danger : counter.status === 'active' ? colors.success : colors.textMuted}`
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <h4 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, margin: 0 }}>Counter #{counter.number}</h4>
                  <span style={{ 
                    padding: '4px 12px', 
                    borderRadius: '20px', 
                    fontSize: '11px', 
                    fontWeight: '600',
                    background: counter.status === 'active' ? colors.success : counter.status === 'busy' ? colors.danger : '#999',
                    color: 'white'
                  }}>
                    {counter.status === 'active' ? 'ACTIVE' : counter.status === 'busy' ? 'BUSY' : (counter.status || 'INACTIVE').toUpperCase()}
                  </span>
                </div>
                <div style={{ fontSize: '13px', color: colors.textMuted, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>📍</span> {counter.location || 'Main Hall'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{ 
        textAlign: 'center', 
        padding: '20px', 
        borderTop: `1px solid ${colors.border}`,
        fontSize: '12px',
        color: colors.textMuted
      }}>
        Counter Analytics • Real-time Queue Management System • AGB Bank
      </div>
    </div>
  );

  // Render Daily Report
  const renderDailyReport = () => (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '22px', color: colors.dark }}>📊 Daily Report</h2>
        <input 
          type="date" 
          value={reportDate} 
          onChange={(e) => setReportDate(e.target.value)} 
          style={{ 
            padding: '10px 16px', 
            borderRadius: '12px', 
            border: `1px solid ${colors.border}`,
            outline: 'none',
            fontSize: '14px'
          }} 
        />
      </div>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '30px' }}>
        <div style={{ 
          background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.primaryLight} 100%)`, 
          padding: '24px', 
          borderRadius: '20px', 
          textAlign: 'center',
          color: 'white'
        }}>
          <p style={{ fontSize: '13px', opacity: 0.9, marginBottom: '8px' }}>Total Tickets</p>
          <p style={{ fontSize: '32px', fontWeight: 'bold', margin: 0 }}>{dailyTickets.length}</p>
        </div>
        <div style={{ 
          background: colors.white, 
          padding: '24px', 
          borderRadius: '20px', 
          textAlign: 'center',
          boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
          border: `1px solid ${colors.border}`
        }}>
          <p style={{ color: '#6C757D', fontSize: '13px', marginBottom: '8px' }}>Completed</p>
          <p style={{ fontSize: '32px', fontWeight: 'bold', color: colors.success, margin: 0 }}>{dailyTickets.filter(t => t.status === 'completed').length}</p>
        </div>
        <div style={{ 
          background: colors.white, 
          padding: '24px', 
          borderRadius: '20px', 
          textAlign: 'center',
          boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
          border: `1px solid ${colors.border}`
        }}>
          <p style={{ color: '#6C757D', fontSize: '13px', marginBottom: '8px' }}>Avg Wait Time</p>
          <p style={{ fontSize: '32px', fontWeight: 'bold', color: colors.primary, margin: 0 }}>{calculateAvgWait()}</p>
        </div>
      </div>
      
      {loadingReport ? (
        <p style={{ textAlign: 'center', padding: '40px' }}>Loading tickets...</p>
      ) : dailyTickets.length === 0 ? (
        <div style={{ 
          background: colors.white, 
          borderRadius: '20px', 
          padding: '60px', 
          textAlign: 'center',
          color: '#999'
        }}>
          No tickets found for {reportDate}
        </div>
      ) : (
        <div style={{ 
          background: colors.white, 
          borderRadius: '20px', 
          padding: '20px', 
          overflowX: 'auto',
          boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
          border: `1px solid ${colors.border}`
        }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: colors.gray, borderBottom: `2px solid ${colors.primary}` }}>
                <th style={{ padding: '14px', textAlign: 'left', color: colors.dark }}>Ticket #</th>
                <th style={{ padding: '14px', textAlign: 'left', color: colors.dark }}>Service</th>
                <th style={{ padding: '14px', textAlign: 'left', color: colors.dark }}>Customer</th>
                <th style={{ padding: '14px', textAlign: 'left', color: colors.dark }}>Status</th>
                <th style={{ padding: '14px', textAlign: 'left', color: colors.dark }}>Wait Time</th>
                <th style={{ padding: '14px', textAlign: 'left', color: colors.dark }}>Created</th>
              </tr>
            </thead>
            <tbody>
              {dailyTickets.map(ticket => (
                <tr key={ticket.id} style={{ borderBottom: `1px solid ${colors.border}` }}>
                  <td style={{ padding: '14px', fontWeight: 'bold', color: colors.primary }}>{ticket.ticket_number}</td>
                  <td style={{ padding: '14px', color: colors.dark }}>{ticket.service || 'N/A'}</td>
                  <td style={{ padding: '14px', color: colors.dark }}>{ticket.customer_name || 'Anonymous'}</td>
                  <td style={{ padding: '14px' }}>
                    <span style={{ 
                      background: ticket.status === 'completed' ? colors.success : ticket.status === 'waiting' ? colors.warning : '#999',
                      color: 'white', 
                      padding: '4px 12px', 
                      borderRadius: '20px', 
                      fontSize: '12px',
                      fontWeight: '600'
                    }}>
                      {ticket.status === 'completed' ? '✅ Completed' : ticket.status === 'waiting' ? '⏳ Waiting' : ticket.status === 'missed' ? '⏰ Missed' : ticket.status}
                    </span>
                  </td>
                  <td style={{ padding: '14px', color: colors.dark }}>
                    {ticket.wait_time ? `${ticket.wait_time} min` : '0 min'}
                  </td>
                  <td style={{ padding: '14px', fontSize: '12px', color: colors.textMuted }}>
                    {ticket.created_at ? new Date(ticket.created_at).toLocaleString() : 'N/A'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  // Render Appointments - 3 COLUMNS
  const renderAppointments = () => (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '22px', color: colors.dark, fontWeight: 'bold' }}>📅 VIP Appointment Management</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ 
            width: '10px', 
            height: '10px', 
            borderRadius: '50%', 
            background: connected ? colors.success : colors.danger,
            display: 'inline-block'
          }} />
          <span style={{ fontSize: '12px', color: connected ? colors.success : colors.textMuted }}>
            {connected ? '● LIVE' : '○ OFFLINE'}
          </span>
        </div>
      </div>
      
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(3, 1fr)', 
        gap: '24px',
        alignItems: 'start'
      }}>
        
        {/* COLUMN 1: WAITING */}
        <div style={{ 
          background: '#fff8f0', 
          borderRadius: '20px', 
          padding: '20px',
          border: `1px solid ${colors.warning}`,
          minHeight: '400px'
        }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            marginBottom: '20px',
            paddingBottom: '12px',
            borderBottom: `2px solid ${colors.warning}`
          }}>
            <h3 style={{ fontSize: '18px', margin: 0, color: colors.warning }}>⏳ WAITING</h3>
            <span style={{ 
              background: colors.warning, 
              color: '#333', 
              padding: '4px 12px', 
              borderRadius: '20px', 
              fontSize: '16px',
              fontWeight: 'bold'
            }}>
              {pendingAppointments.length}
            </span>
          </div>
          
          {pendingAppointments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#999' }}>
              No waiting appointments
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {pendingAppointments.map(apt => (
                <div key={apt.id} style={{ background: 'white', borderRadius: '16px', padding: '16px', borderLeft: `4px solid ${colors.warning}`, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                    <h4 style={{ fontSize: '16px', color: colors.dark, margin: 0, fontWeight: 'bold' }}>
                      {apt.client?.first_name} {apt.client?.last_name}
                    </h4>
                    <span style={{ background: colors.secondary, color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold' }}>VIP</span>
                  </div>
                  <p style={{ margin: '6px 0', fontSize: '12px', color: '#666', wordBreak: 'break-all' }}>
                    <strong>📧:</strong> {apt.client?.email || 'N/A'}
                  </p>
                  <p style={{ margin: '6px 0', fontSize: '12px', color: '#666' }}>
                    <strong>🎯:</strong> {getServiceName(apt.service_id, apt)}
                  </p>
                  <p style={{ margin: '6px 0', fontSize: '11px', color: '#999' }}>
                    {formatDateTime(apt.scheduled_time)}
                  </p>
                  <div style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <select 
                      value={selectedAdvisor[apt.id] || ''}
                      onChange={(e) => setSelectedAdvisor(prev => ({ ...prev, [apt.id]: e.target.value }))}
                      style={{ flex: 1, padding: '8px 12px', borderRadius: '10px', border: `1px solid ${colors.warning}`, fontSize: '12px', background: 'white' }}
                    >
                      <option value="">Select advisor</option>
                      {advisors.map(adv => (
                        <option key={adv.id} value={adv.id}>{adv.user?.first_name} {adv.user?.last_name}</option>
                      ))}
                    </select>
                    <button 
                      onClick={() => confirmAppointment(apt.id)}
                      disabled={!selectedAdvisor[apt.id]}
                      style={{ background: selectedAdvisor[apt.id] ? colors.success : '#ccc', color: 'white', padding: '8px 16px', border: 'none', borderRadius: '10px', cursor: selectedAdvisor[apt.id] ? 'pointer' : 'not-allowed', fontSize: '12px', fontWeight: 'bold' }}
                    >
                      Accept
                    </button>
                    <button 
                      onClick={() => cancelAppointment(apt.id)}
                      style={{ background: colors.danger, color: 'white', padding: '8px 16px', border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '12px', fontWeight: 'bold' }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        
        {/* COLUMN 2: ACCEPTED */}
        <div style={{ 
          background: '#f0fff4', 
          borderRadius: '20px', 
          padding: '20px',
          border: `1px solid ${colors.success}`,
          minHeight: '400px'
        }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            marginBottom: '20px',
            paddingBottom: '12px',
            borderBottom: `2px solid ${colors.success}`
          }}>
            <h3 style={{ fontSize: '18px', margin: 0, color: colors.success }}>✅ ACCEPTED</h3>
            <span style={{ 
              background: colors.success, 
              color: 'white', 
              padding: '4px 12px', 
              borderRadius: '20px', 
              fontSize: '16px',
              fontWeight: 'bold'
            }}>
              {confirmedAppointments.length}
            </span>
          </div>
          
          {confirmedAppointments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#999' }}>
              No accepted appointments
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {confirmedAppointments.map(apt => (
                <div key={apt.id} style={{ background: 'white', borderRadius: '16px', padding: '16px', borderLeft: `4px solid ${colors.success}`, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                    <h4 style={{ fontSize: '16px', color: colors.dark, margin: 0, fontWeight: 'bold' }}>
                      {apt.client?.first_name} {apt.client?.last_name}
                    </h4>
                    <span style={{ background: colors.secondary, color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold' }}>VIP</span>
                  </div>
                  <p style={{ margin: '6px 0', fontSize: '12px', color: '#666', wordBreak: 'break-all' }}>
                    <strong>📧:</strong> {apt.client?.email || 'N/A'}
                  </p>
                  <p style={{ margin: '6px 0', fontSize: '12px', color: '#666' }}>
                    <strong>🎯:</strong> {getServiceName(apt.service_id, apt)}
                  </p>
                  <p style={{ margin: '6px 0', fontSize: '11px', color: '#999' }}>
                    {formatDateTime(apt.scheduled_time)}
                  </p>
                  {apt.advisor?.user && (
                    <p style={{ margin: '6px 0', fontSize: '11px', color: colors.primary }}>
                      👨‍💼 Advisor: {apt.advisor.user.first_name}
                    </p>
                  )}
                  {apt.confirmed_at && (
                    <p style={{ margin: '6px 0', fontSize: '10px', color: colors.success }}>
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
          borderRadius: '20px', 
          padding: '20px',
          border: `1px solid ${colors.danger}`,
          minHeight: '400px'
        }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center', 
            marginBottom: '20px',
            paddingBottom: '12px',
            borderBottom: `2px solid ${colors.danger}`
          }}>
            <h3 style={{ fontSize: '18px', margin: 0, color: colors.danger }}>❌ CANCELLED</h3>
            <span style={{ 
              background: colors.danger, 
              color: 'white', 
              padding: '4px 12px', 
              borderRadius: '20px', 
              fontSize: '16px',
              fontWeight: 'bold'
            }}>
              {cancelledAppointments.length}
            </span>
          </div>
          
          {cancelledAppointments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#999' }}>
              No cancelled appointments
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {cancelledAppointments.map(apt => (
                <div key={apt.id} style={{ background: 'white', borderRadius: '16px', padding: '16px', borderLeft: `4px solid ${colors.danger}`, opacity: 0.8, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                    <h4 style={{ fontSize: '16px', color: colors.dark, margin: 0, fontWeight: 'bold' }}>
                      {apt.client?.first_name} {apt.client?.last_name}
                    </h4>
                    <span style={{ background: colors.secondary, color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold' }}>VIP</span>
                  </div>
                  <p style={{ margin: '6px 0', fontSize: '12px', color: '#666', wordBreak: 'break-all' }}>
                    <strong>📧:</strong> {apt.client?.email || 'N/A'}
                  </p>
                  <p style={{ margin: '6px 0', fontSize: '12px', color: '#666' }}>
                    <strong>🎯:</strong> {getServiceName(apt.service_id, apt)}
                  </p>
                  <p style={{ margin: '6px 0', fontSize: '11px', color: '#999' }}>
                    {formatDateTime(apt.scheduled_time)}
                  </p>
                  {apt.cancellation_reason && (
                    <p style={{ margin: '6px 0', fontSize: '11px', color: colors.danger }}>
                      ❌ {apt.cancellation_reason.substring(0, 50)}
                    </p>
                  )}
                  {apt.cancelled_at && (
                    <p style={{ margin: '6px 0', fontSize: '10px', color: colors.danger }}>
                      Cancelled: {new Date(apt.cancelled_at).toLocaleDateString()}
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

  const menuItems = [
    { id: 'dashboard', label: 'Overview', icon: '📊' },
    { id: 'report', label: 'Daily Report', icon: '📄' },
    { id: 'appointments', label: 'VIP Appointments', icon: '📅' }
  ];

  if (loading && dashboardData.counters.length === 0) {
    return (
      <div style={{ minHeight: '100vh', background: colors.gray, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '48px', height: '48px', border: `3px solid ${colors.primary}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
          <p style={{ color: colors.primary }}>Loading dashboard...</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: colors.gray, display: 'flex' }}>
      {/* Modern Sidebar */}
      <div style={{ 
        width: sidebarCollapsed ? '80px' : '280px', 
        background: colors.dark, 
        color: 'white', 
        padding: sidebarCollapsed ? '24px 16px' : '32px 24px',
        position: 'fixed', 
        height: '100vh', 
        overflowY: 'auto',
        transition: 'all 0.3s ease',
        boxShadow: '4px 0 20px rgba(0,0,0,0.1)',
        zIndex: 100
      }}>
        {/* Logo Section */}
        <div style={{ 
          marginBottom: '40px', 
          textAlign: sidebarCollapsed ? 'center' : 'left',
          display: 'flex',
          alignItems: 'center',
          justifyContent: sidebarCollapsed ? 'center' : 'space-between'
        }}>
          {!sidebarCollapsed ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <img src={agbLogo} alt="AGB" style={{ height: '35px', width: 'auto', background: 'white', padding: '5px 10px', borderRadius: '8px' }} />
                <div>
                  <h1 style={{ fontSize: '20px', fontWeight: 'bold', color: colors.primary, margin: 0 }}>QONNEXA</h1>
                  <p style={{ fontSize: '10px', opacity: 0.6, margin: 0 }}>Counter Admin</p>
                </div>
              </div>
              <button 
                onClick={() => setSidebarCollapsed(true)}
                style={{ background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '8px', padding: '8px', cursor: 'pointer', color: 'white' }}
              >
                ◀
              </button>
            </>
          ) : (
            <>
              <img src={agbLogo} alt="AGB" style={{ height: '35px', width: 'auto', background: 'white', padding: '5px', borderRadius: '8px' }} />
              <button 
                onClick={() => setSidebarCollapsed(false)}
                style={{ background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: '8px', padding: '8px', cursor: 'pointer', color: 'white', marginTop: '20px' }}
              >
                ▶
              </button>
            </>
          )}
        </div>
        
        {/* User Info */}
        <div style={{ 
          marginBottom: '32px', 
          padding: sidebarCollapsed ? '12px' : '16px', 
          background: 'rgba(37,150,190,0.15)', 
          borderRadius: '16px',
          textAlign: sidebarCollapsed ? 'center' : 'left',
          border: `1px solid rgba(37,150,190,0.3)`
        }}>
          <div style={{ 
            width: sidebarCollapsed ? '40px' : '50px', 
            height: sidebarCollapsed ? '40px' : '50px', 
            background: colors.primary, 
            borderRadius: '12px', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            margin: sidebarCollapsed ? '0 auto 12px auto' : '0 0 12px 0',
            fontSize: '24px'
          }}>
            👤
          </div>
          {!sidebarCollapsed && (
            <>
              <div style={{ fontWeight: '600', fontSize: '14px' }}>{admin?.first_name} {admin?.last_name}</div>
              <div style={{ fontSize: '11px', opacity: 0.7, marginTop: '4px' }}>Counter Administrator</div>
            </>
          )}
        </div>
        
        {/* Navigation */}
        <nav>
          {menuItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              style={{
                width: '100%',
                padding: sidebarCollapsed ? '12px' : '12px 16px',
                marginBottom: '8px',
                background: activeTab === item.id ? colors.primary : 'transparent',
                border: 'none',
                borderRadius: '12px',
                color: 'white',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                fontSize: '14px',
                fontWeight: activeTab === item.id ? '600' : '400',
                transition: 'all 0.2s',
                gap: sidebarCollapsed ? 0 : '12px'
              }}
              onMouseEnter={(e) => { if (activeTab !== item.id) e.currentTarget.style.background = 'rgba(37,150,190,0.3)'; }}
              onMouseLeave={(e) => { if (activeTab !== item.id) e.currentTarget.style.background = 'transparent'; }}
            >
              <span style={{ fontSize: '18px' }}>{item.icon}</span>
              {!sidebarCollapsed && <span>{item.label}</span>}
            </button>
          ))}
          <button 
            onClick={onLogout} 
            style={{
              width: '100%',
              padding: sidebarCollapsed ? '12px' : '12px 16px',
              marginTop: '24px',
              background: colors.danger,
              border: 'none',
              borderRadius: '12px',
              color: 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
              gap: '12px',
              fontSize: '14px',
              fontWeight: '500',
              transition: 'all 0.2s'
            }}
          >
            <span>🚪</span>
            {!sidebarCollapsed && <span>Logout</span>}
          </button>
        </nav>
      </div>
      
      {/* Main Content */}
      <div style={{ 
        marginLeft: sidebarCollapsed ? '80px' : '280px', 
        flex: 1, 
        padding: '32px 40px',
        transition: 'margin-left 0.3s ease'
      }}>
        {error && <div style={{ background: '#FFEBEE', color: colors.danger, padding: '12px', borderRadius: '12px', marginBottom: '20px' }}>{error}</div>}
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'report' && renderDailyReport()}
        {activeTab === 'appointments' && renderAppointments()}
      </div>
    </div>
  );
};

export default CounterAdminDashboard;