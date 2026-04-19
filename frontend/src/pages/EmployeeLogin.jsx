// frontend/src/pages/EmployeeLogin.jsx
import React, { useState } from 'react';
import authService from '../services/authService';
import './EmployeeLogin.css';

const EmployeeLogin = ({ onLogin }) => {
  const [email, setEmail] = useState('employee@bank.com');
  const [password, setPassword] = useState('employee123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    console.log('📤 Login attempt for:', email);
    
    try {
      const response = await authService.login(email, password);
      console.log('📥 Login response:', response);
      
      if (response.success) {
        console.log('✅ Login successful! User:', response.user);
        
        if (onLogin) {
          onLogin(response.user);
        }
        
        if (response.user.role === 'employee') {
          window.location.href = '/employee';
        } else if (response.user.role === 'admin' || response.user.role === 'super_admin') {
          window.location.href = '/admin';
        } else if (response.user.is_vip) {
          window.location.href = '/vip';
        } else {
          window.location.href = '/';
        }
      } else {
        setError(response.error || 'Invalid email or password');
        setLoading(false);
      }
    } catch (err) {
      console.error('❌ Login exception:', err);
      setError('Cannot connect to server. Make sure backend is running.');
      setLoading(false);
    }
  };

  return (
    <div className="login-container employee-login-container">
      <div className="login-box">
        <div className="login-header">
          <h1>AGB</h1>
          <h2>QONNEXA</h2>
          <p>EMPLOYEE PORTAL</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <div className="input-wrapper">
              <span className="input-icon">👤</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="employee@bank.com"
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
                placeholder="••••••••"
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
          <p>Demo credentials:</p>
          <p>employee@bank.com / employee123</p>
        </div>
      </div>
    </div>
  );
};

export default EmployeeLogin;