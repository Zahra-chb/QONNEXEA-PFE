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
import VIPAppointments from './common/VIPAppointments';
import VIPNotifications from './common/VIPNotifications';

import './App.css';

function App() {
  const [vipUser, setVipUser] = useState(null);
  const [employeeUser, setEmployeeUser] = useState(null);
  const [adminUser, setAdminUser] = useState(null);
  const [superAdminUser, setSuperAdminUser] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [authLoading, setAuthLoading] = useState(true);  // ✅ AJOUT 1

  // Session restoration
  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        console.log('🔄 Session restored:', user.email, 'role:', user.role);
        
        if (user.role === 'super_admin') {
          setSuperAdminUser(user);
        } else if (user.role === 'admin' || user.role === 'counter_admin') {
          setAdminUser(user);
        } else if (user.role === 'employee') {
          setEmployeeUser(user);
        } else if (user.is_vip || user.role === 'vip_client') {
          setVipUser(user);
        }
      } catch (e) {
        console.error('Error:', e);
      }
    }
    setAuthLoading(false);  // ✅ AJOUT 2 - Fin du chargement
  }, []);

  useEffect(() => {
    const handleStorageChange = () => {
      const token = localStorage.getItem('token');
      const userStr = localStorage.getItem('user');
      
      if (!token || !userStr) {
        setAdminUser(null);
        setSuperAdminUser(null);
        setEmployeeUser(null);
        setVipUser(null);
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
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

  // Listen for route changes
  useEffect(() => {
    const handleRouteChange = () => {
      setRefreshKey(prev => prev + 1);
    };
    window.addEventListener('popstate', handleRouteChange);
    return () => window.removeEventListener('popstate', handleRouteChange);
  }, []);

  return (
    <Router>
      <div className="App" key={refreshKey}>
        <Routes>
          {/* ===== PUBLIC PAGES ===== */}
          <Route path="/" element={<Tablet />} />
          <Route path="/tablet" element={<Tablet />} />
          <Route path="/physical-ticket" element={<PhysicalTicketDisplay />} />
          <Route path="/qonnexea" element={<Qonnexea />} />
          <Route path="/qr-scan" element={<QrScanResult />} />
          <Route path="/create-ticket" element={<CreateTicket />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/support" element={<SupportChat />} />
          <Route path="/support-chat" element={<SupportChat />} />

          {/* ===== TICKET TRACKING ===== */}
          <Route path="/queue" element={<QueuePage />} />
          <Route path="/track-queue/:ticketId" element={<QueuePage />} />
          <Route path="/track-queue" element={<TrackQueue />} />
          <Route path="/track-queue/:ticketId" element={<TrackQueue />} />

          {/* ===== SATISFACTION ===== */}
          <Route path="/satisfaction" element={<Satisfaction />} />
          <Route path="/satisfaction/:ticketId" element={<Satisfaction />} />

          {/* ===== EMPLOYEE ===== */}
          <Route path="/employee-login" element={<EmployeeLogin />} />
          <Route
            path="/employee"
            element={
              !authLoading && employeeUser ? (
                <EmployeeDashboard
                  employee={employeeUser}
                  onLogout={handleLogout}
                />
              ) : (
                !authLoading && <EmployeeLogin onLogin={(emp) => setEmployeeUser(emp)} />
              )
            }
          />

          {/* ===== VIP ===== */}
          <Route path="/vip-login" element={<VipLogin />} />
          <Route
            path="/vip"
            element={
              !authLoading && vipUser ? (
                <VipDashboard
                  user={vipUser}
                  onLogout={handleLogout}
                />
              ) : (
                !authLoading && <VipLogin onLogin={(user) => setVipUser(user)} />
              )
            }
          />

          {/* ===== ADMIN (Counter Manager) ===== */}
          <Route path="/admin-login" element={<AdminLogin onLogin={(user) => setAdminUser(user)} />} />  {/* ✅ AJOUT 3 - onLogin */}
          <Route
            path="/admin"
            element={
              !authLoading ? (
                adminUser ? (
                  <CounterAdminDashboard
                    admin={adminUser}
                    onLogout={handleLogout}
                  />
                ) : (
                  <Navigate to="/admin-login" replace />
                )
              ) : null
            }
          />

          {/* ===== SUPER ADMIN ===== */}
          <Route path="/super-admin-login" element={<SuperAdminLogin onLogin={(user) => setSuperAdminUser(user)} />} />  {/* ✅ AJOUT 4 - onLogin */}
          <Route
            path="/superadmin"
            element={
              !authLoading ? (
                superAdminUser ? (
                  <SuperAdminDashboard
                    admin={superAdminUser}
                    onLogout={handleLogout}
                  />
                ) : (
                  <Navigate to="/super-admin-login" replace />
                )
              ) : null
            }
          />

          {/* ===== COUNTER ADMIN DASHBOARD (alias) ===== */}
          <Route
            path="/counter-admin"
            element={
              !authLoading ? (
                adminUser ? (
                  <CounterAdminDashboard
                    admin={adminUser}
                    onLogout={handleLogout}
                  />
                ) : (
                  <AdminLogin onLogin={(user) => setAdminUser(user)} />
                )
              ) : null
            }
          />

          {/* ===== NEW VIP APPOINTMENT ROUTES ===== */}
          <Route path="/admin/vip-appointments" element={<VIPAppointments />} />
          <Route path="/vip/notifications" element={<VIPNotifications />} />
          
          {/* 404 Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;