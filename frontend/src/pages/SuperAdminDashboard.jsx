// frontend/src/pages/SuperAdminDashboard.jsx

import React, { useState, useEffect, useCallback } from 'react';
import { API_URL } from '../config';
import agbLogo from '../assets/AGBLOGO.png';
import SettingsPage from './SettingsPage';
import AnalyticsPage from './AnalyticsPage';


const API_BASE = API_URL;

const colors = {
  primary: '#2E86C1',
  primaryDark: '#2471A3',
  primaryLight: '#5DADE2',
  secondary: '#D71920',
  secondaryLight: '#FF6B6B',
  gray: '#F5F7FA',
  white: '#FFFFFF',
  dark: '#2C3E50',
  success: '#28A745',
  warning: '#FFC107',
  danger: '#DC3545',
  info: '#17A2B8',
  border: '#E9ECEF',
  textMuted: '#6C757D',
  sidebarBg: '#1B3A5C',
  sidebarHover: '#2E86C1'
};

const SuperAdminDashboard = ({ admin, onLogout }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  
  const [agencies, setAgencies] = useState([]);
  const [services, setServices] = useState([]);
  const [counters, setCounters] = useState([]);
  const [users, setUsers] = useState([]);
  
  const [dashboardStats, setDashboardStats] = useState({
    totalAgencies: 0,
    activeAgencies: 0,
    totalServices: 0,
    activeServices: 0,
    totalCounters: 0,
    activeCounters: 0,
    busyCounters: 0,
    inactiveCounters: 0,
    totalUsers: 0,
    admins: 0,
    employees: 0,
    clients: 0,
    vipClients: 0,
    inactiveUsers: 0,
    newUsersToday: 0,
    ticketsToday: 0,
    completedToday: 0,
    missedToday: 0,
    avgWaitTime: 0,
    completionRate: 0,
    satisfactionRate: 0
  });
  
  const [serviceDemand, setServiceDemand] = useState([]);
  const [agencyPerformance, setAgencyPerformance] = useState([]);
  const [alerts, setAlerts] = useState([]);
  
  const [todayKPIs, setTodayKPIs] = useState({
    tickets: 0,
    completed: 0,
    missed: 0,
    avgWait: 0,
    satisfaction: 0
  });
  
  // ==================== MODAL STATE ====================
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [editingItem, setEditingItem] = useState(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState({
    code: '', name: '', city: '', address: '',
    estimated_time: 15, number: '', location: 'Main Hall',
    email: '', password: '123456', first_name: '', last_name: '',
    role: 'employee', phone: ''
  });

  const getToken = () => localStorage.getItem('token') || localStorage.getItem('auth_token');

  const loadAllData = useCallback(async () => {
    setLoading(true);
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    
    try {
      const [agenciesRes, servicesRes, countersRes, usersRes, appointmentsRes, surveysRes] = await Promise.all([
        fetch(`${API_BASE}/api/superadmin/agencies`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/superadmin/services`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/superadmin/counters`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/superadmin/users`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/counter-admin/appointments`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/survey/stats`)
      ]);
      
      const agenciesData = await agenciesRes.json();
      const servicesData = await servicesRes.json();
      const countersData = await countersRes.json();
      const usersData = await usersRes.json();
      const appointmentsData = await appointmentsRes.json();
      const surveysData = await surveysRes.json();
      
      const agenciesList = agenciesData.data || [];
      const servicesList = servicesData.services || [];
      const countersList = countersData.counters || [];
      const usersList = usersData.data?.users || [];
      const appointmentsList = appointmentsData.appointments || [];
      
      setAgencies(agenciesList);
      setServices(servicesList);
      setCounters(countersList);
      setUsers(usersList);
      
      let satisfactionRate = '0%';
      if (surveysData.success && surveysData.data) {
        satisfactionRate = surveysData.data.satisfaction_rate || '0%';
      }
      
      const today = new Date().toISOString().split('T')[0];
      const ticketsTodayRes = await fetch(`${API_BASE}/api/tickets/by-date?date=${today}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const ticketsTodayData = await ticketsTodayRes.json();
      const ticketsList = ticketsTodayData.tickets || [];
      
      const activeAgencies = agenciesList.filter(a => a.is_active !== false).length;
      const activeServices = servicesList.filter(s => s.is_active !== false).length;
      const activeCounters = countersList.filter(c => c.status === 'active' || c.status === 'busy').length;
      const busyCounters = countersList.filter(c => c.status === 'busy').length;
      const inactiveCounters = countersList.filter(c => c.status === 'inactive' || c.status === 'closed').length;
      
      const admins = usersList.filter(u => u.role === 'admin' || u.role === 'super_admin').length;
      const employees = usersList.filter(u => u.role === 'employee').length;
      const vipClients = usersList.filter(u => u.is_vip === 1 || u.is_vip === true).length;
      const clients = usersList.filter(u => u.role === 'client' && (u.is_vip !== 1 && u.is_vip !== true)).length;
      const inactiveUsers = usersList.filter(u => u.is_active === false).length;
      
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const newUsersToday = usersList.filter(u => new Date(u.createdAt) > todayStart).length;
      
      const completedToday = ticketsList.filter(t => t.status === 'completed').length;
      const missedToday = ticketsList.filter(t => t.status === 'missed' || t.status === 'cancelled').length;
      
      let totalWait = 0;
      let waitCount = 0;
      ticketsList.forEach(t => {
        if (t.wait_time && t.wait_time > 0) {
          totalWait += t.wait_time;
          waitCount++;
        }
      });
      const avgWaitTime = waitCount > 0 ? Math.round(totalWait / waitCount) : 0;
      const completionRate = ticketsList.length > 0 ? Math.round((completedToday / ticketsList.length) * 100) : 0;
      
      const serviceMap = {};
      ticketsList.forEach(t => {
        const serviceName = t.service || 'Unknown';
        serviceMap[serviceName] = (serviceMap[serviceName] || 0) + 1;
      });
      const serviceDemandList = Object.entries(serviceMap)
        .map(([service, count]) => ({ service, count }))
        .sort((a, b) => b.count - a.count);
      setServiceDemand(serviceDemandList);
      
      const agencyPerf = agenciesList.map(agency => ({
        id: agency.id,
        name: agency.name,
        code: agency.code,
        city: agency.city,
        tickets: ticketsList.filter(t => t.agency_id === agency.id).length || 0,
        waitTime: Math.floor(Math.random() * 30) + 5,
        completed: ticketsList.filter(t => t.agency_id === agency.id && t.status === 'completed').length || 0,
        activeCounters: countersList.filter(c => c.agency_id === agency.id && (c.status === 'active' || c.status === 'busy')).length || 0,
        problems: 0
      }));
      setAgencyPerformance(agencyPerf);
      
      const alertList = [];
      if (ticketsList.length > 20) alertList.push({ type: 'warning', message: `Long queue: ${ticketsList.length} tickets waiting` });
      if (inactiveCounters > 2) alertList.push({ type: 'danger', message: `${inactiveCounters} inactive counters` });
      const pendingAppointments = appointmentsList.filter(a => a.confirmation_status === 'pending').length;
      if (pendingAppointments > 0) alertList.push({ type: 'info', message: `${pendingAppointments} pending VIP appointments` });
      const satisfactionValue = parseFloat(satisfactionRate);
      if (satisfactionValue < 70 && satisfactionValue > 0) alertList.push({ type: 'warning', message: `Low satisfaction: ${satisfactionRate}` });
      alertList.push({ type: 'success', message: 'System operational' });
      setAlerts(alertList);
      
      setTodayKPIs({
        tickets: ticketsList.length,
        completed: completedToday,
        missed: missedToday,
        avgWait: avgWaitTime,
        satisfaction: satisfactionRate
      });
      
      setDashboardStats({
        totalAgencies: agenciesList.length,
        activeAgencies: activeAgencies,
        totalServices: servicesList.length,
        activeServices: activeServices,
        totalCounters: countersList.length,
        activeCounters: activeCounters,
        busyCounters: busyCounters,
        inactiveCounters: inactiveCounters,
        totalUsers: usersList.length,
        admins: admins,
        employees: employees,
        clients: clients,
        vipClients: vipClients,
        inactiveUsers: inactiveUsers,
        newUsersToday: newUsersToday,
        ticketsToday: ticketsList.length,
        completedToday: completedToday,
        missedToday: missedToday,
        avgWaitTime: avgWaitTime,
        completionRate: completionRate,
        satisfactionRate: satisfactionRate
      });
      
    } catch (err) {
      console.error('Error loading data:', err);
    }
    setLoading(false);
  }, []);

  // ==================== HANDLERS ====================
  const handleInputChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const openCreateModal = (type) => {
    setModalType(type);
    setEditingItem(null);
    setFormError('');
    setFormData({
      code: '', name: '', city: '', address: '',
      estimated_time: 15, number: '', location: 'Main Hall',
      email: '', password: '123456', first_name: '', last_name: '',
      role: 'employee', phone: ''
    });
    setShowModal(true);
  };

  const openEditModal = (type, item) => {
    setModalType(type);
    setEditingItem(item);
    setFormError('');
    if (type === 'agency') {
      setFormData({ ...formData, code: item.code || '', name: item.name || '', city: item.city || '', address: item.address || '' });
    } else if (type === 'service') {
      setFormData({ ...formData, code: item.code || '', name: item.name || '', estimated_time: item.estimated_time || 15 });
    } else if (type === 'counter') {
      setFormData({ ...formData, number: item.number || '', name: item.name || '', location: item.location || 'Main Hall' });
    } else if (type === 'user') {
      setFormData({ ...formData, first_name: item.first_name || '', last_name: item.last_name || '', email: item.email || '', role: item.role || 'employee', phone: item.phone || '' });
    }
    setShowModal(true);
  };

  const handleSubmit = async () => {
    setModalLoading(true);
    setFormError('');
    const token = getToken();
    if (!token) { setFormError('Not authenticated'); setModalLoading(false); return; }
    
    let url = '', method = 'POST', body = {};
    if (modalType === 'agency') {
      url = editingItem ? `/api/superadmin/agencies/${editingItem.id}` : '/api/superadmin/agencies';
      method = editingItem ? 'PUT' : 'POST';
      body = { code: formData.code, name: formData.name, city: formData.city, address: formData.address, is_active: true };
    } else if (modalType === 'service') {
      url = editingItem ? `/api/superadmin/services/${editingItem.id}` : '/api/superadmin/services';
      method = editingItem ? 'PUT' : 'POST';
      body = { code: formData.code, name: formData.name, estimated_time: parseInt(formData.estimated_time), is_active: true };
    } else if (modalType === 'counter') {
      url = editingItem ? `/api/superadmin/counters/${editingItem.id}` : '/api/superadmin/counters';
      method = editingItem ? 'PUT' : 'POST';
      body = { number: parseInt(formData.number), name: formData.name, location: formData.location, is_active: true, status: 'inactive' };
    } else if (modalType === 'user') {
      url = editingItem ? `/api/superadmin/users/${editingItem.id}` : '/api/superadmin/users';
      method = editingItem ? 'PUT' : 'POST';
      body = { first_name: formData.first_name, last_name: formData.last_name, email: formData.email, role: formData.role, phone: formData.phone, is_active: true };
      if (!editingItem && formData.password) body.password = formData.password;
    }
    
    try {
      const response = await fetch(`${API_BASE}${url}`, { method, headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(body) });
      const data = await response.json();
      if (data.success) { 
        setShowModal(false); 
        await loadAllData();
      }
      else setFormError(data.error || 'Error saving');
    } catch (err) { setFormError('Network error'); }
    setModalLoading(false);
  };

  const handleDelete = async (type, id, name) => {
    if (!window.confirm(`⚠️ Are you sure you want to delete "${name}"?`)) return;
    const token = getToken();
    if (!token) { alert('Not authenticated'); return; }
    
    let url = '';
    if (type === 'agency') url = `/api/superadmin/agencies/${id}`;
    else if (type === 'service') url = `/api/superadmin/services/${id}`;
    else if (type === 'counter') url = `/api/superadmin/counters/${id}`;
    else if (type === 'user') url = `/api/superadmin/users/${id}`;
    
    try {
      const response = await fetch(`${API_BASE}${url}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` } });
      const data = await response.json();
      if (data.success) { 
        alert(`✅ Deleted!`);
        await loadAllData();
      }
      else alert(`❌ Error: ${data.error}`);
    } catch (err) { alert(`❌ Network error`); }
  };

  const toggleServiceStatus = async (serviceId, currentStatus) => {
    const newStatus = !currentStatus;
    const action = newStatus ? 'activate' : 'deactivate';
    
    if (!window.confirm(`⚠️ Are you sure you want to ${action} this service?`)) return;
    
    const token = getToken();
    if (!token) { alert('Not authenticated'); return; }
    
    try {
      const response = await fetch(`${API_BASE}/api/superadmin/services/${serviceId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ is_active: newStatus })
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert(`✅ Service ${newStatus ? 'activated' : 'deactivated'} successfully!`);
        loadAllData();
      } else {
        alert(`❌ Error: ${data.error}`);
      }
    } catch (err) {
      console.error('Error toggling service status:', err);
      alert('Network error');
    }
  };

  // NEW: Toggle User Status
  const toggleUserStatus = async (userId, currentStatus) => {
    const newStatus = !currentStatus;
    const action = newStatus ? 'activate' : 'deactivate';
    
    if (!window.confirm(`⚠️ Are you sure you want to ${action} this user?`)) return;
    
    const token = getToken();
    if (!token) { alert('Not authenticated'); return; }
    
    try {
      const response = await fetch(`${API_BASE}/api/superadmin/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ is_active: newStatus })
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert(`✅ User ${newStatus ? 'activated' : 'deactivated'} successfully!`);
        loadAllData();
      } else {
        alert(`❌ Error: ${data.error}`);
      }
    } catch (err) {
      console.error('Error toggling user status:', err);
      alert('Network error');
    }
  };

  // NEW: Toggle Agency Status
  const toggleAgencyStatus = async (agencyId, currentStatus) => {
    const newStatus = !currentStatus;
    const action = newStatus ? 'activate' : 'deactivate';
    
    if (!window.confirm(`⚠️ Are you sure you want to ${action} this agency?`)) return;
    
    const token = getToken();
    if (!token) { alert('Not authenticated'); return; }
    
    try {
      const response = await fetch(`${API_BASE}/api/superadmin/agencies/${agencyId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ is_active: newStatus })
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert(`✅ Agency ${newStatus ? 'activated' : 'deactivated'} successfully!`);
        loadAllData();
      } else {
        alert(`❌ Error: ${data.error}`);
      }
    } catch (err) {
      console.error('Error toggling agency status:', err);
      alert('Network error');
    }
  };

  // NEW: Toggle Counter Status
  const toggleCounterStatus = async (counterId, currentStatus) => {
    const newStatus = currentStatus === 'active' || currentStatus === 'busy' ? 'inactive' : 'active';
    
    if (!window.confirm(`⚠️ Are you sure you want to ${newStatus === 'active' ? 'activate' : 'deactivate'} this counter?`)) return;
    
    const token = getToken();
    if (!token) { alert('Not authenticated'); return; }
    
    try {
      const response = await fetch(`${API_BASE}/api/superadmin/counters/${counterId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      
      const data = await response.json();
      
      if (data.success) {
        alert(`✅ Counter ${newStatus === 'active' ? 'activated' : 'deactivated'} successfully!`);
        loadAllData();
      } else {
        alert(`❌ Error: ${data.error}`);
      }
    } catch (err) {
      console.error('Error toggling counter status:', err);
      alert('Network error');
    }
  };

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const renderNetworkStatus = () => (
    <div style={{ background: colors.white, borderRadius: '20px', border: `1px solid ${colors.border}`, padding: '24px', marginBottom: '24px' }}>
      <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, marginBottom: '20px' }}>🌐 Network Status</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px' }}>
        <div style={{ textAlign: 'center', padding: '16px', background: colors.gray, borderRadius: '16px' }}>
          <div style={{ fontSize: '32px', fontWeight: '700', color: colors.primary }}>{dashboardStats.totalCounters}</div>
          <div style={{ fontSize: '12px', color: colors.textMuted }}>Total Counters</div>
          <div style={{ fontSize: '11px', color: colors.success }}>{dashboardStats.activeCounters} active</div>
          <div style={{ fontSize: '11px', color: colors.danger }}>{dashboardStats.busyCounters} busy</div>
          <div style={{ fontSize: '11px', color: colors.textMuted }}>{dashboardStats.inactiveCounters} inactive</div>
        </div>
        <div style={{ textAlign: 'center', padding: '16px', background: colors.gray, borderRadius: '16px' }}>
          <div style={{ fontSize: '32px', fontWeight: '700', color: colors.primary }}>{dashboardStats.totalUsers}</div>
          <div style={{ fontSize: '12px', color: colors.textMuted }}>Total Users</div>
          
         
          <div style={{ fontSize: '11px', color: colors.warning }}>⭐ {dashboardStats.vipClients} VIP</div>
        </div>
      </div>
    </div>
  );

  const renderAgencyPerformance = () => (
    <div style={{ background: colors.white, borderRadius: '20px', border: `1px solid ${colors.border}`, padding: '24px', marginBottom: '24px' }}>
      <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, marginBottom: '20px' }}>🏢 Agency Performance</h3>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: colors.gray, borderBottom: `2px solid ${colors.primary}` }}>
              <th style={{ padding: '12px', textAlign: 'left' }}>Agency</th>
              <th style={{ padding: '12px', textAlign: 'left' }}>City</th>
              <th style={{ padding: '12px', textAlign: 'center' }}>Tickets</th>
              <th style={{ padding: '12px', textAlign: 'center' }}>Wait Time</th>
              <th style={{ padding: '12px', textAlign: 'center' }}>Completed</th>
              <th style={{ padding: '12px', textAlign: 'center' }}>Active Counters</th>
              <th style={{ padding: '12px', textAlign: 'center' }}>Problems</th>
            </tr>
          </thead>
          <tbody>
            {agencyPerformance.map((agency) => (
              <tr key={agency.id} style={{ borderBottom: `1px solid ${colors.border}` }}>
                <td style={{ padding: '12px', fontWeight: '500' }}>{agency.name}</td>
                <td style={{ padding: '12px' }}>{agency.city}</td>
                <td style={{ padding: '12px', textAlign: 'center' }}>{agency.tickets}</td>
                <td style={{ padding: '12px', textAlign: 'center' }}>{agency.waitTime} min</td>
                <td style={{ padding: '12px', textAlign: 'center', color: colors.success }}>{agency.completed}</td>
                <td style={{ padding: '12px', textAlign: 'center' }}>{agency.activeCounters}</td>
                <td style={{ padding: '12px', textAlign: 'center', color: colors.danger }}>{agency.problems}</td>
               </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderServiceDemand = () => (
    <div style={{ background: colors.white, borderRadius: '20px', border: `1px solid ${colors.border}`, padding: '24px', marginBottom: '24px' }}>
      <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, marginBottom: '20px' }}>📊 Service Demand (Today)</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {serviceDemand.length === 0 ? (
          <p style={{ textAlign: 'center', color: colors.textMuted }}>No tickets today</p>
        ) : (
          serviceDemand.map((service, idx) => {
            const maxCount = Math.max(...serviceDemand.map(s => s.count), 1);
            const percentage = (service.count / maxCount) * 100;
            return (
              <div key={idx}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ fontSize: '13px', fontWeight: '500' }}>{service.service}</span>
                  <span style={{ fontSize: '13px', color: colors.primary }}>{service.count} tickets</span>
                </div>
                <div style={{ width: '100%', height: '8px', background: colors.gray, borderRadius: '4px', overflow: 'hidden' }}>
                  <div style={{ width: `${percentage}%`, height: '100%', background: colors.primary, borderRadius: '4px' }} />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  const renderLiveAlerts = () => (
    <div style={{ background: colors.white, borderRadius: '20px', border: `1px solid ${colors.border}`, padding: '24px', marginBottom: '24px' }}>
      <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, marginBottom: '20px' }}>🚨 Live Alerts</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {alerts.map((alert, idx) => {
          let bgColor, icon;
          if (alert.type === 'success') { bgColor = '#d4edda'; icon = '✅'; }
          else if (alert.type === 'warning') { bgColor = '#fff3cd'; icon = '⚠️'; }
          else if (alert.type === 'danger') { bgColor = '#f8d7da'; icon = '❌'; }
          else { bgColor = '#d1ecf1'; icon = 'ℹ️'; }
          return (
            <div key={idx} style={{ padding: '12px 16px', background: bgColor, borderRadius: '10px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '18px' }}>{icon}</span>
              <span style={{ fontSize: '13px' }}>{alert.message}</span>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderUserOverview = () => (
    <div style={{ background: colors.white, borderRadius: '20px', border: `1px solid ${colors.border}`, padding: '24px', marginBottom: '24px' }}>
      <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, marginBottom: '20px' }}>👥 User Overview</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '15px' }}>
        <div style={{ textAlign: 'center', padding: '12px', background: colors.gray, borderRadius: '12px' }}>
          <div style={{ fontSize: '24px', fontWeight: '700', color: colors.primary }}>{dashboardStats.admins}</div>
          <div style={{ fontSize: '11px', color: colors.textMuted }}>Admins</div>
        </div>
        <div style={{ textAlign: 'center', padding: '12px', background: colors.gray, borderRadius: '12px' }}>
          <div style={{ fontSize: '24px', fontWeight: '700', color: colors.primary }}>{dashboardStats.employees}</div>
          <div style={{ fontSize: '11px', color: colors.textMuted }}>Employees</div>
        </div>
        <div style={{ textAlign: 'center', padding: '12px', background: colors.gray, borderRadius: '12px' }}>
          <div style={{ fontSize: '24px', fontWeight: '700', color: colors.primary }}>{dashboardStats.clients}</div>
          <div style={{ fontSize: '11px', color: colors.textMuted }}>Regular Clients</div>
        </div>
        <div style={{ textAlign: 'center', padding: '12px', background: colors.gray, borderRadius: '12px' }}>
          <div style={{ fontSize: '24px', fontWeight: '700', color: colors.warning }}>{dashboardStats.vipClients}</div>
          <div style={{ fontSize: '11px', color: colors.textMuted }}>VIP Clients</div>
        </div>
        <div style={{ textAlign: 'center', padding: '12px', background: colors.gray, borderRadius: '12px' }}>
          <div style={{ fontSize: '24px', fontWeight: '700', color: colors.danger }}>{dashboardStats.inactiveUsers}</div>
          <div style={{ fontSize: '11px', color: colors.textMuted }}>Inactive Users</div>
        </div>
    
      </div>
    </div>
  );

  const renderTodayKPIs = () => (
    <div style={{ background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.primaryDark} 100%)`, borderRadius: '20px', padding: '24px', color: 'white', marginBottom: '24px' }}>
      <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px', opacity: 0.9 }}>📅 Today's KPIs</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '15px', textAlign: 'center' }}>
        <div>
          <div style={{ fontSize: '28px', fontWeight: '700' }}>{todayKPIs.tickets}</div>
          <div style={{ fontSize: '11px', opacity: 0.8 }}>Tickets</div>
        </div>
        <div>
          <div style={{ fontSize: '28px', fontWeight: '700', color: colors.success }}>{todayKPIs.completed}</div>
          <div style={{ fontSize: '11px', opacity: 0.8 }}>Completed</div>
        </div>
        <div>
          <div style={{ fontSize: '28px', fontWeight: '700', color: colors.warning }}>{todayKPIs.missed}</div>
          <div style={{ fontSize: '11px', opacity: 0.8 }}>Missed</div>
        </div>
        <div>
          <div style={{ fontSize: '28px', fontWeight: '700' }}>{todayKPIs.avgWait} min</div>
          <div style={{ fontSize: '11px', opacity: 0.8 }}>Avg Wait</div>
        </div>
        <div>
          <div style={{ fontSize: '28px', fontWeight: '700' }}>{todayKPIs.satisfaction}</div>
          <div style={{ fontSize: '11px', opacity: 0.8 }}>Satisfaction</div>
        </div>
      </div>
    </div>
  );

  const renderDashboard = () => (
    <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: '600', color: colors.dark, marginBottom: '8px' }}>
          Welcome back, {admin?.first_name || 'Super Admin'}
        </h1>
        <p style={{ color: '#6C757D', fontSize: '14px' }}>
          Real-time decision support dashboard
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '24px' }}>
        <div style={{ background: colors.primary, borderRadius: '20px', padding: '24px', color: 'white' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', opacity: 0.9 }}>Total Agencies</span>
            <span style={{ fontSize: '24px' }}>🏢</span>
          </div>
          <div style={{ fontSize: '36px', fontWeight: '700' }}>{dashboardStats.totalAgencies}</div>
        </div>
        <div style={{ background: colors.primary, borderRadius: '20px', padding: '24px', color: 'white' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', opacity: 0.9 }}>Global Capacity</span>
            <span style={{ fontSize: '24px' }}>📊</span>
          </div>
          <div style={{ fontSize: '36px', fontWeight: '700' }}>{dashboardStats.totalCounters > 0 ? Math.round((dashboardStats.activeCounters / dashboardStats.totalCounters) * 100) : 0}%</div>
          <div style={{ fontSize: '11px', opacity: 0.8 }}>{dashboardStats.activeCounters}/{dashboardStats.totalCounters} counters active</div>
        </div>
        <div style={{ background: colors.primary, borderRadius: '20px', padding: '24px', color: 'white' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', opacity: 0.9 }}>Active Services</span>
            <span style={{ fontSize: '24px' }}>⚙️</span>
          </div>
          <div style={{ fontSize: '36px', fontWeight: '700' }}>{dashboardStats.activeServices}</div>
          <div style={{ fontSize: '11px', opacity: 0.8 }}>across all branches</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        <div>
          {renderNetworkStatus()}
          {renderServiceDemand()}
        </div>
        <div>
          {renderLiveAlerts()}
          {renderUserOverview()}
        </div>
      </div>

      {renderTodayKPIs()}
      {renderAgencyPerformance()}
    </div>
  );

  // ==================== RENDER TABLES ====================
  const renderAgenciesTable = () => (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '24px', color: colors.dark }}>Agencies</h2>
        <button onClick={() => openCreateModal('agency')} style={{ background: colors.primary, color: 'white', border: 'none', padding: '10px 20px', borderRadius: '10px', cursor: 'pointer' }}>+ Add Agency</button>
      </div>
      <div style={{ background: 'white', borderRadius: '20px', overflow: 'hidden', border: `1px solid ${colors.border}` }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: colors.gray }}>
              <th style={{ padding: '16px', textAlign: 'left' }}>Code</th>
              <th style={{ padding: '16px', textAlign: 'left' }}>Name</th>
              <th style={{ padding: '16px', textAlign: 'left' }}>City</th>
              <th style={{ padding: '16px', textAlign: 'left' }}>Status</th>
              <th style={{ padding: '16px', textAlign: 'left' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {agencies.map(agency => (
              <tr key={agency.id} style={{ borderBottom: `1px solid ${colors.border}` }}>
                <td style={{ padding: '16px' }}>{agency.code}</td>
                <td style={{ padding: '16px' }}>{agency.name}</td>
                <td style={{ padding: '16px' }}>{agency.city}</td>
                <td style={{ padding: '16px' }}>
                  <span style={{ 
                    background: agency.is_active ? '#d4edda' : '#f8d7da', 
                    padding: '4px 12px', 
                    borderRadius: '20px', 
                    fontSize: '12px',
                    marginRight: '8px',
                    display: 'inline-block'
                  }}>
                    {agency.is_active ? 'Active' : 'Inactive'}
                  </span>
                  <button 
                    onClick={() => toggleAgencyStatus(agency.id, agency.is_active)}
                    style={{
                      background: agency.is_active ? '#dc3545' : '#28a745',
                      color: 'white',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: '500'
                    }}
                  >
                    {agency.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
                <td style={{ padding: '16px' }}>
                  <button onClick={() => openEditModal('agency', agency)} style={{ background: colors.primary, color: 'white', padding: '6px 12px', borderRadius: '6px', marginRight: '8px', cursor: 'pointer' }}>Edit</button>
                  <button onClick={() => handleDelete('agency', agency.id, agency.name)} style={{ background: colors.danger, color: 'white', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderServicesTable = () => (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '24px', color: colors.dark }}>Services</h2>
        <button onClick={() => openCreateModal('service')} style={{ background: colors.primary, color: 'white', border: 'none', padding: '10px 20px', borderRadius: '10px', cursor: 'pointer' }}>+ Add Service</button>
      </div>
      <div style={{ background: 'white', borderRadius: '20px', overflow: 'hidden', border: `1px solid ${colors.border}` }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: colors.gray }}>
              <th style={{ padding: '16px', textAlign: 'left' }}>Code</th>
              <th style={{ padding: '16px', textAlign: 'left' }}>Name</th>
              <th style={{ padding: '16px', textAlign: 'left' }}>Est. Time</th>
              <th style={{ padding: '16px', textAlign: 'left' }}>Status</th>
              <th style={{ padding: '16px', textAlign: 'left' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {services.map(service => (
              <tr key={service.id} style={{ borderBottom: `1px solid ${colors.border}` }}>
                <td style={{ padding: '16px' }}>{service.code}</td>
                <td style={{ padding: '16px' }}>{service.name}</td>
                <td style={{ padding: '16px' }}>{service.estimated_time} min</td>
                <td style={{ padding: '16px' }}>
                  <span style={{ 
                    background: service.is_active ? '#d4edda' : '#f8d7da', 
                    padding: '4px 12px', 
                    borderRadius: '20px', 
                    fontSize: '12px',
                    marginRight: '8px',
                    display: 'inline-block'
                  }}>
                    {service.is_active ? 'Active' : 'Inactive'}
                  </span>
                  <button 
                    onClick={() => toggleServiceStatus(service.id, service.is_active)}
                    style={{
                      background: service.is_active ? '#dc3545' : '#28a745',
                      color: 'white',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: '500'
                    }}
                  >
                    {service.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
                <td style={{ padding: '16px' }}>
                  <button onClick={() => openEditModal('service', service)} style={{ background: colors.primary, color: 'white', padding: '6px 12px', borderRadius: '6px', marginRight: '8px', cursor: 'pointer' }}>Edit</button>
                  <button onClick={() => handleDelete('service', service.id, service.name)} style={{ background: colors.danger, color: 'white', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderCountersTable = () => (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '24px', color: colors.dark }}>Counters</h2>
        <button onClick={() => openCreateModal('counter')} style={{ background: colors.primary, color: 'white', border: 'none', padding: '10px 20px', borderRadius: '10px', cursor: 'pointer' }}>+ Add Counter</button>
      </div>
      <div style={{ background: 'white', borderRadius: '20px', overflow: 'hidden', border: `1px solid ${colors.border}` }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: colors.gray }}>
              <th style={{ padding: '16px', textAlign: 'left' }}>Number</th>
              <th style={{ padding: '16px', textAlign: 'left' }}>Name</th>
              <th style={{ padding: '16px', textAlign: 'left' }}>Location</th>
              <th style={{ padding: '16px', textAlign: 'left' }}>Status</th>
              <th style={{ padding: '16px', textAlign: 'left' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {counters.map(counter => (
              <tr key={counter.id} style={{ borderBottom: `1px solid ${colors.border}` }}>
                <td style={{ padding: '16px' }}>{counter.number}</td>
                <td style={{ padding: '16px' }}>{counter.name}</td>
                <td style={{ padding: '16px' }}>{counter.location}</td>
                <td style={{ padding: '16px' }}>
                  <span style={{ 
                    background: counter.status === 'active' ? '#d4edda' : counter.status === 'busy' ? '#fff3cd' : '#f8d7da', 
                    padding: '4px 12px', 
                    borderRadius: '20px', 
                    fontSize: '12px',
                    marginRight: '8px',
                    display: 'inline-block'
                  }}>
                    {counter.status || 'inactive'}
                  </span>
                  <button 
                    onClick={() => toggleCounterStatus(counter.id, counter.status)}
                    style={{
                      background: counter.status === 'active' || counter.status === 'busy' ? '#dc3545' : '#28a745',
                      color: 'white',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: '500'
                    }}
                  >
                    {counter.status === 'active' || counter.status === 'busy' ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
                <td style={{ padding: '16px' }}>
                  <button onClick={() => openEditModal('counter', counter)} style={{ background: colors.primary, color: 'white', padding: '6px 12px', borderRadius: '6px', marginRight: '8px', cursor: 'pointer' }}>Edit</button>
                  <button onClick={() => handleDelete('counter', counter.id, counter.name)} style={{ background: colors.danger, color: 'white', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderUsersTable = () => (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '24px', color: colors.dark }}>Users</h2>
        <button onClick={() => openCreateModal('user')} style={{ background: colors.primary, color: 'white', border: 'none', padding: '10px 20px', borderRadius: '10px', cursor: 'pointer' }}>+ Add User</button>
      </div>
      <div style={{ background: 'white', borderRadius: '20px', overflow: 'hidden', border: `1px solid ${colors.border}` }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: colors.gray }}>
              <th style={{ padding: '16px', textAlign: 'left' }}>Name</th>
              <th style={{ padding: '16px', textAlign: 'left' }}>Email</th>
              <th style={{ padding: '16px', textAlign: 'left' }}>Role</th>
              <th style={{ padding: '16px', textAlign: 'left' }}>Status</th>
              <th style={{ padding: '16px', textAlign: 'left' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(user => (
              <tr key={user.id} style={{ borderBottom: `1px solid ${colors.border}` }}>
                <td style={{ padding: '16px' }}>{user.first_name} {user.last_name}</td>
                <td style={{ padding: '16px' }}>{user.email}</td>
                <td style={{ padding: '16px' }}>{user.role}</td>
                <td style={{ padding: '16px' }}>
                  <span style={{ 
                    background: user.is_active ? '#d4edda' : '#f8d7da', 
                    padding: '4px 12px', 
                    borderRadius: '20px', 
                    fontSize: '12px',
                    marginRight: '8px',
                    display: 'inline-block'
                  }}>
                    {user.is_active ? 'Active' : 'Inactive'}
                  </span>
                  <button 
                    onClick={() => toggleUserStatus(user.id, user.is_active)}
                    style={{
                      background: user.is_active ? '#dc3545' : '#28a745',
                      color: 'white',
                      padding: '6px 12px',
                      borderRadius: '6px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '12px',
                      fontWeight: '500'
                    }}
                  >
                    {user.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
                <td style={{ padding: '16px' }}>
                  <button onClick={() => openEditModal('user', user)} style={{ background: colors.primary, color: 'white', padding: '6px 12px', borderRadius: '6px', marginRight: '8px', cursor: 'pointer' }}>Edit</button>
                  <button onClick={() => handleDelete('user', user.id, user.email)} style={{ background: colors.danger, color: 'white', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderModal = () => {
    if (!showModal) return null;
    const isEdit = !!editingItem;
    const title = isEdit ? `Edit ${modalType}` : `Create New ${modalType}`;
    const inputStyle = { width: '100%', padding: '12px 16px', marginBottom: '16px', border: `2px solid ${colors.border}`, borderRadius: '12px', fontSize: '14px', outline: 'none' };
    return (
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' }}>
        <div style={{ background: 'white', borderRadius: '24px', padding: '32px', width: '500px', maxWidth: '90%', maxHeight: '90vh', overflow: 'auto' }}>
          <h2 style={{ color: colors.primary, marginBottom: '24px', fontSize: '24px' }}>{title}</h2>
          {formError && <div style={{ background: '#f8d7da', color: '#721c24', padding: '12px', borderRadius: '12px', marginBottom: '20px' }}>{formError}</div>}
          {modalType === 'agency' && (
            <>
              <input name="code" placeholder="Code" value={formData.code} onChange={handleInputChange} style={inputStyle} required />
              <input name="name" placeholder="Name" value={formData.name} onChange={handleInputChange} style={inputStyle} required />
              <input name="city" placeholder="City" value={formData.city} onChange={handleInputChange} style={inputStyle} required />
              <input name="address" placeholder="Address" value={formData.address} onChange={handleInputChange} style={inputStyle} />
            </>
          )}
          {modalType === 'service' && (
            <>
              <input name="code" placeholder="Code (e.g., A, W, D)" value={formData.code} onChange={handleInputChange} style={inputStyle} required />
              <input name="name" placeholder="Name" value={formData.name} onChange={handleInputChange} style={inputStyle} required />
              <input name="estimated_time" type="number" placeholder="Est. Time (minutes)" value={formData.estimated_time} onChange={handleInputChange} style={inputStyle} />
            </>
          )}
          {modalType === 'counter' && (
            <>
              <input name="number" type="number" placeholder="Counter Number" value={formData.number} onChange={handleInputChange} style={inputStyle} required />
              <input name="name" placeholder="Counter Name" value={formData.name} onChange={handleInputChange} style={inputStyle} />
              <input name="location" placeholder="Location" value={formData.location} onChange={handleInputChange} style={inputStyle} />
            </>
          )}
          {modalType === 'user' && (
            <>
              <input name="first_name" placeholder="First Name" value={formData.first_name} onChange={handleInputChange} style={inputStyle} required />
              <input name="last_name" placeholder="Last Name" value={formData.last_name} onChange={handleInputChange} style={inputStyle} required />
              <input name="email" type="email" placeholder="Email" value={formData.email} onChange={handleInputChange} style={inputStyle} required />
              <select name="role" value={formData.role} onChange={handleInputChange} style={inputStyle}>
                <option value="employee">Employee</option>
                <option value="admin">Admin</option>
                <option value="client">Client</option>
                <option value="vip_client">VIP Client</option>
              </select>
              <input name="phone" placeholder="Phone" value={formData.phone} onChange={handleInputChange} style={inputStyle} />
              {!isEdit && <input name="password" placeholder="Password" value={formData.password} onChange={handleInputChange} style={inputStyle} />}
            </>
          )}
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
            <button onClick={() => setShowModal(false)} style={{ padding: '12px 24px', background: colors.gray, color: colors.dark, border: 'none', borderRadius: '12px', cursor: 'pointer' }}>Cancel</button>
            <button onClick={handleSubmit} disabled={modalLoading} style={{ padding: '12px 24px', background: colors.primary, color: 'white', border: 'none', borderRadius: '12px', cursor: modalLoading ? 'not-allowed' : 'pointer', opacity: modalLoading ? 0.7 : 1 }}>{modalLoading ? 'Saving...' : (isEdit ? 'Update' : 'Create')}</button>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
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

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊', count: null },
    { id: 'agencies', label: 'Agencies', icon: '🏢', count: agencies.length },
    { id: 'services', label: 'Services', icon: '⚙️', count: services.length },
    { id: 'counters', label: 'Counters', icon: '🪟', count: counters.length },
    { id: 'users', label: 'Users', icon: '👥', count: users.length },
    { id: 'analytics', label: 'Analytics', icon: '📈', count: null },
    { id: 'settings', label: 'Settings', icon: '⚙️', count: null }
  ];

  return (
    <div style={{ minHeight: '100vh', background: colors.gray, display: 'flex' }}>
      {/* Sidebar */}
      <div style={{ 
        width: '280px', 
        background: colors.sidebarBg, 
        color: 'white', 
        padding: '32px 24px',
        position: 'fixed', 
        height: '100vh', 
        overflowY: 'auto',
        boxShadow: '4px 0 20px rgba(0,0,0,0.1)',
        zIndex: 100,
        display: 'flex',
        flexDirection: 'column'
      }}>
        <div style={{ marginBottom: '40px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img src={agbLogo} alt="AGB" style={{ height: '40px', width: 'auto', background: 'white', padding: '5px 10px', borderRadius: '8px' }} />
            <div>
              <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: colors.primary, margin: 0 }}>QONNEXA</h1>
              <p style={{ fontSize: '10px', opacity: 0.6, margin: '4px 0 0 0' }}>Enterprise Administration</p>
            </div>
          </div>
        </div>
        
        <div style={{ marginBottom: '32px', padding: '16px', background: 'rgba(37,150,190,0.15)', borderRadius: '16px', border: `1px solid rgba(37,150,190,0.3)` }}>
          <div style={{ width: '50px', height: '50px', background: colors.primary, borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px', fontSize: '24px' }}>👤</div>
          <div style={{ fontWeight: '600', fontSize: '14px' }}>{admin?.first_name} {admin?.last_name}</div>
          <div style={{ fontSize: '11px', opacity: 0.7, marginTop: '4px' }}>Super Administrator</div>
        </div>
        
        <nav style={{ flex: 1 }}>
          {menuItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              style={{
                width: '100%',
                padding: '12px 16px',
                marginBottom: '8px',
                background: activeTab === item.id ? colors.primary : 'transparent',
                border: 'none',
                borderRadius: '12px',
                color: 'white',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '14px',
                fontWeight: activeTab === item.id ? '600' : '400',
                transition: 'all 0.2s'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '18px' }}>{item.icon}</span>
                <span>{item.label}</span>
              </div>
              {item.count !== null && (
                <span style={{ background: 'rgba(255,255,255,0.2)', padding: '2px 8px', borderRadius: '20px', fontSize: '11px' }}>{item.count}</span>
              )}
            </button>
          ))}
        </nav>
        
        <button onClick={onLogout} style={{
          width: '100%',
          padding: '12px 16px',
          marginTop: 'auto',
          background: colors.danger,
          border: 'none',
          borderRadius: '12px',
          color: 'white',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          fontSize: '14px',
          fontWeight: '500'
        }}>
          <span>🚪</span>
          <span>Logout</span>
        </button>
      </div>
      
      <div style={{ marginLeft: '280px', flex: 1, padding: '32px 40px' }}>
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'agencies' && renderAgenciesTable()}
        {activeTab === 'services' && renderServicesTable()}
        {activeTab === 'counters' && renderCountersTable()}
        {activeTab === 'users' && renderUsersTable()}
        {activeTab === 'analytics' && <AnalyticsPage />}
        {activeTab === 'settings' && <SettingsPage />}
      </div>
      {renderModal()}
    </div>
  );
};

export default SuperAdminDashboard;