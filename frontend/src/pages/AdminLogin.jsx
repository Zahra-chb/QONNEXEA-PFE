// frontend/src/pages/AdminLogin.jsx

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const AdminLogin = ({ onLogin }) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@bank.com');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const API_URL = 'http://10.197.202.243:5000';
    
    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();
      console.log('Login response:', data);
      
      if (data.success) {
        const user = data.user;
        
        if (user.role === 'admin' || user.role === 'super_admin') {
          localStorage.setItem('token', data.token);
          localStorage.setItem('auth_token', data.token);
          localStorage.setItem('user', JSON.stringify(user));
          
          if (onLogin) onLogin(user);
          
          if (user.role === 'super_admin') {
            navigate('/superadmin');
          } else if (user.role === 'admin') {
            navigate('/counter-admin');
          }
        } else {
          setError('This account does not have admin privileges');
        }
      } else {
        setError(data.error || 'Invalid username or password');
      }
    } catch (err) {
      console.error('Login error:', err);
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
      padding: '20px'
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
          <h1 style={{ fontSize: '48px', fontWeight: 'bold', color: '#0B2E59' }}>AGB</h1>
          <p style={{ color: '#666', fontSize: '14px' }}>Administration des guichets</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#333', fontSize: '14px', fontWeight: 'bold' }}>
              Email
            </label>
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{
                width: '100%',
                padding: '12px 15px',
                border: '2px solid #E0E0E0',
                borderRadius: '8px',
                fontSize: '16px',
                outline: 'none'
              }}
              placeholder="admin@bank.com"
              required
            />
          </div>

          <div style={{ marginBottom: '25px' }}>
            <label style={{ display: 'block', marginBottom: '8px', color: '#333', fontSize: '14px', fontWeight: 'bold' }}>
              Mot de passe
            </label>
            <div style={{ display: 'flex', alignItems: 'center', position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 15px',
                  border: '2px solid #E0E0E0',
                  borderRadius: '8px',
                  fontSize: '16px',
                  outline: 'none',
                  paddingRight: '45px'
                }}
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '18px',
                  padding: '0',
                  color: '#666'
                }}
              >
                {showPassword ? '👁️' : '👁️‍🗨️'}
              </button>
            </div>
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
            {loading ? 'CONNEXION...' : 'SE CONNECTER'}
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
          <p style={{ fontWeight: 'bold', marginBottom: '8px' }}>Comptes de test :</p>
          <div>👑 Super Admin: super@bank.com / superadmin123 → Enterprise Dashboard</div>
          <div style={{ marginTop: '5px' }}>📊 Admin: admin@bank.com / admin123 → Counter Dashboard</div>
          <div style={{ marginTop: '5px' }}>👔 Employee: employee@bank.com / employee123 → Employee Dashboard</div>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;