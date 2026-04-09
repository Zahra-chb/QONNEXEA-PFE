// frontend/src/pages/SuperAdminLogin.jsx

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '../config';

const SuperAdminLogin = ({ onLogin }) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('superadmin@bank.com');
  const [password, setPassword] = useState('superadmin123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      console.log('🔐 Logging in with:', email);
      console.log('📍 API URL:', `${API_URL}/api/auth/login`);
      
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();
      console.log('📥 Login response:', data);
      
      if (data.success) {
        const user = data.user;
        
        // Only allow super_admin role
        if (user.role !== 'super_admin') {
          setError('This account does not have Super Admin privileges. Please use the correct login page.');
          setLoading(false);
          return;
        }
        
        // Save to localStorage
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(user));
        
        // Call onLogin callback if provided
        if (onLogin) {
          onLogin(user);
        }
        
        // Use navigate instead of window.location for better SPA behavior
        console.log('🚀 Redirecting to /superadmin');
        navigate('/superadmin');
      } else {
        setError(data.error || 'Invalid email or password');
        setLoading(false);
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('Login failed. Please make sure the backend is running on port 5000');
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
              textAlign: 'center'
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
              opacity: loading ? 0.7 : 1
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
          <p style={{ fontWeight: 'bold', marginBottom: '5px', color: '#0B2E59' }}>🔐 Super Admin Access Only:</p>
          <p style={{ fontFamily: 'monospace' }}>superadmin@bank.com / superadmin123</p>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminLogin;