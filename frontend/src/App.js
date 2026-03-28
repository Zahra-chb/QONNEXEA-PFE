// frontend/src/App.js

import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

import Tablet from './pages/Tablet';
import Qonnexea from './pages/Qonnexea';
import QrScanResult from './pages/QrScanResult';
import CreateTicket from './pages/CreateTicket';
import QueuePage from './pages/QueuePage';
import TrackQueue from './pages/TrackQueue';
import Satisfaction from './pages/Satisfaction';
import FAQ from './pages/FAQ';
import SupportChat from './pages/SupportChat';
import PhysicalTicketDisplay from './pages/PhysicalTicketDisplay';
import EmployeeLogin from './pages/EmployeeLogin';
import EmployeeDashboard from './pages/EmployeeDashboard';
import CounterAdminDashboard from './pages/CounterAdminDashboard';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import VipLogin from './pages/VipLogin';
import VipDashboard from './pages/VipDashboard';
import AdminLogin from './pages/AdminLogin';
import SuperAdminLogin from './pages/SuperAdminLogin';

import './App.css';

function App() {
  const [vipUser, setVipUser] = useState(null);
  const [employeeUser, setEmployeeUser] = useState(null);
  const [adminUser, setAdminUser] = useState(null);

  // Session restoration
  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        
        if (user.is_vip || user.role === 'vip_client' || (user.role === 'client' && user.is_vip)) {
          setVipUser(user);
        } else if (user.role === 'employee') {
          setEmployeeUser(user);
        } else if (user.role === 'admin' || user.role === 'super_admin') {
          setAdminUser(user);
        }
      } catch (e) {
        console.error('Error parsing user:', e);
      }
    }
  }, []);

  return (
    <Router>
      <div className="App">
        <Routes>
          {/* ===== PAGES PUBLIQUES ===== */}
          <Route path="/" element={<Tablet />} />
          <Route path="/tablet" element={<Tablet />} />
          <Route path="/physical-ticket" element={<PhysicalTicketDisplay />} />
          <Route path="/qonnexea" element={<Qonnexea />} />
          <Route path="/create-ticket" element={<CreateTicket />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/support" element={<SupportChat />} />

          {/* ===== SUIVI DES TICKETS ===== */}
          <Route path="/queue" element={<QueuePage />} />
          <Route path="/track-queue" element={<TrackQueue />} />
          <Route path="/track-queue/:ticketId" element={<TrackQueue />} />

          {/* ===== SATISFACTION ===== */}
          <Route path="/satisfaction" element={<Satisfaction />} />
          <Route path="/satisfaction/:ticketId" element={<Satisfaction />} />

          {/* ===== EMPLOYÉ ===== */}
          <Route path="/employee-login" element={<EmployeeLogin />} />
          <Route
            path="/employee"
            element={
              employeeUser ? (
                <EmployeeDashboard
                  employee={employeeUser}
                  onLogout={() => {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    setEmployeeUser(null);
                  }}
                />
              ) : (
                <EmployeeLogin onLogin={(emp) => setEmployeeUser(emp)} />
              )
            }
          />

          {/* ===== VIP ===== */}
          <Route path="/vip-login" element={<VipLogin />} />
          <Route
            path="/vip"
            element={
              vipUser ? (
                <VipDashboard
                  user={vipUser}
                  onLogout={() => {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    setVipUser(null);
                  }}
                />
              ) : (
                <VipLogin onLogin={(user) => setVipUser(user)} />
              )
            }
          />

          {/* ===== ADMIN (Counter Admin) ===== */}
          <Route path="/admin-login" element={<AdminLogin />} />
          <Route
            path="/admin"
            element={
              adminUser ? (
                <CounterAdminDashboard
                  admin={adminUser}
                  onLogout={() => {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    setAdminUser(null);
                  }}
                />
              ) : (
                <AdminLogin onLogin={(user) => setAdminUser(user)} />
              )
            }
          />

          {/* ===== COUNTER ADMIN DASHBOARD ===== */}
          <Route
            path="/counter-admin"
            element={
              adminUser ? (
                <CounterAdminDashboard
                  admin={adminUser}
                  onLogout={() => {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    setAdminUser(null);
                  }}
                />
              ) : (
                <AdminLogin onLogin={(user) => setAdminUser(user)} />
              )
            }
          />

          {/* ===== SUPER ADMIN ===== */}
          <Route path="/superadmin-login" element={<SuperAdminLogin />} />
          <Route
            path="/superadmin"
            element={
              <SuperAdminDashboard
                admin={{ first_name: 'Super', last_name: 'Admin' }}
                onLogout={() => {
                  localStorage.removeItem('token');
                  localStorage.removeItem('user');
                  window.location.href = '/';
                }}
              />
            }
          />
          
          {/* 404 Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;