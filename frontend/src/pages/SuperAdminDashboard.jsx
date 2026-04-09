// frontend/src/pages/SuperAdminDashboard.jsx

import React, { useState, useEffect, useCallback } from 'react';
import { API_URL } from '../config';

const API_BASE = API_URL;

// AGB Color Palette
const colors = {
  primary: '#0B2E59',      // Dark Blue
  secondary: '#D71920',    // Red
  primaryLight: '#1E5AA8',  // Light Blue
  secondaryLight: '#FF6B6B', // Light Red
  gray: '#F5F7FA',
  white: '#FFFFFF',
  dark: '#2C3E50',
  success: '#28A745',
  warning: '#FFC107',
  danger: '#DC3545'
};

const SuperAdminDashboard = ({ admin, onLogout }) => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [agencies, setAgencies] = useState([]);
  const [services, setServices] = useState([]);
  const [counters, setCounters] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({});
  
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
        await loadAllData(); // ✅ Refresh immediately after create/update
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
        await loadAllData(); // ✅ Refresh immediately after delete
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
        await loadAllData(); // ✅ Refresh immediately after status change
      }
      else alert(`❌ Error: ${data.error}`);
    } catch (err) { alert(`❌ Network error: ${err.message}`); }
  };

  // The rest of the component remains the same (renderDashboard, renderTable, renderModal, etc.)
  // ... (keep all the existing render functions)
  
  // I'll include the complete render functions below
  const renderDashboard = () => (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', marginBottom: '40px' }}>
        <div style={{ background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.primaryLight} 100%)`, borderRadius: '20px', padding: '24px', color: 'white' }}>
          <div style={{ fontSize: '32px', marginBottom: '8px' }}>🏢</div>
          <div style={{ fontSize: '28px', fontWeight: 'bold' }}>{stats.agencies || agencies.length}</div>
          <div style={{ opacity: 0.8 }}>Agencies</div>
        </div>
        <div style={{ background: `linear-gradient(135deg, ${colors.secondary} 0%, ${colors.secondaryLight} 100%)`, borderRadius: '20px', padding: '24px', color: 'white' }}>
          <div style={{ fontSize: '32px', marginBottom: '8px' }}>⚙️</div>
          <div style={{ fontSize: '28px', fontWeight: 'bold' }}>{stats.services || services.length}</div>
          <div style={{ opacity: 0.8 }}>Services</div>
        </div>
        <div style={{ background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.primaryLight} 100%)`, borderRadius: '20px', padding: '24px', color: 'white' }}>
          <div style={{ fontSize: '32px', marginBottom: '8px' }}>🪟</div>
          <div style={{ fontSize: '28px', fontWeight: 'bold' }}>{stats.counters || counters.length}</div>
          <div style={{ opacity: 0.8 }}>Counters</div>
        </div>
        <div style={{ background: `linear-gradient(135deg, ${colors.secondary} 0%, ${colors.secondaryLight} 100%)`, borderRadius: '20px', padding: '24px', color: 'white' }}>
          <div style={{ fontSize: '32px', marginBottom: '8px' }}>👥</div>
          <div style={{ fontSize: '28px', fontWeight: 'bold' }}>{stats.users || users.length}</div>
          <div style={{ opacity: 0.8 }}>Users</div>
        </div>
      </div>
    </div>
  );

  const renderTable = (title, data, columns, type) => (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 style={{ fontSize: '24px', color: colors.primary }}>{title}</h2>
        <button onClick={() => openCreateModal(type)} style={{ background: colors.primary, color: 'white', border: 'none', padding: '12px 24px', borderRadius: '12px', cursor: 'pointer', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span>+</span> Add {type}
        </button>
      </div>
      <div style={{ background: 'white', borderRadius: '20px', overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: colors.gray, borderBottom: `2px solid ${colors.primary}` }}>
              {columns.map(col => <th key={col.key} style={{ textAlign: 'left', padding: '16px 20px', fontWeight: '600', color: colors.primary }}>{col.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {data.map((item, idx) => (
              <tr key={item.id} style={{ borderBottom: '1px solid #e9ecef', transition: 'background 0.2s' }} onMouseEnter={(e) => e.currentTarget.style.background = colors.gray} onMouseLeave={(e) => e.currentTarget.style.background = 'white'}>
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
      border: `2px solid ${colors.gray}`,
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
    { id: 'dashboard', label: '📊 Dashboard', count: null },
    { id: 'agencies', label: '🏢 Agencies', count: agencies.length },
    { id: 'services', label: '⚙️ Services', count: services.length },
    { id: 'counters', label: '🪟 Counters', count: counters.length },
    { id: 'users', label: '👥 Users', count: users.length }
  ];

  return (
    <div style={{ minHeight: '100vh', background: colors.gray, display: 'flex' }}>
      {/* Sidebar */}
      <div style={{ width: '280px', background: colors.primary, color: 'white', padding: '32px 24px', position: 'fixed', height: '100vh', overflowY: 'auto' }}>
        <div style={{ marginBottom: '40px', textAlign: 'center' }}>
          <h1 style={{ fontSize: '28px', fontWeight: 'bold', color: 'white', marginBottom: '8px' }}>QONNEXA</h1>
          <p style={{ fontSize: '12px', opacity: 0.7 }}>Enterprise Administration</p>
          <div style={{ marginTop: '16px', padding: '12px', background: 'rgba(255,255,255,0.1)', borderRadius: '12px' }}>
            <div style={{ fontSize: '14px', fontWeight: '600' }}>{admin?.first_name} {admin?.last_name}</div>
            <div style={{ fontSize: '11px', opacity: 0.7 }}>Super Administrator</div>
          </div>
        </div>
        
        <nav>
          {menuItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              style={{
                width: '100%',
                padding: '12px 16px',
                marginBottom: '8px',
                background: activeTab === item.id ? colors.secondary : 'transparent',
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
              onMouseEnter={(e) => { if (activeTab !== item.id) e.currentTarget.style.background = colors.secondaryLight; }}
              onMouseLeave={(e) => { if (activeTab !== item.id) e.currentTarget.style.background = 'transparent'; }}
            >
              <span>{item.label}</span>
              {item.count !== null && <span style={{ background: 'rgba(255,255,255,0.2)', padding: '2px 8px', borderRadius: '20px', fontSize: '12px' }}>{item.count}</span>}
            </button>
          ))}
          <button onClick={onLogout} style={{ width: '100%', padding: '12px 16px', marginTop: '24px', background: colors.secondary, border: 'none', borderRadius: '12px', color: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: '500' }}>
            <span>🚪</span> Logout
          </button>
        </nav>
      </div>
      
      {/* Main Content */}
      <div style={{ marginLeft: '280px', flex: 1, padding: '40px' }}>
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