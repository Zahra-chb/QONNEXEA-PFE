// frontend/src/pages/SuperAdminDashboard.jsx

import React, { useState, useEffect, useCallback } from 'react';
import { API_URL } from '../config';

const API_BASE = API_URL;

// Modern Color Palette - #2596be
const colors = {
  primary: '#2596be',      // Main Blue
  primaryDark: '#1a7a9c',  // Darker Blue for hover
  primaryLight: '#4aadcf', // Lighter Blue
  secondary: '#D71920',    // Red (keeping as accent)
  secondaryLight: '#FF6B6B',
  gray: '#F5F7FA',
  white: '#FFFFFF',
  dark: '#2C3E50',
  success: '#28A745',
  warning: '#FFC107',
  danger: '#DC3545',
  info: '#17A2B8',
  border: '#E9ECEF',
  sidebarBg: '#1a1a2e',    // Dark modern sidebar
  sidebarHover: '#2596be'
};

const SuperAdminDashboard = ({ admin, onLogout }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [agencies, setAgencies] = useState([]);
  const [services, setServices] = useState([]);
  const [counters, setCounters] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({});
  const [logs, setLogs] = useState([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  
  // Modal states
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

  // Generate mock logs for demo
  const generateMockLogs = () => [
    { id: 1, type: 'success', message: 'New Agency Registered', detail: 'Crank Regionel Branch ID #ORAN-442 initialized by Admin: Salima K.', time: '2 min ago' },
    { id: 2, type: 'info', message: 'Service Parameters Updated', detail: 'Wealth Management priority levels adjusted for tier-1 branches.', time: '15 min ago' },
    { id: 3, type: 'warning', message: 'Security Audit Triggered', detail: 'Global audit of Branch Manager roles successfully completed.', time: '1 hour ago' },
    { id: 4, type: 'success', message: 'System Backup Completed', detail: 'Daily backup of all queue data completed successfully.', time: '3 hours ago' },
    { id: 5, type: 'info', message: 'New Counter Activated', detail: 'Counter #12 at Algiers Main branch is now online.', time: '5 hours ago' }
  ];

  const loadAllData = useCallback(async () => {
    setLoading(true);
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    
    try {
      const [agenciesRes, servicesRes, countersRes, usersRes] = await Promise.all([
        fetch(`${API_BASE}/api/superadmin/agencies`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/superadmin/services`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/superadmin/counters`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/superadmin/users`, { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      
      const agenciesData = await agenciesRes.json();
      const servicesData = await servicesRes.json();
      const countersData = await countersRes.json();
      const usersData = await usersRes.json();
      
      if (agenciesData.success) setAgencies(agenciesData.data || []);
      if (servicesData.success) setServices(servicesData.services || []);
      if (countersData.success) setCounters(countersData.counters || []);
      if (usersData.success) setUsers(usersData.data?.users || []);
      
      setStats({
        agencies: agenciesData.data?.length || 0,
        services: servicesData.services?.length || 0,
        counters: countersData.counters?.length || 0,
        users: usersData.data?.users?.length || 0
      });
      
      setLogs(generateMockLogs());
    } catch (err) {
      console.error('Error loading data:', err);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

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
    if (!window.confirm(`⚠️ Are you sure you want to delete "${name}"? This action cannot be undone!`)) return;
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
        alert(`✅ ${type.charAt(0).toUpperCase() + type.slice(1)} deleted!`);
        await loadAllData();
      }
      else alert(`❌ Error: ${data.error}`);
    } catch (err) { alert(`❌ Network error: ${err.message}`); }
  };

  const handleToggleStatus = async (type, id, currentStatus, name) => {
    const newStatus = !currentStatus;
    const action = newStatus ? 'activate' : 'deactivate';
    if (!window.confirm(`⚠️ Are you sure you want to ${action} "${name}"?`)) return;
    
    const token = getToken();
    if (!token) { alert('Not authenticated'); return; }
    
    let url = '', body = {};
    if (type === 'agency') { url = `/api/superadmin/agencies/${id}`; body = { is_active: newStatus }; }
    else if (type === 'service') { url = `/api/superadmin/services/${id}`; body = { is_active: newStatus }; }
    else if (type === 'counter') { url = `/api/superadmin/counters/${id}`; body = { is_active: newStatus, status: newStatus ? 'active' : 'inactive' }; }
    else if (type === 'user') { url = `/api/superadmin/users/${id}`; body = { is_active: newStatus }; }
    
    try {
      const response = await fetch(`${API_BASE}${url}`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(body) });
      const data = await response.json();
      if (data.success) { 
        alert(`✅ ${name} ${action}d!`);
        await loadAllData();
      }
      else alert(`❌ Error: ${data.error}`);
    } catch (err) { alert(`❌ Network error: ${err.message}`); }
  };

  // Modern Dashboard Render
  const renderDashboard = () => (
    <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
      {/* Welcome Section */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: '600', color: colors.dark, marginBottom: '8px' }}>
          Welcome back, {admin?.first_name || 'Super Admin'}
        </h1>
        <p style={{ color: '#6C757D', fontSize: '14px' }}>
          The global queue infrastructure is performing within optimal parameters. High traffic detected in the North Regional Hub.
        </p>
      </div>

      {/* Stats Grid */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(4, 1fr)', 
        gap: '20px', 
        marginBottom: '32px' 
      }}>
        <div style={{ 
          background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.primaryLight} 100%)`,
          borderRadius: '20px', 
          padding: '24px',
          color: 'white',
          boxShadow: '0 4px 15px rgba(37,150,190,0.2)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', opacity: 0.9 }}>Total Agencies</span>
            <span style={{ fontSize: '24px' }}>🏢</span>
          </div>
          <div style={{ fontSize: '36px', fontWeight: '700', marginBottom: '8px' }}>
            {stats.agencies || agencies.length}
          </div>
          <div style={{ fontSize: '12px', opacity: 0.8 }}>
            ▲ +2 this month
          </div>
        </div>

        <div style={{ 
          background: colors.white, 
          borderRadius: '20px', 
          padding: '24px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
          border: `1px solid ${colors.border}`
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', color: '#6C757D', fontWeight: '500' }}>Global Capacity</span>
            <span style={{ fontSize: '24px' }}>📊</span>
          </div>
          <div style={{ fontSize: '36px', fontWeight: '700', color: colors.primary, marginBottom: '8px' }}>
            85%
          </div>
          <div style={{ width: '100%', height: '6px', background: colors.gray, borderRadius: '3px', overflow: 'hidden' }}>
            <div style={{ width: '85%', height: '100%', background: colors.primary, borderRadius: '3px' }} />
          </div>
          <div style={{ fontSize: '11px', color: '#6C757D', marginTop: '8px' }}>
            at peak hours
          </div>
        </div>

        <div style={{ 
          background: colors.white, 
          borderRadius: '20px', 
          padding: '24px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
          border: `1px solid ${colors.border}`
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', color: '#6C757D', fontWeight: '500' }}>Active Services</span>
            <span style={{ fontSize: '24px' }}>⚙️</span>
          </div>
          <div style={{ fontSize: '36px', fontWeight: '700', color: colors.primary, marginBottom: '8px' }}>
            {services.filter(s => s.is_active !== false).length}
          </div>
          <div style={{ fontSize: '12px', color: '#6C757D' }}>
            across all branches
          </div>
        </div>

        <div style={{ 
          background: colors.white, 
          borderRadius: '20px', 
          padding: '24px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
          border: `1px solid ${colors.border}`
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', color: '#6C757D', fontWeight: '500' }}>System Online</span>
            <span style={{ fontSize: '24px' }}>🟢</span>
          </div>
          <div style={{ fontSize: '24px', fontWeight: '700', color: colors.success, marginBottom: '4px' }}>
            842 / 910
          </div>
          <div style={{ fontSize: '12px', color: colors.success, fontWeight: '500' }}>
            92.5% ONLINE
          </div>
          <div style={{ fontSize: '11px', color: '#6C757D', marginTop: '8px' }}>
            Regional Nodes Syncing (12/12)
          </div>
        </div>
      </div>

      {/* Two Column Layout */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: '1fr 360px', 
        gap: '24px',
        marginBottom: '32px'
      }}>
        {/* Left Column - Infrastructure Logs */}
        <div style={{ 
          background: colors.white, 
          borderRadius: '20px',
          border: `1px solid ${colors.border}`,
          overflow: 'hidden'
        }}>
          <div style={{ 
            padding: '20px 24px', 
            borderBottom: `1px solid ${colors.border}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, marginBottom: '4px' }}>
                Infrastructure Logs
              </h2>
              <p style={{ fontSize: '12px', color: '#6C757D' }}>Real-time system events across network</p>
            </div>
            <button 
              style={{ 
                background: 'none', 
                border: 'none', 
                color: colors.primary, 
                fontSize: '13px', 
                cursor: 'pointer',
                fontWeight: '500'
              }}
            >
              View All Logs →
            </button>
          </div>
          
          <div style={{ padding: '8px 0' }}>
            {logs.map(log => (
              <div 
                key={log.id} 
                style={{ 
                  padding: '16px 24px',
                  borderBottom: `1px solid ${colors.border}`,
                  transition: 'background 0.2s',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = colors.gray}
                onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <span style={{ 
                    width: '8px', 
                    height: '8px', 
                    borderRadius: '50%', 
                    background: log.type === 'success' ? colors.success : log.type === 'warning' ? colors.warning : colors.primary,
                    display: 'inline-block'
                  }} />
                  <span style={{ fontWeight: '600', fontSize: '14px', color: colors.dark }}>
                    {log.message}
                  </span>
                  <span style={{ fontSize: '11px', color: '#6C757D', marginLeft: 'auto' }}>
                    {log.time}
                  </span>
                </div>
                <p style={{ fontSize: '13px', color: '#6C757D', marginLeft: '20px' }}>
                  {log.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column - Management Shortcuts */}
        <div style={{ 
          background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.primaryDark} 100%)`,
          borderRadius: '20px',
          padding: '24px',
          color: 'white'
        }}>
          <h2 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '20px', opacity: 0.9 }}>
            Management Shortcuts
          </h2>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <button
              onClick={() => openCreateModal('agency')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                padding: '16px 20px',
                background: 'rgba(255,255,255,0.15)',
                border: 'none',
                borderRadius: '12px',
                cursor: 'pointer',
                transition: 'all 0.2s',
                textAlign: 'left',
                width: '100%',
                color: 'white',
                backdropFilter: 'blur(10px)'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.25)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
            >
              <span style={{ fontSize: '24px' }}>🏢</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: '600', marginBottom: '2px' }}>Register Agency</div>
                <div style={{ fontSize: '12px', opacity: 0.8 }}>Expand network presence</div>
              </div>
              <span style={{ opacity: 0.7 }}>→</span>
            </button>

            <button
              onClick={() => setActiveTab('services')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                padding: '16px 20px',
                background: 'rgba(255,255,255,0.15)',
                border: 'none',
                borderRadius: '12px',
                cursor: 'pointer',
                transition: 'all 0.2s',
                textAlign: 'left',
                width: '100%',
                color: 'white',
                backdropFilter: 'blur(10px)'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.25)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
            >
              <span style={{ fontSize: '24px' }}>⚙️</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: '600', marginBottom: '2px' }}>Global Services</div>
                <div style={{ fontSize: '12px', opacity: 0.8 }}>Configure service SLAs</div>
              </div>
              <span style={{ opacity: 0.7 }}>→</span>
            </button>

            <button
              onClick={() => setActiveTab('users')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                padding: '16px 20px',
                background: 'rgba(255,255,255,0.15)',
                border: 'none',
                borderRadius: '12px',
                cursor: 'pointer',
                transition: 'all 0.2s',
                textAlign: 'left',
                width: '100%',
                color: 'white',
                backdropFilter: 'blur(10px)'
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.25)'}
              onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
            >
              <span style={{ fontSize: '24px' }}>🛡️</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: '600', marginBottom: '2px' }}>Audit User Roles</div>
                <div style={{ fontSize: '12px', opacity: 0.8 }}>Manage global permissions</div>
              </div>
              <span style={{ opacity: 0.7 }}>→</span>
            </button>
          </div>

          <div style={{ 
            marginTop: '24px', 
            paddingTop: '20px', 
            borderTop: '1px solid rgba(255,255,255,0.2)',
            fontSize: '12px',
            opacity: 0.8
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span>👤</span>
              <span>Super Admin - Global</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>📍</span>
              <span>Managing all branches worldwide</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // Render table for other tabs
  const renderTable = (title, data, columns, type) => (
    <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '24px', color: colors.dark }}>{title}</h2>
        <button onClick={() => openCreateModal(type)} style={{ background: colors.primary, color: 'white', border: 'none', padding: '10px 20px', borderRadius: '10px', cursor: 'pointer', fontWeight: '500', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span>+</span> Add {type}
        </button>
      </div>
      <div style={{ background: 'white', borderRadius: '20px', overflow: 'hidden', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', border: `1px solid ${colors.border}` }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: colors.gray, borderBottom: `2px solid ${colors.primary}` }}>
              {columns.map(col => <th key={col.key} style={{ textAlign: 'left', padding: '16px 20px', fontWeight: '600', color: colors.primary }}>{col.label}</th>)}
             </tr>
          </thead>
          <tbody>
            {data.map((item) => (
              <tr key={item.id} style={{ borderBottom: `1px solid ${colors.border}`, transition: 'background 0.2s' }} onMouseEnter={(e) => e.currentTarget.style.background = colors.gray} onMouseLeave={(e) => e.currentTarget.style.background = 'white'}>
                {columns.map(col => (
                  <td key={col.key} style={{ padding: '16px 20px', color: colors.dark }}>
                    {col.key === 'status' ? (
                      <span style={{ background: item.is_active ? '#d4edda' : '#f8d7da', color: item.is_active ? '#155724' : '#721c24', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: '600' }}>
                        {item.is_active ? 'Active' : 'Inactive'}
                      </span>
                    ) : col.key === 'actions' ? (
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button onClick={() => openEditModal(type, item)} style={{ background: colors.primary, color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}>Edit</button>
                        <button onClick={() => handleToggleStatus(type, item.id, item.is_active, item.name || item.code || `${item.first_name} ${item.last_name}`)} style={{ background: item.is_active ? colors.danger : colors.success, color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}>
                          {item.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                        <button onClick={() => handleDelete(type, item.id, item.name || item.code || `${item.first_name} ${item.last_name}`)} style={{ background: colors.danger, color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '12px' }}>Delete</button>
                      </div>
                    ) : col.render ? col.render(item) : item[col.key]}
                   </td>
                ))}
               </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && <div style={{ textAlign: 'center', padding: '40px', color: '#6c757d' }}>No {type}s found</div>}
      </div>
    </div>
  );

  const renderModal = () => {
    if (!showModal) return null;
    const isEdit = !!editingItem;
    const title = isEdit ? `Edit ${modalType}` : `Create New ${modalType}`;
    
    const inputStyle = {
      width: '100%',
      padding: '12px 16px',
      marginBottom: '16px',
      border: `2px solid ${colors.border}`,
      borderRadius: '12px',
      fontSize: '14px',
      outline: 'none',
      transition: 'border-color 0.2s'
    };
    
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
            <button onClick={() => setShowModal(false)} style={{ padding: '12px 24px', background: colors.gray, color: colors.dark, border: 'none', borderRadius: '12px', cursor: 'pointer', fontWeight: '500' }}>Cancel</button>
            <button onClick={handleSubmit} disabled={modalLoading} style={{ padding: '12px 24px', background: colors.primary, color: 'white', border: 'none', borderRadius: '12px', cursor: modalLoading ? 'not-allowed' : 'pointer', opacity: modalLoading ? 0.7 : 1, fontWeight: '500' }}>
              {modalLoading ? 'Saving...' : (isEdit ? 'Update' : 'Create')}
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: colors.gray }}>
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
    { id: 'users', label: 'Users', icon: '👥', count: users.length }
  ];

  return (
    <div style={{ minHeight: '100vh', background: colors.gray, display: 'flex' }}>
      {/* Modern Sidebar */}
      <div style={{ 
        width: sidebarCollapsed ? '80px' : '280px', 
        background: colors.sidebarBg, 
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
              <div>
                <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: colors.primary, marginBottom: '4px' }}>QONNEXA</h1>
                <p style={{ fontSize: '10px', opacity: 0.6 }}>Enterprise Administration</p>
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
              <div>
                <h1 style={{ fontSize: '20px', fontWeight: 'bold', color: colors.primary }}>Q</h1>
              </div>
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
              <div style={{ fontSize: '11px', opacity: 0.7, marginTop: '4px' }}>Super Administrator</div>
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
                justifyContent: sidebarCollapsed ? 'center' : 'space-between',
                fontSize: '14px',
                fontWeight: activeTab === item.id ? '600' : '400',
                transition: 'all 0.2s',
                gap: sidebarCollapsed ? 0 : '12px'
              }}
              onMouseEnter={(e) => { if (activeTab !== item.id) e.currentTarget.style.background = 'rgba(37,150,190,0.3)'; }}
              onMouseLeave={(e) => { if (activeTab !== item.id) e.currentTarget.style.background = 'transparent'; }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '18px' }}>{item.icon}</span>
                {!sidebarCollapsed && <span>{item.label}</span>}
              </div>
              {!sidebarCollapsed && item.count !== null && (
                <span style={{ background: 'rgba(255,255,255,0.2)', padding: '2px 8px', borderRadius: '20px', fontSize: '11px' }}>{item.count}</span>
              )}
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
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'agencies' && renderTable('Agencies', agencies, [
          { key: 'code', label: 'Code' },
          { key: 'name', label: 'Name' },
          { key: 'city', label: 'City' },
          { key: 'status', label: 'Status' },
          { key: 'actions', label: 'Actions' }
        ], 'agency')}
        {activeTab === 'services' && renderTable('Services', services, [
          { key: 'code', label: 'Code' },
          { key: 'name', label: 'Name' },
          { key: 'estimated_time', label: 'Time (min)' },
          { key: 'status', label: 'Status' },
          { key: 'actions', label: 'Actions' }
        ], 'service')}
        {activeTab === 'counters' && renderTable('Counters', counters, [
          { key: 'number', label: 'Number' },
          { key: 'name', label: 'Name' },
          { key: 'status', label: 'Status', render: (item) => (
            <span style={{ background: item.status === 'active' ? '#d4edda' : item.status === 'busy' ? '#fff3cd' : '#f8d7da', color: item.status === 'active' ? '#155724' : item.status === 'busy' ? '#856404' : '#721c24', padding: '4px 12px', borderRadius: '20px', fontSize: '12px' }}>
              {item.status || 'inactive'}
            </span>
          ) },
          { key: 'actions', label: 'Actions' }
        ], 'counter')}
        {activeTab === 'users' && renderTable('Users', users, [
          { key: 'first_name', label: 'Name', render: (item) => `${item.first_name} ${item.last_name}` },
          { key: 'email', label: 'Email' },
          { key: 'role', label: 'Role' },
          { key: 'status', label: 'Status' },
          { key: 'actions', label: 'Actions' }
        ], 'user')}
      </div>
      
      {renderModal()}
    </div>
  );
};

export default SuperAdminDashboard;