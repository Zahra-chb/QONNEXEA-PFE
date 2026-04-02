// frontend/src/pages/SuperAdminLogin.jsx

import React, { useState } from 'react';

const SuperAdminLogin = ({ onLogin }) => {
  const [email, setEmail] = useState('superadmin@bank.com');
  const [password, setPassword] = useState('superadmin123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    console.log('🔐 Super Admin login attempt:', email);
    setLoading(true);
    setError('');

    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      
      const data = await response.json();
      console.log('📥 Super Admin response:', data);
      
      if (data.success) {
        const user = data.user;
        
        if (user.role !== 'super_admin') {
          setError('This account does not have Super Admin privileges');
          setLoading(false);
          return;
        }
        
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(user));
        
        // ✅ UNIQUEMENT onLogin - PAS DE NAVIGATION ICI
        if (onLogin) {
          onLogin(user);
        }
        
        // ✅ PAS DE window.location.href
        
      } else {
        setError(data.error || 'Invalid email or password');
        setLoading(false);
      }
    } catch (err) {
      console.error('❌ Login error:', err);
      setError('Cannot connect to server. Make sure backend is running on port 5000');
      setLoading(false);
    }
  };

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #0B2E59 0%, #1a1a2e 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <div style={{ 
        background: 'white', 
        borderRadius: '20px', 
        padding: '50px 40px', 
        width: '100%', 
        maxWidth: '450px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <h1 style={{ fontSize: '48px', color: '#0B2E59', margin: 0, fontWeight: '800' }}>AGB</h1>
          <h2 style={{ fontSize: '24px', color: '#D71920', margin: '5px 0' }}>SUPER ADMIN</h2>
          <p style={{ color: '#666', fontSize: '14px', marginTop: '10px' }}>Enterprise Administration Portal</p>
        </div>
        
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#0B2E59', fontWeight: '600' }}>Email</label>
            <input 
              type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              placeholder="superadmin@bank.com"
              style={{ 
                width: '100%', 
                padding: '14px', 
                border: '2px solid #e0e0e0', 
                borderRadius: '10px', 
                fontSize: '16px',
                outline: 'none'
              }} 
              required 
            />
          </div>

          <div style={{ marginBottom: '25px' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#0B2E59', fontWeight: '600' }}>Password</label>
            <input 
              type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              placeholder="Enter your password"
              style={{ 
                width: '100%', 
                padding: '14px', 
                border: '2px solid #e0e0e0', 
                borderRadius: '10px', 
                fontSize: '16px',
                outline: 'none'
              }} 
              required 
            />
          </div>

          {error && (
            <div style={{ 
              background: '#FFEBEE', 
              color: '#D71920', 
              padding: '12px', 
              borderRadius: '10px', 
              marginBottom: '20px', 
              textAlign: 'center',
              borderLeft: '4px solid #D71920'
            }}>
              {error}
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading} 
            style={{ 
              width: '100%', 
              padding: '15px', 
              background: '#D71920', 
              color: 'white', 
              border: 'none', 
              borderRadius: '10px', 
              fontSize: '16px', 
              fontWeight: 'bold', 
              cursor: loading ? 'not-allowed' : 'pointer', 
              opacity: loading ? 0.7 : 1,
              transition: 'all 0.3s'
            }}
          >
            {loading ? 'LOGGING IN...' : 'LOGIN'}
          </button>
        </form>

        <div style={{ 
          marginTop: '30px', 
          padding: '15px', 
          background: '#F5F5F5', 
          borderRadius: '10px', 
          textAlign: 'center',
          fontSize: '12px'
        }}>
          <p style={{ fontWeight: 'bold', marginBottom: '5px', color: '#0B2E59' }}>🔐 Super Admin Credentials:</p>
          <p style={{ fontFamily: 'monospace' }}>superadmin@bank.com / superadmin123</p>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminLogin;