// frontend/src/pages/SuperAdminDashboard.jsx

import React, { useState, useEffect } from 'react';

const SuperAdminDashboard = ({ admin, onLogout }) => {
  const [activeTab, setActiveTab] = useState('agencies');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Data states
  const [agencies, setAgencies] = useState([]);
  const [services, setServices] = useState([]);
  const [counters, setCounters] = useState([]);
  const [users, setUsers] = useState([]);

  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [editingItem, setEditingItem] = useState(null);
  
  // Form states
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    city: '',
    address: '',
    estimated_time: 15,
    number: '',
    location: 'Main Hall',
    email: '',
    password: '123456',
    first_name: '',
    last_name: '',
    role: 'employee',
    phone: ''
  });

  const token = localStorage.getItem('token');

  // Load all data
  const loadAllData = async () => {
    setLoading(true);
    setError('');
    
    try {
      // Load agencies
      const agenciesRes = await fetch('http://localhost:5000/api/admin/agencies', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const agenciesData = await agenciesRes.json();
      if (agenciesData.success) {
        setAgencies(agenciesData.data || []);
      } else {
        console.error('Agencies error:', agenciesData);
      }
      
      // Load services
      const servicesRes = await fetch('http://localhost:5000/api/admin/services', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const servicesData = await servicesRes.json();
      if (servicesData.success) {
        setServices(servicesData.services || []);
      } else {
        console.error('Services error:', servicesData);
      }
      
      // Load counters
      const countersRes = await fetch('http://localhost:5000/api/admin/counters', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const countersData = await countersRes.json();
      if (countersData.success) {
        setCounters(countersData.counters || []);
      } else {
        console.error('Counters error:', countersData);
      }
      
      // Load users
      const usersRes = await fetch('http://localhost:5000/api/admin/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const usersData = await usersRes.json();
      if (usersData.success) {
        setUsers(usersData.data?.users || []);
      } else {
        console.error('Users error:', usersData);
      }
      
    } catch (err) {
      console.error('Load error:', err);
      setError('Failed to load data: ' + err.message);
    }
    
    setLoading(false);
  };

  useEffect(() => {
    loadAllData();
  }, []);

  // Open modal for create
  const openCreateModal = (type) => {
    setModalType(type);
    setEditingItem(null);
    setFormData({
      code: '',
      name: '',
      city: '',
      address: '',
      estimated_time: 15,
      number: '',
      location: 'Main Hall',
      email: '',
      password: '123456',
      first_name: '',
      last_name: '',
      role: 'employee',
      phone: ''
    });
    setShowModal(true);
  };

  // Open modal for edit
  const openEditModal = (type, item) => {
    setModalType(type);
    setEditingItem(item);
    
    if (type === 'agency') {
      setFormData({
        code: item.code || '',
        name: item.name || '',
        city: item.city || '',
        address: item.address || ''
      });
    } else if (type === 'service') {
      setFormData({
        code: item.code || '',
        name: item.name || '',
        estimated_time: item.estimated_time || 15
      });
    } else if (type === 'counter') {
      setFormData({
        number: item.number || '',
        name: item.name || '',
        location: item.location || 'Main Hall'
      });
    } else if (type === 'user') {
      setFormData({
        first_name: item.first_name || '',
        last_name: item.last_name || '',
        email: item.email || '',
        role: item.role || 'employee',
        phone: item.phone || ''
      });
    }
    
    setShowModal(true);
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Create or Update
  const handleSubmit = async () => {
    let url = '';
    let method = 'POST';
    let body = {};
    
    if (modalType === 'agency') {
      url = editingItem ? `/api/admin/agencies/${editingItem.id}` : '/api/admin/agencies';
      method = editingItem ? 'PUT' : 'POST';
      body = {
        code: formData.code,
        name: formData.name,
        city: formData.city,
        address: formData.address,
        is_active: true
      };
    } else if (modalType === 'service') {
      url = editingItem ? `/api/admin/services/${editingItem.id}` : '/api/admin/services';
      method = editingItem ? 'PUT' : 'POST';
      body = {
        code: formData.code,
        name: formData.name,
        estimated_time: parseInt(formData.estimated_time)
      };
    } else if (modalType === 'counter') {
      url = editingItem ? `/api/admin/counters/${editingItem.id}` : '/api/admin/counters';
      method = editingItem ? 'PUT' : 'POST';
      body = {
        number: parseInt(formData.number),
        name: formData.name,
        location: formData.location,
        is_active: true,
        status: 'inactive'
      };
    } else if (modalType === 'user') {
      url = editingItem ? `/api/admin/users/${editingItem.id}` : '/api/admin/users';
      method = editingItem ? 'PUT' : 'POST';
      body = {
        first_name: formData.first_name,
        last_name: formData.last_name,
        email: formData.email,
        role: formData.role,
        phone: formData.phone,
        is_active: true
      };
      if (!editingItem) {
        body.password = formData.password;
      }
    }
    
    try {
      const response = await fetch(`http://localhost:5000${url}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });
      
      const data = await response.json();
      if (data.success) {
        alert(editingItem ? 'Updated successfully!' : 'Created successfully!');
        setShowModal(false);
        loadAllData();
      } else {
        alert('Error: ' + (data.error || 'Unknown error'));
      }
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  // Delete item
  const handleDelete = async (type, id, name) => {
    if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return;
    
    let url = '';
    if (type === 'agency') url = `/api/admin/agencies/${id}`;
    else if (type === 'service') url = `/api/admin/services/${id}`;
    else if (type === 'counter') url = `/api/admin/counters/${id}`;
    else if (type === 'user') url = `/api/admin/users/${id}`;
    
    try {
      const response = await fetch(`http://localhost:5000${url}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (data.success) {
        alert('Deleted successfully!');
        loadAllData();
      } else {
        alert('Error: ' + (data.error || 'Unknown error'));
      }
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  // Toggle active status
  const handleToggleStatus = async (type, id, currentStatus) => {
    let url = '';
    let body = {};
    
    if (type === 'agency') {
      url = `/api/admin/agencies/${id}`;
      body = { is_active: !currentStatus };
    } else if (type === 'service') {
      url = `/api/admin/services/${id}`;
      body = { is_active: !currentStatus };
    } else if (type === 'counter') {
      url = `/api/admin/counters/${id}`;
      body = { is_active: !currentStatus, status: !currentStatus ? 'active' : 'inactive' };
    } else if (type === 'user') {
      url = `/api/admin/users/${id}`;
      body = { is_active: !currentStatus };
    }
    
    try {
      const response = await fetch(`http://localhost:5000${url}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });
      const data = await response.json();
      if (data.success) {
        alert(`Status updated!`);
        loadAllData();
      } else {
        alert('Error: ' + (data.error || 'Unknown error'));
      }
    } catch (err) {
      alert('Error: ' + err.message);
    }
  };

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F5F7FA' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid #0B2E59', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 15px' }} />
          <p style={{ color: '#0B2E59' }}>Loading...</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // Agencies Table
  const renderAgencies = () => (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
        <h2 style={{ color: '#0B2E59' }}>🏢 Agencies ({agencies.length})</h2>
        <button onClick={() => openCreateModal('agency')} style={{ background: '#0B2E59', color: 'white', padding: '10px 20px', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>
          ➕ Create Agency
        </button>
      </div>
      <div style={{ background: 'white', borderRadius: '10px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #E0E0E0' }}>
              <th style={{ textAlign: 'left', padding: '12px' }}>Code</th>
              <th style={{ textAlign: 'left', padding: '12px' }}>Name</th>
              <th style={{ textAlign: 'left', padding: '12px' }}>City</th>
              <th style={{ textAlign: 'center', padding: '12px' }}>Status</th>
              <th style={{ textAlign: 'center', padding: '12px' }}>Actions</th>
              </tr>
          </thead>
          <tbody>
            {agencies.length === 0 ? (
              <tr><td colSpan="5" style={{ textAlign: 'center', padding: '40px' }}>No agencies found</td></tr>
            ) : (
              agencies.map(agency => (
                <tr key={agency.id} style={{ borderBottom: '1px solid #F0F0F0' }}>
                  <td style={{ padding: '12px', fontWeight: 'bold' }}>{agency.code}</td>
                  <td style={{ padding: '12px' }}>{agency.name}</td>
                  <td style={{ padding: '12px' }}>{agency.city}</td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>
                    <span style={{ background: agency.is_active ? '#0B2E59' : '#D71920', color: 'white', padding: '3px 12px', borderRadius: '20px', fontSize: '12px' }}>
                      {agency.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>
                    <button onClick={() => openEditModal('agency', agency)} style={{ margin: '0 3px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px' }} title="Edit">✏️</button>
                    <button onClick={() => handleToggleStatus('agency', agency.id, agency.is_active)} style={{ margin: '0 3px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px' }} title={agency.is_active ? 'Deactivate' : 'Activate'}>
                      {agency.is_active ? '🔴' : '🟢'}
                    </button>
                    <button onClick={() => handleDelete('agency', agency.id, agency.name)} style={{ margin: '0 3px', background: 'none', border: 'none', cursor: 'pointer', color: '#D71920', fontSize: '18px' }} title="Delete">🗑️</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  // Services Table
  const renderServices = () => (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
        <h2 style={{ color: '#0B2E59' }}>⚙️ Services ({services.length})</h2>
        <button onClick={() => openCreateModal('service')} style={{ background: '#0B2E59', color: 'white', padding: '10px 20px', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>
          ➕ Create Service
        </button>
      </div>
      <div style={{ background: 'white', borderRadius: '10px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #E0E0E0' }}>
              <th style={{ textAlign: 'left', padding: '12px' }}>Code</th>
              <th style={{ textAlign: 'left', padding: '12px' }}>Name</th>
              <th style={{ textAlign: 'center', padding: '12px' }}>Time</th>
              <th style={{ textAlign: 'center', padding: '12px' }}>Status</th>
              <th style={{ textAlign: 'center', padding: '12px' }}>Actions</th>
              </tr>
          </thead>
          <tbody>
            {services.length === 0 ? (
              <tr><td colSpan="5" style={{ textAlign: 'center', padding: '40px' }}>No services found</td></tr>
            ) : (
              services.map(service => (
                <tr key={service.id} style={{ borderBottom: '1px solid #F0F0F0' }}>
                  <td style={{ padding: '12px', fontWeight: 'bold' }}>{service.code}</td>
                  <td style={{ padding: '12px' }}>{service.name}</td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>{service.estimated_time} min</td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>
                    <span style={{ background: service.is_active ? '#0B2E59' : '#999', color: 'white', padding: '3px 12px', borderRadius: '20px', fontSize: '12px' }}>
                      {service.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>
                    <button onClick={() => openEditModal('service', service)} style={{ margin: '0 3px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px' }} title="Edit">✏️</button>
                    <button onClick={() => handleToggleStatus('service', service.id, service.is_active)} style={{ margin: '0 3px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px' }} title={service.is_active ? 'Deactivate' : 'Activate'}>
                      {service.is_active ? '🔴' : '🟢'}
                    </button>
                    <button onClick={() => handleDelete('service', service.id, service.name)} style={{ margin: '0 3px', background: 'none', border: 'none', cursor: 'pointer', color: '#D71920', fontSize: '18px' }} title="Delete">🗑️</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  // Counters Table
  const renderCounters = () => (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
        <h2 style={{ color: '#0B2E59' }}>🪟 Counters ({counters.length})</h2>
        <button onClick={() => openCreateModal('counter')} style={{ background: '#0B2E59', color: 'white', padding: '10px 20px', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>
          ➕ Create Counter
        </button>
      </div>
      <div style={{ background: 'white', borderRadius: '10px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #E0E0E0' }}>
              <th style={{ textAlign: 'left', padding: '12px' }}>Number</th>
              <th style={{ textAlign: 'left', padding: '12px' }}>Name</th>
              <th style={{ textAlign: 'left', padding: '12px' }}>Status</th>
              <th style={{ textAlign: 'center', padding: '12px' }}>Actions</th>
              </tr>
          </thead>
          <tbody>
            {counters.length === 0 ? (
              <tr><td colSpan="4" style={{ textAlign: 'center', padding: '40px' }}>No counters found</td></tr>
            ) : (
              counters.map(counter => (
                <tr key={counter.id} style={{ borderBottom: '1px solid #F0F0F0' }}>
                  <td style={{ padding: '12px', fontWeight: 'bold' }}>{counter.number}</td>
                  <td style={{ padding: '12px' }}>{counter.name}</td>
                  <td style={{ padding: '12px' }}>
                    <span style={{ background: counter.status === 'active' ? '#0B2E59' : counter.status === 'busy' ? '#FFA500' : '#D71920', color: 'white', padding: '3px 12px', borderRadius: '20px', fontSize: '12px' }}>
                      {counter.status || 'inactive'}
                    </span>
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>
                    <button onClick={() => openEditModal('counter', counter)} style={{ margin: '0 3px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px' }} title="Edit">✏️</button>
                    <button onClick={() => handleToggleStatus('counter', counter.id, counter.is_active)} style={{ margin: '0 3px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px' }} title={counter.is_active ? 'Deactivate' : 'Activate'}>
                      {counter.is_active ? '🔴' : '🟢'}
                    </button>
                    <button onClick={() => handleDelete('counter', counter.id, counter.name)} style={{ margin: '0 3px', background: 'none', border: 'none', cursor: 'pointer', color: '#D71920', fontSize: '18px' }} title="Delete">🗑️</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div style={{ marginTop: '20px', padding: '15px', background: '#F5F5F5', borderRadius: '8px' }}>
          <strong>Total:</strong> {counters.length} | 
          <strong> Active:</strong> {counters.filter(c => c.status === 'active' || c.status === 'busy').length} |
          <strong> Inactive:</strong> {counters.filter(c => c.status === 'inactive').length}
        </div>
      </div>
    </div>
  );

  // Users Table
  const renderUsers = () => (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
        <h2 style={{ color: '#0B2E59' }}>👥 Users ({users.length})</h2>
        <button onClick={() => openCreateModal('user')} style={{ background: '#0B2E59', color: 'white', padding: '10px 20px', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>
          ➕ Create User
        </button>
      </div>
      <div style={{ background: 'white', borderRadius: '10px', padding: '20px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #E0E0E0' }}>
              <th style={{ textAlign: 'left', padding: '12px' }}>Name</th>
              <th style={{ textAlign: 'left', padding: '12px' }}>Email</th>
              <th style={{ textAlign: 'center', padding: '12px' }}>Role</th>
              <th style={{ textAlign: 'center', padding: '12px' }}>Status</th>
              <th style={{ textAlign: 'center', padding: '12px' }}>Actions</th>
              </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr><td colSpan="5" style={{ textAlign: 'center', padding: '40px' }}>No users found</td></tr>
            ) : (
              users.map(user => (
                <tr key={user.id} style={{ borderBottom: '1px solid #F0F0F0' }}>
                  <td style={{ padding: '12px' }}>{user.first_name} {user.last_name}</td>
                  <td style={{ padding: '12px' }}>{user.email}</td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>
                    <span style={{ background: user.role === 'admin' ? '#0B2E59' : user.role === 'employee' ? '#FFA500' : '#666', color: 'white', padding: '3px 12px', borderRadius: '20px', fontSize: '12px' }}>
                      {user.role}
                    </span>
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>
                    <span style={{ background: user.is_active ? '#0B2E59' : '#D71920', color: 'white', padding: '3px 12px', borderRadius: '20px', fontSize: '12px' }}>
                      {user.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ padding: '12px', textAlign: 'center' }}>
                    <button onClick={() => openEditModal('user', user)} style={{ margin: '0 3px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px' }} title="Edit">✏️</button>
                    <button onClick={() => handleToggleStatus('user', user.id, user.is_active)} style={{ margin: '0 3px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px' }} title={user.is_active ? 'Deactivate' : 'Activate'}>
                      {user.is_active ? '🔴' : '🟢'}
                    </button>
                    <button onClick={() => handleDelete('user', user.id, `${user.first_name} ${user.last_name}`)} style={{ margin: '0 3px', background: 'none', border: 'none', cursor: 'pointer', color: '#D71920', fontSize: '18px' }} title="Delete">🗑️</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <div style={{ marginTop: '20px', padding: '15px', background: '#F5F5F5', borderRadius: '8px' }}>
          <strong>Total:</strong> {users.length} | 
          <strong>Active:</strong> {users.filter(u => u.is_active).length} |
          <strong>Admins:</strong> {users.filter(u => u.role === 'admin').length} |
          <strong>Employees:</strong> {users.filter(u => u.role === 'employee').length}
        </div>
      </div>
    </div>
  );

  // Modal
  const renderModal = () => {
    if (!showModal) return null;
    
    const isEdit = !!editingItem;
    const title = isEdit ? `Edit ${modalType}` : `Create New ${modalType}`;
    
    return (
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
        <div style={{ background: 'white', borderRadius: '10px', padding: '30px', width: '500px', maxWidth: '90%', maxHeight: '90vh', overflow: 'auto' }}>
          <h3 style={{ color: '#0B2E59', marginBottom: '20px' }}>{title}</h3>
          
          {modalType === 'agency' && (
            <>
              <input name="code" placeholder="Code" value={formData.code} onChange={handleInputChange} style={{ width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ccc', borderRadius: '5px' }} />
              <input name="name" placeholder="Name" value={formData.name} onChange={handleInputChange} style={{ width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ccc', borderRadius: '5px' }} />
              <input name="city" placeholder="City" value={formData.city} onChange={handleInputChange} style={{ width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ccc', borderRadius: '5px' }} />
              <input name="address" placeholder="Address" value={formData.address} onChange={handleInputChange} style={{ width: '100%', padding: '10px', marginBottom: '20px', border: '1px solid #ccc', borderRadius: '5px' }} />
            </>
          )}
          
          {modalType === 'service' && (
            <>
              <input name="code" placeholder="Code (e.g., A, B, W)" value={formData.code} onChange={handleInputChange} style={{ width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ccc', borderRadius: '5px' }} />
              <input name="name" placeholder="Name" value={formData.name} onChange={handleInputChange} style={{ width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ccc', borderRadius: '5px' }} />
              <input name="estimated_time" type="number" placeholder="Est. Time (minutes)" value={formData.estimated_time} onChange={handleInputChange} style={{ width: '100%', padding: '10px', marginBottom: '20px', border: '1px solid #ccc', borderRadius: '5px' }} />
            </>
          )}
          
          {modalType === 'counter' && (
            <>
              <input name="number" type="number" placeholder="Counter Number" value={formData.number} onChange={handleInputChange} style={{ width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ccc', borderRadius: '5px' }} />
              <input name="name" placeholder="Counter Name" value={formData.name} onChange={handleInputChange} style={{ width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ccc', borderRadius: '5px' }} />
              <input name="location" placeholder="Location" value={formData.location} onChange={handleInputChange} style={{ width: '100%', padding: '10px', marginBottom: '20px', border: '1px solid #ccc', borderRadius: '5px' }} />
            </>
          )}
          
          {modalType === 'user' && (
            <>
              <input name="first_name" placeholder="First Name" value={formData.first_name} onChange={handleInputChange} style={{ width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ccc', borderRadius: '5px' }} />
              <input name="last_name" placeholder="Last Name" value={formData.last_name} onChange={handleInputChange} style={{ width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ccc', borderRadius: '5px' }} />
              <input name="email" type="email" placeholder="Email" value={formData.email} onChange={handleInputChange} style={{ width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ccc', borderRadius: '5px' }} />
              <select name="role" value={formData.role} onChange={handleInputChange} style={{ width: '100%', padding: '10px', marginBottom: '10px', border: '1px solid #ccc', borderRadius: '5px' }}>
                <option value="employee">Employee</option>
                <option value="admin">Admin</option>
                <option value="client">Client</option>
              </select>
              <input name="phone" placeholder="Phone (optional)" value={formData.phone} onChange={handleInputChange} style={{ width: '100%', padding: '10px', marginBottom: '20px', border: '1px solid #ccc', borderRadius: '5px' }} />
              {!isEdit && <input name="password" placeholder="Password (default: 123456)" value={formData.password} onChange={handleInputChange} style={{ width: '100%', padding: '10px', marginBottom: '20px', border: '1px solid #ccc', borderRadius: '5px' }} />}
            </>
          )}
          
          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <button onClick={() => setShowModal(false)} style={{ padding: '10px 20px', background: '#6c757d', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Cancel</button>
            <button onClick={handleSubmit} style={{ padding: '10px 20px', background: '#0B2E59', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>{isEdit ? 'Update' : 'Create'}</button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F5F7FA', fontFamily: 'Arial, sans-serif' }}>
      {/* Header */}
      <div style={{ background: '#0B2E59', color: 'white', padding: '20px 30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <button onClick={onLogout} style={{ background: 'transparent', color: 'white', border: '2px solid white', padding: '8px 16px', borderRadius: '5px', cursor: 'pointer' }}>
            ← Logout
          </button>
          <div>
            <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Enterprise Administration</h1>
            <p style={{ fontSize: '14px', opacity: '0.9' }}>{admin?.first_name} {admin?.last_name}</p>
          </div>
        </div>
        <div style={{ background: '#D71920', padding: '8px 20px', borderRadius: '25px', fontSize: '14px' }}>
          {new Date().toLocaleTimeString()}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ background: 'white', borderBottom: '2px solid #E0E0E0', padding: '0 30px' }}>
        <div style={{ display: 'flex', gap: '20px' }}>
          <button onClick={() => setActiveTab('agencies')} style={{ padding: '15px 25px', background: 'none', border: 'none', borderBottom: activeTab === 'agencies' ? '3px solid #0B2E59' : 'none', color: activeTab === 'agencies' ? '#0B2E59' : '#666', cursor: 'pointer', fontWeight: activeTab === 'agencies' ? 'bold' : 'normal' }}>
            🏢 Agencies ({agencies.length})
          </button>
          <button onClick={() => setActiveTab('services')} style={{ padding: '15px 25px', background: 'none', border: 'none', borderBottom: activeTab === 'services' ? '3px solid #0B2E59' : 'none', color: activeTab === 'services' ? '#0B2E59' : '#666', cursor: 'pointer', fontWeight: activeTab === 'services' ? 'bold' : 'normal' }}>
            ⚙️ Services ({services.length})
          </button>
          <button onClick={() => setActiveTab('counters')} style={{ padding: '15px 25px', background: 'none', border: 'none', borderBottom: activeTab === 'counters' ? '3px solid #0B2E59' : 'none', color: activeTab === 'counters' ? '#0B2E59' : '#666', cursor: 'pointer', fontWeight: activeTab === 'counters' ? 'bold' : 'normal' }}>
            🪟 Counters ({counters.length})
          </button>
          <button onClick={() => setActiveTab('users')} style={{ padding: '15px 25px', background: 'none', border: 'none', borderBottom: activeTab === 'users' ? '3px solid #0B2E59' : 'none', color: activeTab === 'users' ? '#0B2E59' : '#666', cursor: 'pointer', fontWeight: activeTab === 'users' ? 'bold' : 'normal' }}>
            👥 Users ({users.length})
          </button>
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '30px' }}>
        {error && <div style={{ color: '#D71920', padding: '10px', background: '#FFEBEE', borderRadius: '5px', marginBottom: '20px' }}>{error}</div>}
        {activeTab === 'agencies' && renderAgencies()}
        {activeTab === 'services' && renderServices()}
        {activeTab === 'counters' && renderCounters()}
        {activeTab === 'users' && renderUsers()}
      </div>

      {renderModal()}
    </div>
  );
};

export default SuperAdminDashboard;