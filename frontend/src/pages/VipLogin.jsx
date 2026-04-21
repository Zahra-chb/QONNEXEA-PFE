// frontend/src/pages/VipLogin.jsx

import React, { useState } from 'react';
import authService from '../services/authService';
import agbLogo from '../assets/AGBLOGO.png';
import './VipLogin.css';

const VipLogin = ({ onLogin }) => {
  const [email, setEmail] = useState('vip1@agb.dz');
  const [password, setPassword] = useState('1234');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await authService.login(email, password);
      
      if (response.success) {
        const user = response.user;
        
        if (user.is_vip || user.role === 'vip_client' || (user.role === 'client' && user.is_vip == 1)) {
          localStorage.setItem('token', response.token);
          localStorage.setItem('user', JSON.stringify(user));
          
          if (onLogin) {
            onLogin(user);
          }
          
          window.location.href = '/vip';
        } else {
          setError('This account does not have VIP privileges');
          setLoading(false);
        }
      } else {
        setError(response.error || 'Invalid email or password');
        setLoading(false);
      }
    } catch (err) {
      console.error('❌ Login error:', err);
      setError('Login failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="login-container vip-login-container">
      <div className="login-box">
        <div className="login-header">
          <img src={agbLogo} alt="AGB" className="login-logo-img" />
          <h2>QONNEXA</h2>
          <p>VIP ACCESS</p>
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
                placeholder="vip1@agb.dz"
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
          <p>VIP Access Only:</p>
          <p>vip1@agb.dz / 1234</p>
        </div>
      </div>
    </div>
  );
};

export default VipLogin;