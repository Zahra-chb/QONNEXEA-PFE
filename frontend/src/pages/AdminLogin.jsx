// frontend/src/pages/AdminLogin.jsx

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

// Helper for backend URL
const getBackendUrl = () => {
  const hostname = window.location.hostname;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:5000';
  }
  return `http://${hostname}:5000`;
};

const AdminLogin = ({ onLogin }) => {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
  e.preventDefault();
  setLoading(true);
  setError('');

  try {
    // Build email from username
    const email = username.includes('@') ? username : `${username}@bank.com`;
    
    // Get backend URL
    const hostname = window.location.hostname;
    const backendUrl = hostname === 'localhost' || hostname === '127.0.0.1' 
      ? 'http://localhost:5000' 
      : `http://${hostname}:5000`;
    
    const loginUrl = `${backendUrl}/api/auth/login`;
    
    // Debug logs
    console.log('📍 Current hostname:', hostname);
    console.log('🔧 Backend URL:', backendUrl);
    console.log('📡 Login URL:', loginUrl);
    console.log('📧 Email:', email);
    
    const response = await fetch(loginUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();
    console.log('📥 Login response:', data);
    
    if (data.success) {
      const user = data.user;
      
      // Check if user is admin (NOT super_admin)
      if (user.role === 'admin' || user.role === 'counter_admin') {
        
        // Save to localStorage
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(user));
        
        // Call the onLogin callback
        if (onLogin) onLogin(user);
        
        // Redirect to /admin
        navigate('/admin');
        
      } else if (user.role === 'super_admin') {
        setError('This is a Super Admin account. Please use Super Admin login page.');
      } else {
        setError('This account does not have admin privileges');
      }
    } else {
      setError(data.error || 'Invalid username or password');
    }
  } catch (err) {
    console.error('❌ Login error:', err);
    setError('Login failed. Please try again.');
  } finally {
    setLoading(false);
  }
};

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'linear-gradient(135deg, #0B2E59 0%, #1E5AA8 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      fontFamily: 'Arial, sans-serif'
    }}>
      
      <div style={{ 
        background: 'white', 
        borderRadius: '15px',
        padding: '40px',
        width: '100%',
        maxWidth: '400px',
        boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
      }}>
        
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <h1 style={{ 
            fontSize: '48px', 
            fontWeight: 'bold', 
            color: '#0B2E59', 
            marginBottom: '5px',
            letterSpacing: '2px'
          }}>
            AGB
          </h1>
          <p style={{ color: '#666', fontSize: '14px' }}>Administration Portal</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ 
              display: 'block', 
              marginBottom: '8px', 
              color: '#333',
              fontSize: '14px',
              fontWeight: 'bold'
            }}>
              Username
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 15px',
                border: '2px solid #E0E0E0',
                borderRadius: '8px',
                fontSize: '16px',
                outline: 'none'
              }}
              placeholder="Enter your username"
              required
            />
          </div>

          <div style={{ marginBottom: '25px' }}>
            <label style={{ 
              display: 'block', 
              marginBottom: '8px', 
              color: '#333',
              fontSize: '14px',
              fontWeight: 'bold'
            }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 15px',
                border: '2px solid #E0E0E0',
                borderRadius: '8px',
                fontSize: '16px',
                outline: 'none'
              }}
              placeholder="Enter your password"
              required
            />
          </div>

          {error && (
            <div style={{ 
              background: '#FFEBEE', 
              color: '#D71920', 
              padding: '12px', 
              borderRadius: '8px',
              marginBottom: '20px',
              fontSize: '14px',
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
              background: '#D71920',
              color: 'white',
              border: 'none',
              padding: '15px',
              borderRadius: '8px',
              fontSize: '18px',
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
          borderRadius: '8px',
          fontSize: '12px',
          color: '#666'
        }}>
          <p style={{ fontWeight: 'bold', marginBottom: '8px' }}>Test Accounts:</p>
          <div>admin@bank.com / admin123 → Admin Dashboard</div>
          <div style={{ marginTop: '5px' }}>super@bank.com / superadmin123 → Super Admin Login (different page)</div>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;