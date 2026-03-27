// frontend/src/pages/CounterAdminDashboard.jsx

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL } from '../config';
import ticketService from '../services/ticketService';
import counterService from '../services/counterService';
import statsService from '../services/statsService';
import authService from '../services/authService';

const API_BASE = API_BASE_URL;
console.log('🔍 API_BASE:', API_BASE);
const CounterAdminDashboard = ({ admin, onLogout }) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('admin');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Admin stats
  const [todayStats, setTodayStats] = useState({
    totalClients: 128,
    avgWaitTime: 12,
    activeCounters: 5,
    ticketsByService: [
      { service: 'Withdrawal', count: 45 },
      { service: 'Deposit', count: 32 },
      { service: 'Account Opening', count: 18 },
      { service: 'Loan', count: 12 },
      { service: 'Complaint', count: 8 }
    ]
  });

  // Admin data
  const [adminStats, setAdminStats] = useState({
    totalSatisfaction: 4.2,
    satisfactionRate: '82%',
    totalServed: 128,
    cancelledTickets: 16,
    peakHour: '10:30 - 11:30',
    lastHourArrivals: 18,
    activeCounters: 5,
    closedCounters: 3
  });

  // Appointments data
  const [appointments, setAppointments] = useState([]);
  const [advisors, setAdvisors] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [appointmentError, setAppointmentError] = useState('');

  const [alerts, setAlerts] = useState([]);
  const [queueEvolution, setQueueEvolution] = useState([
    { time: '08:00', waiting: 5 },
    { time: '09:00', waiting: 12 },
    { time: '10:00', waiting: 25 },
    { time: '11:00', waiting: 32 },
    { time: '12:00', waiting: 28 },
    { time: '13:00', waiting: 15 },
    { time: '14:00', waiting: 8 },
    { time: '15:00', waiting: 4 }
  ]);
  const [counters, setCounters] = useState([]);
  const [recommendations, setRecommendations] = useState([
    { id: 1, title: 'Peak Hour Management', recommendation: 'Add one more counter between 10:00-12:00', expectedGain: 'Reduce wait time by 40%' },
    { id: 2, title: 'VIP Service Improvement', recommendation: 'Assign dedicated advisor for VIP clients', expectedGain: 'Increase VIP satisfaction by 25%' }
  ]);

  // Load data
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        
        // Get counters
        const countersResponse = await counterService.getAllCounters();
        if (countersResponse.success) {
          setCounters(countersResponse.counters || []);
          const activeCount = countersResponse.counters?.filter(c => c.status === 'active' || c.status === 'busy').length || 0;
          setAdminStats(prev => ({
            ...prev,
            activeCounters: activeCount
          }));
          setTodayStats(prev => ({
            ...prev,
            activeCounters: activeCount
          }));
        }
        
        setLoading(false);
        
      } catch (err) {
        console.error('Error loading dashboard:', err);
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Load appointments
  const loadAppointments = async () => {
  try {
    setLoadingAppointments(true);
    setAppointmentError('');
    const token = authService.getToken();
    
    // ✅ ADD THESE LOGS
    console.log('🔍 API_BASE:', API_BASE);
    console.log('🔍 Full URL:', `${API_BASE}/api/counter-admin/appointments`);
    console.log('🔍 Token exists:', token ? 'YES' : 'NO');
    console.log('🔍 Token value (first 20 chars):', token ? token.substring(0, 20) + '...' : 'none');
    
    const response = await fetch(`${API_BASE}/api/counter-admin/appointments`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    console.log('🔍 Response status:', response.status);
    
    const data = await response.json();
    console.log('📥 Appointments response:', data);
    
    if (data.success) {
      setAppointments(data.appointments || []);
    } else {
      setAppointmentError(data.error || 'Error loading appointments');
    }
  } catch (err) {
    console.error('❌ Error loading appointments:', err);
    setAppointmentError('Failed to load appointments: ' + err.message);
  } finally {
    setLoadingAppointments(false);
  }
};

  const loadAdvisors = async () => {
    try {
      const token = authService.getToken();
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

 
// Fix the confirmAppointment function
const confirmAppointment = async (appointmentId, advisorId) => {
  if (!advisorId) {
    alert('⚠️ Please select an advisor first');
    return;
  }
  
  try {
    const token = authService.getToken();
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
      alert('✅ Appointment confirmed!');
      loadAppointments();
    } else {
      alert('❌ Error: ' + data.error);
    }
  } catch (err) {
    console.error('Error confirming appointment:', err);
    alert('Network error');
  }
};

// Fix the cancelAppointment function
const cancelAppointment = async (appointmentId) => {
  const cancelReason = prompt('Raison de l\'annulation (optionnel):');
  try {
    const token = authService.getToken();
    // ✅ CHANGE THIS: from /api/admin to /api/counter-admin
    const response = await fetch(`${API_BASE}/api/counter-admin/appointments/${appointmentId}/cancel`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ reason: cancelReason || '' })
    });
    const data = await response.json();
    if (data.success) {
      alert('✅ Rendez-vous annulé');
      loadAppointments();
    } else {
      alert('❌ Erreur: ' + data.error);
    }
  } catch (err) {
    console.error('Error cancelling appointment:', err);
    alert('Erreur réseau');
  }
};

  useEffect(() => {
    if (activeTab === 'appointments') {
      loadAppointments();
      loadAdvisors();
    }
  }, [activeTab]);

  const handleDismissAlert = (alertId) => {
    setAlerts(alerts.filter(a => a.id !== alertId));
  };

  // ==================== RENDER FUNCTIONS ====================

  const renderAdminView = () => (
    <div>
      <h2 style={{ fontSize: '22px', color: '#0B2E59', marginBottom: '20px', fontWeight: 'bold' }}>📊 Satisfaction Statistics</h2>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '30px' }}>
        <div style={{ background: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <p style={{ color: '#666', fontSize: '14px' }}>Average Rating</p>
          <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#0B2E59' }}>{adminStats.totalSatisfaction} / 5</p>
        </div>
        <div style={{ background: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <p style={{ color: '#666', fontSize: '14px' }}>Satisfaction Rate</p>
          <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#0B2E59' }}>{adminStats.satisfactionRate}</p>
        </div>
        <div style={{ background: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <p style={{ color: '#666', fontSize: '14px' }}>Satisfied Customers</p>
          <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#0B2E59' }}>{Math.round(adminStats.totalServed * 0.82)}/{adminStats.totalServed}</p>
        </div>
      </div>

      <h2 style={{ fontSize: '22px', color: '#0B2E59', marginTop: '40px', marginBottom: '20px', fontWeight: 'bold' }}>📈 Queue Evolution</h2>
      
      <div style={{ background: 'white', borderRadius: '10px', padding: '25px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginBottom: '30px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '16px', color: '#333' }}>Today - {selectedDate}</h3>
          <input 
            type="date" 
            value={selectedDate} 
            onChange={(e) => setSelectedDate(e.target.value)} 
            style={{ padding: '5px', borderRadius: '5px', border: '1px solid #E0E0E0' }} 
          />
        </div>
        
        <div style={{ display: 'flex', alignItems: 'flex-end', height: '200px', gap: '10px', marginTop: '20px' }}>
          {queueEvolution.map((item, index) => (
            <div key={index} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{ height: `${Math.min((item.waiting / 50) * 180, 180)}px`, width: '100%', background: '#0B2E59', borderRadius: '5px 5px 0 0' }}></div>
              <span style={{ marginTop: '5px', fontSize: '12px', color: '#666' }}>{item.time}</span>
            </div>
          ))}
        </div>
      </div>

      <h2 style={{ fontSize: '22px', color: '#0B2E59', marginTop: '40px', marginBottom: '20px', fontWeight: 'bold' }}>⚠️ Alerts</h2>
      
      <div style={{ background: 'white', borderRadius: '10px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginBottom: '30px' }}>
        {alerts.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#999', padding: '20px' }}>No active alerts</p>
        ) : (
          alerts.map(alert => (
            <div key={alert.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px', background: alert.severity === 'high' ? '#FFEBEE' : alert.severity === 'medium' ? '#FFF3CD' : '#F0F0F0', borderRadius: '5px', marginBottom: '5px' }}>
              <span>{alert.message} - {alert.time}</span>
              <button onClick={() => handleDismissAlert(alert.id)} style={{ background: 'none', border: 'none', color: '#999', cursor: 'pointer' }}>✖</button>
            </div>
          ))
        )}
      </div>

      {recommendations.length > 0 && (
        <div style={{ marginBottom: '30px' }}>
          <h2 style={{ fontSize: '22px', color: '#0B2E59', marginBottom: '20px', fontWeight: 'bold' }}>💡 Recommendations</h2>
          <div style={{ background: '#E8F0FE', borderRadius: '10px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
            {recommendations.map((rec, index) => (
              <div key={rec.id || index} style={{ 
                padding: '15px', 
                marginBottom: index < recommendations.length - 1 ? '10px' : 0,
                borderBottom: index < recommendations.length - 1 ? '1px solid #B0C4DE' : 'none'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '5px' }}>
                  <span style={{ fontSize: '18px' }}>💡</span>
                  <span style={{ fontWeight: 'bold', color: '#0B2E59' }}>{rec.title}</span>
                </div>
                <p style={{ color: '#333', marginLeft: '28px' }}>{rec.recommendation}</p>
                <p style={{ color: '#0B2E59', fontSize: '14px', marginLeft: '28px', marginTop: '5px' }}>
                  Gain attendu: {rec.expectedGain}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <h2 style={{ fontSize: '22px', color: '#0B2E59', marginTop: '40px', marginBottom: '20px', fontWeight: 'bold' }}>📊 End of Day</h2>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
        <div style={{ background: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <p style={{ color: '#666', fontSize: '14px' }}>Total Customers</p>
          <p style={{ fontSize: '36px', fontWeight: 'bold', color: '#0B2E59' }}>{todayStats.totalClients}</p>
        </div>
        <div style={{ background: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <p style={{ color: '#666', fontSize: '14px' }}>Active Counters</p>
          <p style={{ fontSize: '36px', fontWeight: 'bold', color: '#0B2E59' }}>{adminStats.activeCounters}/{counters.length}</p>
        </div>
        <div style={{ background: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <p style={{ color: '#666', fontSize: '14px' }}>Cancellations</p>
          <p style={{ fontSize: '36px', fontWeight: 'bold', color: '#D71920' }}>{adminStats.cancelledTickets}</p>
        </div>
      </div>
    </div>
  );

  const renderAdminStats = () => (
    <div>
      <h2 style={{ fontSize: '22px', color: '#0B2E59', marginBottom: '20px', fontWeight: 'bold' }}>
        📊 Tableau de bord opérationnel
      </h2>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '30px' }}>
        <div style={{ background: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderLeft: '4px solid #0B2E59' }}>
          <p style={{ color: '#666', fontSize: '14px', marginBottom: '5px' }}>👥 Clients aujourd'hui</p>
          <p style={{ fontSize: '36px', fontWeight: 'bold', color: '#0B2E59' }}>{todayStats.totalClients}</p>
        </div>
        
        <div style={{ background: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderLeft: '4px solid #0B2E59' }}>
          <p style={{ color: '#666', fontSize: '14px', marginBottom: '5px' }}>⏱️ Temps d'attente moyen</p>
          <p style={{ fontSize: '36px', fontWeight: 'bold', color: '#0B2E59' }}>{todayStats.avgWaitTime} min</p>
        </div>
        
        <div style={{ background: 'white', padding: '20px', borderRadius: '10px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', borderLeft: '4px solid #0B2E59' }}>
          <p style={{ color: '#666', fontSize: '14px', marginBottom: '5px' }}>🪟 Guichets ouverts</p>
          <p style={{ fontSize: '36px', fontWeight: 'bold', color: '#0B2E59' }}>{todayStats.activeCounters}/{counters.length}</p>
        </div>
      </div>

      <h3 style={{ fontSize: '18px', color: '#333', marginBottom: '15px', fontWeight: 'bold' }}>📋 Répartition par service</h3>
      <div style={{ background: 'white', borderRadius: '10px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', marginBottom: '30px' }}>
        {todayStats.ticketsByService.map((service, index) => (
          <div key={index} style={{ display: 'flex', justifyContent: 'space-between', padding: '12px', borderBottom: index < todayStats.ticketsByService.length - 1 ? '1px solid #E0E0E0' : 'none' }}>
            <span style={{ fontWeight: 'bold', color: '#0B2E59' }}>{service.service}</span>
            <span style={{ background: '#f0f0f0', padding: '2px 10px', borderRadius: '15px' }}>{service.count} tickets</span>
          </div>
        ))}
      </div>

      <h3 style={{ fontSize: '18px', color: '#333', marginBottom: '15px', fontWeight: 'bold' }}>🪟 Surveillance des guichets</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '15px' }}>
        {counters.map(counter => (
          <div key={counter.id} style={{ 
            background: 'white', 
            padding: '15px', 
            borderRadius: '8px', 
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
            borderLeft: counter.status === 'busy' ? '4px solid #D71920' : '4px solid #0B2E59'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span style={{ fontWeight: 'bold', fontSize: '16px' }}>Guichet {counter.number}</span>
              <span style={{ 
                padding: '3px 8px', 
                borderRadius: '12px', 
                fontSize: '12px',
                background: counter.status === 'active' ? '#0B2E59' : 
                           counter.status === 'busy' ? '#D71920' : 
                           counter.status === 'break' ? '#FFA500' : '#999',
                color: 'white'
              }}>
                {counter.status === 'active' ? '🟢 Actif' : 
                 counter.status === 'busy' ? '🔴 Occupé' : 
                 counter.status === 'break' ? '🟡 Pause' : '⚫ Fermé'}
              </span>
            </div>
            
            <div style={{ color: '#999', fontSize: '13px', marginTop: '5px' }}>
              {counter.currentTicket ? 'En cours...' : 'Aucun ticket'}
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderAppointmentsView = () => (
  <div>
    <h2 style={{ fontSize: '22px', color: '#0B2E59', marginBottom: '20px', fontWeight: 'bold' }}>
      📅 VIP Appointment Management
    </h2>
    
    {loadingAppointments && <p>Loading appointments...</p>}
    {appointmentError && <p style={{ color: '#D71920' }}>{appointmentError}</p>}

    {!loadingAppointments && appointments.length === 0 ? (
      <p style={{ color: '#999', textAlign: 'center', padding: '40px' }}>No appointments found</p>
    ) : (
      <div style={{ display: 'grid', gap: '15px' }}>
        {appointments.map(apt => (
          <div key={apt.id} style={{ 
            background: 'white', 
            padding: '20px', 
            borderRadius: '10px', 
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            borderLeft: apt.confirmation_status === 'confirmed' ? '4px solid #0B2E59' : 
                       apt.confirmation_status === 'cancelled' ? '4px solid #D71920' : '4px solid #FFA500'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '10px', flexWrap: 'wrap' }}>
                  <h3 style={{ fontSize: '18px', color: '#0B2E59', fontWeight: 'bold' }}>
                    {apt.client?.first_name} {apt.client?.last_name}
                  </h3>
                  <span style={{ background: '#D71920', color: 'white', padding: '3px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}>VIP</span>
                  <span style={{ 
                    background: apt.confirmation_status === 'confirmed' ? '#0B2E59' : 
                               apt.confirmation_status === 'cancelled' ? '#D71920' : '#FFA500', 
                    color: 'white', 
                    padding: '3px 10px', 
                    borderRadius: '12px', 
                    fontSize: '12px' 
                  }}>
                    {apt.confirmation_status === 'confirmed' ? 'CONFIRMED' : 
                     apt.confirmation_status === 'cancelled' ? 'CANCELLED' : 'PENDING'}
                  </span>
                </div>
                
                <p style={{ color: '#666', marginBottom: '5px' }}>
                  <strong>Service:</strong> {apt.service?.name || apt.service_id}
                </p>
                <p style={{ color: '#666', marginBottom: '5px' }}>
                  <strong>Date:</strong> {new Date(apt.scheduled_time).toLocaleString()}
                </p>
                
                {apt.advisor && (
                  <p style={{ color: '#0B2E59', marginBottom: '5px' }}>
                    <strong>Advisor:</strong> {apt.advisor.user?.first_name} {apt.advisor.user?.last_name}
                  </p>
                )}
              </div>

              {apt.confirmation_status === 'pending' && (
                <div style={{ display: 'flex', gap: '10px' }}>
                  <select 
                    onChange={(e) => confirmAppointment(apt.id, e.target.value)} 
                    style={{ 
                      padding: '8px', 
                      borderRadius: '5px', 
                      border: '1px solid #0B2E59',
                      backgroundColor: 'white'
                    }} 
                    defaultValue=""
                  >
                    <option value="" disabled>Select advisor</option>
                    {advisors.length === 0 ? (
                      <option value="" disabled>No advisors available</option>
                    ) : (
                      advisors.map(adv => (
                        <option key={adv.id} value={adv.id}>
                          {adv.user?.first_name} {adv.user?.last_name}
                        </option>
                      ))
                    )}
                  </select>
                  <button 
                    onClick={() => confirmAppointment(apt.id, document.querySelector(`select[data-id="${apt.id}"]`)?.value)} 
                    style={{ 
                      background: '#0B2E59', 
                      color: 'white', 
                      padding: '8px 15px', 
                      border: 'none', 
                      borderRadius: '5px', 
                      cursor: 'pointer' 
                    }}
                  >
                    ✓ Confirm
                  </button>
                  <button 
                    onClick={() => cancelAppointment(apt.id)} 
                    style={{ 
                      background: '#D71920', 
                      color: 'white', 
                      padding: '8px 15px', 
                      border: 'none', 
                      borderRadius: '5px', 
                      cursor: 'pointer' 
                    }}
                  >
                    ✗ Cancel
                  </button>
                </div>
              )}
              
              {apt.confirmation_status === 'confirmed' && (
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button 
                    onClick={() => cancelAppointment(apt.id)} 
                    style={{ 
                      background: '#D71920', 
                      color: 'white', 
                      padding: '8px 15px', 
                      border: 'none', 
                      borderRadius: '5px', 
                      cursor: 'pointer' 
                    }}
                  >
                    ✗ Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);

  if (loading) {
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
      
      <div style={{ background: '#0B2E59', color: 'white', padding: '20px 30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <button onClick={onLogout} style={{ background: 'transparent', color: 'white', border: '2px solid white', padding: '8px 16px', borderRadius: '5px', cursor: 'pointer' }}>
            ← Logout
          </button>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Counter Administration</h1>
            <p style={{ fontSize: '14px', opacity: '0.9' }}>{admin?.first_name} {admin?.last_name}</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <div style={{ background: '#D71920', padding: '8px 20px', borderRadius: '25px', fontSize: '14px' }}>
            {new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
      </div>

      <div style={{ background: 'white', borderBottom: '2px solid #E0E0E0', padding: '0 30px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', gap: '20px' }}>
          <button onClick={() => setActiveTab('admin')} style={{ padding: '15px 25px', background: 'none', border: 'none', borderBottom: activeTab === 'admin' ? '3px solid #0B2E59' : 'none', color: activeTab === 'admin' ? '#0B2E59' : '#666', cursor: 'pointer' }}>
            👑 Admin View
          </button>
          <button onClick={() => setActiveTab('appointments')} style={{ padding: '15px 25px', background: 'none', border: 'none', borderBottom: activeTab === 'appointments' ? '3px solid #0B2E59' : 'none', color: activeTab === 'appointments' ? '#0B2E59' : '#666', cursor: 'pointer' }}>
            📅 Rendez-vous VIP
          </button>
        </div>
      </div>

      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '30px' }}>
        {activeTab === 'admin' && (
          <>
            {renderAdminView()}
            {renderAdminStats()}
          </>
        )}
        {activeTab === 'appointments' && renderAppointmentsView()}
      </div>
    </div>
  );
};

export default CounterAdminDashboard;