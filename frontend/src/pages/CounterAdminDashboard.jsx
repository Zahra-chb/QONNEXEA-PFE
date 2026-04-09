/* eslint-disable react-hooks/exhaustive-deps */
// frontend/src/pages/CounterAdminDashboard.jsx

import React, { useState, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import { API_URL } from '../config';

const API_BASE = API_URL;

const CounterAdminDashboard = ({ admin, onLogout }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  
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
        console.log(`📊 Appointments loaded: ${all.length} total (Pending: ${all.filter(apt => apt.confirmation_status === 'pending').length}, Confirmed: ${all.filter(apt => apt.confirmation_status === 'confirmed').length})`);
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
        
        // Refresh all data immediately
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
        // Refresh all data immediately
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
    
    // IMPORTANT: Refresh data on ALL these events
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

  // Render Dashboard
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
        <div style={{ background: 'linear-gradient(135deg, #28a745 0%, #20c997 100%)', padding: '20px', borderRadius: '12px', color: 'white', textAlign: 'center' }}>
          <p style={{ fontSize: '14px', opacity: 0.9 }}>✅ Completed Tickets</p>
          <p style={{ fontSize: '42px', fontWeight: 'bold' }}>{dashboardData.completedTickets}</p>
        </div>
        <div style={{ background: 'linear-gradient(135deg, #ffc107 0%, #e0a800 100%)', padding: '20px', borderRadius: '12px', color: '#333', textAlign: 'center' }}>
          <p style={{ fontSize: '14px', opacity: 0.9 }}>⏰ Missed Tickets</p>
          <p style={{ fontSize: '42px', fontWeight: 'bold' }}>{dashboardData.missedTickets}</p>
        </div>
      </div>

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

      <div style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginBottom: '30px' }}>
        <h3 style={{ fontSize: '18px', color: '#0B2E59', marginBottom: '15px' }}>📊 Performance Summary</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
          <div>
            <p style={{ color: '#666', fontSize: '13px', marginBottom: '5px' }}>Satisfaction Rate</p>
            <p style={{ fontSize: '28px', fontWeight: 'bold', color: '#0B2E59' }}>{dashboardData.satisfactionRate}</p>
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

      <div style={{ background: 'white', borderRadius: '12px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
        <h3 style={{ fontSize: '18px', color: '#0B2E59', marginBottom: '15px' }}>🪟 Counters Monitoring</h3>
        {dashboardData.counters.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#999', padding: '20px' }}>No counters configured</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '15px' }}>
            {dashboardData.counters.map(counter => (
              <div key={counter.id} style={{ 
                background: counter.status === 'busy' ? '#FFF5F5' : '#F8F9FA', 
                padding: '16px', 
                borderRadius: '12px', 
                borderLeft: `4px solid ${counter.status === 'busy' ? '#D71920' : counter.status === 'active' ? '#28a745' : '#999'}`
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
                <div style={{ fontSize: '13px', color: '#666', marginBottom: '8px' }}>
                  📍 {counter.location || 'Main Hall'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  // Render Daily Report
  const renderDailyReport = () => (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '22px', color: '#0B2E59' }}>📊 Daily Report</h2>
        <input 
          type="date" 
          value={reportDate} 
          onChange={(e) => setReportDate(e.target.value)} 
          style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #ddd' }} 
        />
      </div>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '30px' }}>
        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', textAlign: 'center' }}>
          <p style={{ color: '#666' }}>Total Tickets</p>
          <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#0B2E59' }}>{dailyTickets.length}</p>
        </div>
        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', textAlign: 'center' }}>
          <p style={{ color: '#666' }}>Completed</p>
          <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#28a745' }}>{dailyTickets.filter(t => t.status === 'completed').length}</p>
        </div>
        <div style={{ background: 'white', padding: '20px', borderRadius: '12px', textAlign: 'center' }}>
          <p style={{ color: '#666' }}>Avg Wait Time</p>
          <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#0B2E59' }}>{calculateAvgWait()}</p>
        </div>
      </div>
      
      {loadingReport ? (
        <p>Loading tickets...</p>
      ) : dailyTickets.length === 0 ? (
        <p>No tickets found for {reportDate}</p>
      ) : (
        <div style={{ background: 'white', borderRadius: '12px', padding: '20px', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8f9fa', borderBottom: '2px solid #0B2E59' }}>
                <th style={{ padding: '12px', textAlign: 'left' }}>Ticket #</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Service</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Customer</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Status</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Wait Time</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Created</th>
              </tr>
            </thead>
            <tbody>
              {dailyTickets.map(ticket => (
                <tr key={ticket.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '12px', fontWeight: 'bold' }}>{ticket.ticket_number}</td>
                  <td style={{ padding: '12px' }}>{ticket.service || 'N/A'}</td>
                  <td style={{ padding: '12px' }}>{ticket.customer_name || 'Anonymous'}</td>
                  <td style={{ padding: '12px' }}>
                    <span style={{ 
                      background: ticket.status === 'completed' ? '#28a745' : ticket.status === 'waiting' ? '#ffc107' : ticket.status === 'missed' ? '#6c757d' : '#999',
                      color: 'white', 
                      padding: '4px 8px', 
                      borderRadius: '12px', 
                      fontSize: '12px' 
                    }}>
                      {ticket.status === 'completed' ? '✅ Completed' : ticket.status === 'waiting' ? '⏳ Waiting' : ticket.status === 'missed' ? '⏰ Missed' : ticket.status}
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>
                    {ticket.wait_time ? `${ticket.wait_time} min` : '0 min'}
                  </td>
                  <td style={{ padding: '12px', fontSize: '12px', color: '#666' }}>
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
        <h2 style={{ fontSize: '24px', color: '#0B2E59', fontWeight: 'bold' }}>📅 VIP Appointment Management</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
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
                <div key={apt.id} style={{ background: 'white', borderRadius: '12px', padding: '16px', borderLeft: '4px solid #FFA500', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                    <h4 style={{ fontSize: '16px', color: '#0B2E59', margin: 0, fontWeight: 'bold' }}>
                      {apt.client?.first_name} {apt.client?.last_name}
                    </h4>
                    <span style={{ background: '#D71920', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold' }}>VIP</span>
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
                      style={{ flex: 1, padding: '6px 10px', borderRadius: '8px', border: '1px solid #FFA500', fontSize: '11px', background: 'white' }}
                    >
                      <option value="">Select advisor</option>
                      {advisors.map(adv => (
                        <option key={adv.id} value={adv.id}>{adv.user?.first_name} {adv.user?.last_name}</option>
                      ))}
                    </select>
                    <button 
                      onClick={() => confirmAppointment(apt.id)}
                      disabled={!selectedAdvisor[apt.id]}
                      style={{ background: selectedAdvisor[apt.id] ? '#28a745' : '#ccc', color: 'white', padding: '6px 12px', border: 'none', borderRadius: '8px', cursor: selectedAdvisor[apt.id] ? 'pointer' : 'not-allowed', fontSize: '11px', fontWeight: 'bold' }}
                    >
                      Accept
                    </button>
                    <button 
                      onClick={() => cancelAppointment(apt.id)}
                      style={{ background: '#dc3545', color: 'white', padding: '6px 12px', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold' }}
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
                <div key={apt.id} style={{ background: 'white', borderRadius: '12px', padding: '16px', borderLeft: '4px solid #28a745', boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                    <h4 style={{ fontSize: '16px', color: '#0B2E59', margin: 0, fontWeight: 'bold' }}>
                      {apt.client?.first_name} {apt.client?.last_name}
                    </h4>
                    <span style={{ background: '#D71920', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold' }}>VIP</span>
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
                    <p style={{ margin: '6px 0', fontSize: '11px', color: '#0B2E59' }}>
                      👨‍💼 Advisor: {apt.advisor.user.first_name}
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
                <div key={apt.id} style={{ background: 'white', borderRadius: '12px', padding: '16px', borderLeft: '4px solid #dc3545', opacity: 0.8, boxShadow: '0 2px 8px rgba(0,0,0,0.05)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', flexWrap: 'wrap' }}>
                    <h4 style={{ fontSize: '16px', color: '#0B2E59', margin: 0, fontWeight: 'bold' }}>
                      {apt.client?.first_name} {apt.client?.last_name}
                    </h4>
                    <span style={{ background: '#D71920', color: 'white', padding: '2px 8px', borderRadius: '12px', fontSize: '10px', fontWeight: 'bold' }}>VIP</span>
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
                    <p style={{ margin: '6px 0', fontSize: '11px', color: '#dc3545' }}>
                      ❌ {apt.cancellation_reason.substring(0, 50)}
                    </p>
                  )}
                  {apt.cancelled_at && (
                    <p style={{ margin: '6px 0', fontSize: '10px', color: '#dc3545' }}>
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
      {/* Header */}
      <div style={{ background: '#0B2E59', color: 'white', padding: '20px 30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <button onClick={onLogout} style={{ background: 'transparent', color: 'white', border: '2px solid white', padding: '8px 16px', borderRadius: '8px', cursor: 'pointer' }}>← Logout</button>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Counter Administration</h1>
            <p style={{ fontSize: '14px', opacity: '0.9' }}>{admin?.first_name} {admin?.last_name}</p>
          </div>
        </div>
        <div style={{ background: '#D71920', padding: '8px 20px', borderRadius: '25px', fontSize: '14px' }}>
          {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>
      
      {/* Tabs */}
      <div style={{ background: 'white', borderBottom: '2px solid #E0E0E0', padding: '0 30px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', gap: '20px' }}>
          <button onClick={() => setActiveTab('dashboard')} style={{ padding: '15px 25px', background: 'none', border: 'none', borderBottom: activeTab === 'dashboard' ? '3px solid #0B2E59' : 'none', color: activeTab === 'dashboard' ? '#0B2E59' : '#666', cursor: 'pointer', fontWeight: activeTab === 'dashboard' ? 'bold' : 'normal' }}>
            📊 Dashboard
          </button>
          <button onClick={() => setActiveTab('report')} style={{ padding: '15px 25px', background: 'none', border: 'none', borderBottom: activeTab === 'report' ? '3px solid #0B2E59' : 'none', color: activeTab === 'report' ? '#0B2E59' : '#666', cursor: 'pointer', fontWeight: activeTab === 'report' ? 'bold' : 'normal' }}>
            📄 Daily Report
          </button>
          <button onClick={() => setActiveTab('appointments')} style={{ padding: '15px 25px', background: 'none', border: 'none', borderBottom: activeTab === 'appointments' ? '3px solid #0B2E59' : 'none', color: activeTab === 'appointments' ? '#0B2E59' : '#666', cursor: 'pointer', fontWeight: activeTab === 'appointments' ? 'bold' : 'normal' }}>
            📅 VIP Appointments
          </button>
        </div>
      </div>
      
      {/* Content */}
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