import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import './VIPAppointments.css';

const API_BASE = 'https://qonnexa-backend-807930488959.europe-west9.run.app';

const VIPAppointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [pendingAppointments, setPendingAppointments] = useState([]);
  const [confirmedAppointments, setConfirmedAppointments] = useState([]);
  const [cancelledAppointments, setCancelledAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('pending');
  const [advisors, setAdvisors] = useState([]);
  const [selectedAdvisor, setSelectedAdvisor] = useState({});
  const [socket, setSocket] = useState(null);

  // Initialize WebSocket for real-time updates
  useEffect(() => {
    const token = localStorage.getItem('token');
    const newSocket = io(API_BASE, {
      auth: { token }
    });
    
    newSocket.on('connect', () => {
      console.log('✅ Admin WebSocket connected');
    });
    
    newSocket.on('appointment_updated', () => {
      console.log('🔄 Appointment updated, refreshing...');
      fetchAllData();
    });
    
    setSocket(newSocket);
    
    return () => {
      if (newSocket) newSocket.close();
    };
  }, []);

  // Fetch all data
  const fetchAllData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      
      // Fetch all appointments
      const appointmentsRes = await fetch(`${API_BASE}/api/counter-admin/appointments`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const appointmentsData = await appointmentsRes.json();
      
      if (appointmentsData.success) {
        setAppointments(appointmentsData.appointments || []);
        
        const pending = (appointmentsData.appointments || []).filter(apt => apt.confirmation_status === 'pending');
        const confirmed = (appointmentsData.appointments || []).filter(apt => apt.confirmation_status === 'confirmed');
        const cancelled = (appointmentsData.appointments || []).filter(apt => apt.confirmation_status === 'cancelled');
        
        setPendingAppointments(pending);
        setConfirmedAppointments(confirmed);
        setCancelledAppointments(cancelled);
      }
      
      // Fetch advisors
      const advisorsRes = await fetch(`${API_BASE}/api/counter-admin/advisors`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const advisorsData = await advisorsRes.json();
      if (advisorsData.success) {
        setAdvisors(advisorsData.advisors || []);
      }
      
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Confirm appointment
  const confirmAppointment = async (appointmentId) => {
    const advisorId = selectedAdvisor[appointmentId];
    
    if (!advisorId) {
      alert('Please select an advisor first');
      return;
    }
    
    try {
      const token = localStorage.getItem('token');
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
        alert('✅ Appointment confirmed! Client has been notified.');
        fetchAllData();
      } else {
        alert('❌ Error: ' + data.error);
      }
    } catch (error) {
      console.error('Error confirming:', error);
      alert('Failed to confirm appointment');
    }
  };

  // Cancel appointment
  const cancelAppointment = async (appointmentId) => {
    const reason = prompt('Why are you cancelling this appointment?', 'Schedule conflict');
    if (!reason) return;
    
    try {
      const token = localStorage.getItem('token');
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
        alert('❌ Appointment cancelled! Client has been notified.');
        fetchAllData();
      } else {
        alert('❌ Error: ' + data.error);
      }
    } catch (error) {
      console.error('Error cancelling:', error);
      alert('Failed to cancel appointment');
    }
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '60px' }}>Loading VIP appointments...</div>;
  }

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
      <h1 style={{ color: '#0B2E59', marginBottom: '20px' }}>VIP Appointment Management</h1>
      
      {/* Tabs */}
      <div style={{ display: 'flex', gap: '10px', borderBottom: '2px solid #e0e0e0', marginBottom: '20px', paddingBottom: '10px' }}>
        <button 
          onClick={() => setActiveTab('pending')}
          style={{
            padding: '10px 20px',
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'pending' ? '3px solid #0B2E59' : 'none',
            color: activeTab === 'pending' ? '#0B2E59' : '#666',
            cursor: 'pointer',
            fontWeight: activeTab === 'pending' ? 'bold' : 'normal'
          }}
        >
          Waiting ({pendingAppointments.length})
        </button>
        <button 
          onClick={() => setActiveTab('confirmed')}
          style={{
            padding: '10px 20px',
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'confirmed' ? '3px solid #0B2E59' : 'none',
            color: activeTab === 'confirmed' ? '#0B2E59' : '#666',
            cursor: 'pointer',
            fontWeight: activeTab === 'confirmed' ? 'bold' : 'normal'
          }}
        >
          Accepted ({confirmedAppointments.length})
        </button>
        <button 
          onClick={() => setActiveTab('cancelled')}
          style={{
            padding: '10px 20px',
            background: 'none',
            border: 'none',
            borderBottom: activeTab === 'cancelled' ? '3px solid #0B2E59' : 'none',
            color: activeTab === 'cancelled' ? '#0B2E59' : '#666',
            cursor: 'pointer',
            fontWeight: activeTab === 'cancelled' ? 'bold' : 'normal'
          }}
        >
          Cancelled ({cancelledAppointments.length})
        </button>
      </div>
      
      {/* Pending Appointments */}
      {activeTab === 'pending' && (
        <>
          {pendingAppointments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px', color: '#999' }}>No waiting appointments</div>
          ) : (
            pendingAppointments.map(appointment => {
              const isPending = appointment.confirmation_status === 'pending';
              return (
                <div key={appointment.id} style={{ 
                  background: 'white', 
                  padding: '20px', 
                  borderRadius: '12px', 
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)', 
                  borderLeft: '4px solid #FFA500',
                  marginBottom: '15px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '15px' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '10px', flexWrap: 'wrap' }}>
                        <h3 style={{ fontSize: '18px', color: '#0B2E59', fontWeight: 'bold', margin: 0 }}>
                          {appointment.client?.first_name} {appointment.client?.last_name}
                        </h3>
                        <span style={{ background: '#D71920', color: 'white', padding: '3px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}>VIP</span>
                        <span style={{ background: '#FFA500', color: 'white', padding: '3px 10px', borderRadius: '12px', fontSize: '12px' }}>Pending</span>
                      </div>
                      <p style={{ color: '#666', marginBottom: '5px' }}><strong>Service:</strong> {appointment.service?.name || appointment.service_id}</p>
                      <p style={{ color: '#666', marginBottom: '5px' }}><strong>Date:</strong> {formatDate(appointment.scheduled_time)}</p>
                      {appointment.notes && <p style={{ color: '#666', fontSize: '14px', fontStyle: 'italic' }}><strong>Notes:</strong> {appointment.notes}</p>}
                    </div>
                    
                    {isPending && (
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <select 
                          value={selectedAdvisor[appointment.id] || ''}
                          onChange={(e) => setSelectedAdvisor(prev => ({ ...prev, [appointment.id]: e.target.value }))}
                          style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #0B2E59', background: 'white', cursor: 'pointer' }}
                        >
                          <option value="">Select advisor</option>
                          {advisors.map(adv => (
                            <option key={adv.id} value={adv.id}>
                              {adv.user?.first_name} {adv.user?.last_name}
                            </option>
                          ))}
                        </select>
                        <button 
                          onClick={() => confirmAppointment(appointment.id)}
                          disabled={!selectedAdvisor[appointment.id]}
                          style={{
                            background: selectedAdvisor[appointment.id] ? '#28a745' : '#ccc',
                            color: 'white',
                            padding: '8px 15px',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: selectedAdvisor[appointment.id] ? 'pointer' : 'not-allowed'
                          }}
                        >
                          Accept
                        </button>
                        <button 
                          onClick={() => cancelAppointment(appointment.id)}
                          style={{ background: '#dc3545', color: 'white', padding: '8px 15px', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </>
      )}
      
      {/* Confirmed Appointments */}
      {activeTab === 'confirmed' && (
        <>
          {confirmedAppointments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px', color: '#999' }}>No accepted appointments</div>
          ) : (
            confirmedAppointments.map(appointment => (
              <div key={appointment.id} style={{ 
                background: 'white', 
                padding: '20px', 
                borderRadius: '12px', 
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)', 
                borderLeft: '4px solid #28a745',
                marginBottom: '15px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '15px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '10px', flexWrap: 'wrap' }}>
                      <h3 style={{ fontSize: '18px', color: '#0B2E59', fontWeight: 'bold', margin: 0 }}>
                        {appointment.client?.first_name} {appointment.client?.last_name}
                      </h3>
                      <span style={{ background: '#D71920', color: 'white', padding: '3px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}>VIP</span>
                      <span style={{ background: '#28a745', color: 'white', padding: '3px 10px', borderRadius: '12px', fontSize: '12px' }}>Accepted</span>
                    </div>
                    <p style={{ color: '#666', marginBottom: '5px' }}><strong>Service:</strong> {appointment.service?.name || appointment.service_id}</p>
                    <p style={{ color: '#666', marginBottom: '5px' }}><strong>Date:</strong> {formatDate(appointment.scheduled_time)}</p>
                    {appointment.advisor?.user && (
                      <p style={{ color: '#0B2E59', marginBottom: '5px' }}><strong>Advisor:</strong> {appointment.advisor.user.first_name} {appointment.advisor.user.last_name}</p>
                    )}
                    {appointment.notes && <p style={{ color: '#666', fontSize: '14px', fontStyle: 'italic' }}><strong>Notes:</strong> {appointment.notes}</p>}
                  </div>
                </div>
              </div>
            ))
          )}
        </>
      )}
      
      {/* Cancelled Appointments */}
      {activeTab === 'cancelled' && (
        <>
          {cancelledAppointments.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px', color: '#999' }}>No cancelled appointments</div>
          ) : (
            cancelledAppointments.map(appointment => (
              <div key={appointment.id} style={{ 
                background: 'white', 
                padding: '20px', 
                borderRadius: '12px', 
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)', 
                borderLeft: '4px solid #dc3545',
                marginBottom: '15px',
                opacity: 0.8
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '15px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '10px', flexWrap: 'wrap' }}>
                      <h3 style={{ fontSize: '18px', color: '#0B2E59', fontWeight: 'bold', margin: 0 }}>
                        {appointment.client?.first_name} {appointment.client?.last_name}
                      </h3>
                      <span style={{ background: '#D71920', color: 'white', padding: '3px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}>VIP</span>
                      <span style={{ background: '#dc3545', color: 'white', padding: '3px 10px', borderRadius: '12px', fontSize: '12px' }}>Cancelled</span>
                    </div>
                    <p style={{ color: '#666', marginBottom: '5px' }}><strong>Service:</strong> {appointment.service?.name || appointment.service_id}</p>
                    <p style={{ color: '#666', marginBottom: '5px' }}><strong>Date:</strong> {formatDate(appointment.scheduled_time)}</p>
                    {appointment.cancellation_reason && (
                      <p style={{ color: '#dc3545', marginBottom: '5px' }}><strong>Cancellation reason:</strong> {appointment.cancellation_reason}</p>
                    )}
                    {appointment.notes && <p style={{ color: '#666', fontSize: '14px', fontStyle: 'italic' }}><strong>Notes:</strong> {appointment.notes}</p>}
                  </div>
                </div>
              </div>
            ))
          )}
        </>
      )}
    </div>
  );
};

export default VIPAppointments;
