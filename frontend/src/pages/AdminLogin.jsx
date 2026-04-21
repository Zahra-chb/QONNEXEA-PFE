// frontend/src/pages/AdminLogin.jsx

import React, { useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_URL } from '../config';
import agbLogo from '../assets/AGBLOGO.png'; // Use the same logo
import './AdminLogin.css';  
const AdminLogin = ({ onLogin }) => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isSubmitting = useRef(false);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    
    if (isSubmitting.current) return;
    
    if (!email || !password) {
      setError('Please enter email and password');
      return;
    }
    
    setLoading(true);
    setError('');
    isSubmitting.current = true;

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password })
      });

      const data = await response.json();
      
      if (data.success) {
        const user = data.user;
        
        if (user.role !== 'admin' && user.role !== 'counter_admin') {
          setError('This account does not have admin privileges');
          setLoading(false);
          isSubmitting.current = false;
          return;
        }
        
        localStorage.clear();
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(user));
        
        if (onLogin) onLogin(user);
        navigate('/admin');
      } else {
        setError(data.error || 'Invalid email or password');
        setLoading(false);
        isSubmitting.current = false;
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('Login failed. Please make sure backend is running');
      setLoading(false);
      isSubmitting.current = false;
    }
  }, [email, password, navigate, onLogin]);

  return (
    <div className="login-container admin-login-container">
      <div className="login-box">
        <div className="login-header">
          <img src={agbLogo} alt="AGB" className="login-logo-img" />
          <h2>QONNEXA</h2>
          <p>ADMIN PORTAL</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <div className="input-wrapper">
              <span className="input-icon">📧</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@bank.com"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Password</label>
            <div className="input-wrapper">
              <span className="input-icon">🔒</span>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
              <button 
                type="button" 
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? '👁️' : '👁️‍🗨️'}
              </button>
            </div>
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" disabled={loading}>
            {loading ? 'LOGGING IN...' : 'LOGIN'}
          </button>
        </form>

        <div className="login-footer">
          <p>Admin Access:</p>
          <p>admin@bank.com / admin123</p>
          <p>counteradmin@bank.com / counter123</p>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;