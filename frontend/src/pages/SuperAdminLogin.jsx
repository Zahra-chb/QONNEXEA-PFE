// frontend/src/pages/SuperAdminLogin.jsx

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const SuperAdminLogin = ({ onLogin }) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

 const handleSubmit = async (e) => {
  e.preventDefault();
  
  // ✅ LOG CLAIR
  console.log('🔐 EMAIL:', email);
  console.log('🔐 PASSWORD:', password);
  console.log('🔐 PASSWORD LENGTH:', password.length);
  
  setLoading(true);
  setError('');

  try {
    const response = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    
    const data = await response.json();
    console.log('📥 Response:', data);
    
    if (data.success && data.token) {
      console.log('✅ User role:', data.user.role);
      localStorage.setItem('auth_token', data.token);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      
      if (onLogin) {
        onLogin(data.user);
      }
      
      navigate('/superadmin');
    } else {
      setError(data.error || 'Invalid email or password');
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
      background: 'linear-gradient(135deg, #0B2E59 0%, #1a1a2e 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      fontFamily: 'Arial, sans-serif'
    }}>
      <div style={{
        background: 'white',
        borderRadius: '20px',
        padding: '50px 40px',
        width: '100%',
        maxWidth: '450px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '6px',
          background: 'linear-gradient(90deg, #D71920, #0B2E59)'
        }}></div>

        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <h1 style={{ fontSize: '48px', color: '#0B2E59', margin: 0, fontWeight: '800', letterSpacing: '2px' }}>
            AGB
          </h1>
          <h2 style={{ fontSize: '24px', color: '#D71920', margin: '5px 0', fontWeight: '600' }}>
            QONNEXA
          </h2>
          <p style={{ color: '#666', fontSize: '16px', marginTop: '15px', padding: '10px', background: '#f5f5f5', borderRadius: '30px', display: 'inline-block' }}>
            👑 SUPER ADMIN PORTAL
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '25px' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#0B2E59', fontWeight: '600', fontSize: '14px', textTransform: 'uppercase' }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                width: '100%',
                padding: '14px 18px',
                border: '2px solid #e0e0e0',
                borderRadius: '10px',
                fontSize: '16px',
                background: '#f8f9fa'
              }}
              placeholder="super@bank.com"
              required
            />
          </div>

          <div style={{ marginBottom: '25px' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#0B2E59', fontWeight: '600', fontSize: '14px', textTransform: 'uppercase' }}>
              Mot de passe
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{
                width: '100%',
                padding: '14px 18px',
                border: '2px solid #e0e0e0',
                borderRadius: '10px',
                fontSize: '16px',
                background: '#f8f9fa'
              }}
              placeholder="••••••••"
              required
            />
          </div>

          {error && (
            <div style={{
              background: '#fee',
              color: '#D71920',
              padding: '12px 16px',
              borderRadius: '10px',
              marginBottom: '20px',
              textAlign: 'center',
              fontSize: '14px',
              fontWeight: '600'
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '16px',
              background: '#D71920',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              fontSize: '16px',
              fontWeight: '700',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1
            }}
          >
            {loading ? 'CONNEXION...' : 'SE CONNECTER'}
          </button>
        </form>

        <div style={{
          marginTop: '30px',
          padding: '20px',
          background: '#f8f9fa',
          borderRadius: '12px',
          textAlign: 'center'
        }}>
          <p style={{ fontWeight: '700', color: '#0B2E59' }}>🔐 Accès Super Admin</p>
          <p style={{ fontFamily: 'monospace', background: 'white', padding: '8px', borderRadius: '6px', border: '1px dashed #0B2E59' }}>
            super@bank.com / superadmin123
          </p>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminLogin;