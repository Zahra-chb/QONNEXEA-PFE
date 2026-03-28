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
  const [superAdminUser, setSuperAdminUser] = useState(null);

<<<<<<< HEAD
  // Restore session on refresh
  useEffect(() => {
    console.log('🔍 Checking localStorage...');
=======
  // Session restoration
  useEffect(() => {
>>>>>>> 1efd7fa28e59b2c9a49b587bae2ad8f9fdf5d959
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
<<<<<<< HEAD
        console.log('👤 User found:', user);
        
        // Super Admin has priority
        if (user.role === 'super_admin') {
          console.log('✅ Super Admin detected');
          setSuperAdminUser(user);
        }
        // Admin or counter_admin
        else if (user.role === 'admin' || user.role === 'counter_admin') {
          console.log('✅ Admin detected');
=======
        
        if (user.is_vip || user.role === 'vip_client' || (user.role === 'client' && user.is_vip)) {
          setVipUser(user);
        } else if (user.role === 'employee') {
          setEmployeeUser(user);
        } else if (user.role === 'admin' || user.role === 'super_admin') {
>>>>>>> 1efd7fa28e59b2c9a49b587bae2ad8f9fdf5d959
          setAdminUser(user);
        }
        // Employee
        else if (user.role === 'employee') {
          console.log('✅ Employee detected');
          setEmployeeUser(user);
        }
        // VIP Client
        else if (user.is_vip || user.role === 'vip_client' || (user.role === 'client' && user.is_vip === true)) {
          console.log('✅ VIP Client detected');
          setVipUser(user);
        }
        // Regular client - redirect to tablet
        else {
          console.log('👤 Regular client');
        }
      } catch (e) {
<<<<<<< HEAD
        console.error('❌ Error parsing user:', e);
=======
        console.error('Error parsing user:', e);
>>>>>>> 1efd7fa28e59b2c9a49b587bae2ad8f9fdf5d959
      }
    }
  }, []);

  // Handle logout for all roles
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setVipUser(null);
    setEmployeeUser(null);
    setAdminUser(null);
    setSuperAdminUser(null);
  };

  return (
    <Router>
      <div className="App">
        <Routes>
<<<<<<< HEAD

          {/* ===== PUBLIC PAGES ===== */}
=======
          {/* ===== PAGES PUBLIQUES ===== */}
>>>>>>> 1efd7fa28e59b2c9a49b587bae2ad8f9fdf5d959
          <Route path="/" element={<Tablet />} />
          <Route path="/tablet" element={<Tablet />} />
          <Route path="/physical-ticket" element={<PhysicalTicketDisplay />} />
          <Route path="/qonnexea" element={<Qonnexea />} />
          <Route path="/create-ticket" element={<CreateTicket />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/support" element={<SupportChat />} />

<<<<<<< HEAD
          {/* ===== TICKET TRACKING ===== */}
          <Route path="/queue" element={<QueuePage />} />
          <Route path="/track-queue" element={<TrackQueue />} />
=======
          {/* ===== SUIVI DES TICKETS ===== */}
          <Route path="/queue" element={<QueuePage />} />
          <Route path="/track-queue" element={<TrackQueue />} />
          <Route path="/track-queue/:ticketId" element={<TrackQueue />} />
>>>>>>> 1efd7fa28e59b2c9a49b587bae2ad8f9fdf5d959

          {/* ===== SATISFACTION ===== */}
          <Route path="/satisfaction" element={<Satisfaction />} />
          <Route path="/satisfaction/:ticketId" element={<Satisfaction />} />

          {/* ===== EMPLOYEE ===== */}
          <Route path="/employee-login" element={<EmployeeLogin />} />
          <Route
            path="/employee"
            element={
              employeeUser ? (
                <EmployeeDashboard
                  employee={employeeUser}
                  onLogout={handleLogout}
                />
              ) : (
                <EmployeeLogin onLogin={(emp) => setEmployeeUser(emp)} />
              )
            }
          />

<<<<<<< HEAD
          {/* ===== VIP CLIENT ===== */}
=======
          {/* ===== VIP ===== */}
          <Route path="/vip-login" element={<VipLogin />} />
>>>>>>> 1efd7fa28e59b2c9a49b587bae2ad8f9fdf5d959
          <Route
            path="/vip"
            element={
              vipUser ? (
                <VipDashboard
                  user={vipUser}
                  onLogout={handleLogout}
                />
              ) : (
                <VipLogin onLogin={(user) => setVipUser(user)} />
              )
            }
          />

<<<<<<< HEAD
          {/* ===== ADMIN (Counter Manager) ===== */}
=======
          {/* ===== ADMIN (Counter Admin) ===== */}
          <Route path="/admin-login" element={<AdminLogin />} />
>>>>>>> 1efd7fa28e59b2c9a49b587bae2ad8f9fdf5d959
          <Route
            path="/admin"
            element={
              adminUser ? (
                <CounterAdminDashboard
                  admin={adminUser}
                  onLogout={handleLogout}
                />
              ) : superAdminUser ? (
                <Navigate to="/superadmin" replace />
              ) : (
                <AdminLogin onLogin={(user) => {
                  if (user.role === 'super_admin') {
                    setSuperAdminUser(user);
                  } else {
                    setAdminUser(user);
                  }
                }} />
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
<<<<<<< HEAD
              superAdminUser ? (
                <SuperAdminDashboard
                  admin={superAdminUser}
                  onLogout={handleLogout}
                />
              ) : adminUser ? (
                <Navigate to="/admin" replace />
              ) : (
                <SuperAdminLogin onLogin={(user) => setSuperAdminUser(user)} />
              )
=======
              <SuperAdminDashboard
                admin={{ first_name: 'Super', last_name: 'Admin' }}
                onLogout={() => {
                  localStorage.removeItem('token');
                  localStorage.removeItem('user');
                  window.location.href = '/';
                }}
              />
>>>>>>> 1efd7fa28e59b2c9a49b587bae2ad8f9fdf5d959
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