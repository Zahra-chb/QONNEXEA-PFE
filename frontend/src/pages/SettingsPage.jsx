// frontend/src/pages/SettingsPage.jsx

import React, { useState } from 'react';

const colors = {
  primary: '#2E86C1',
  primaryLight: '#5DADE2',
  success: '#28A745',
  warning: '#FFC107',
  danger: '#DC3545',
  dark: '#2C3E50',
  gray: '#F5F7FA',
  white: '#FFFFFF',
  border: '#E9ECEF',
  textMuted: '#6C757D'
};

const SettingsPage = () => {
  const [activeSection, setActiveSection] = useState('general');

  // General Settings
  const [generalSettings, setGeneralSettings] = useState({
    appName: 'QONNEXA',
    companyName: 'AGB Bank',
    supportEmail: 'support@agb.dz',
    supportPhone: '1530',
    timezone: 'Africa/Algiers',
    language: 'en'
  });

  // Queue Settings
  const [queueSettings, setQueueSettings] = useState({
    defaultWaitTime: 15,
    maxWaitingLimit: 50,
    ticketExpirationHours: 24,
    autoMissedMinutes: 5,
    maxTicketsPerDay: 200
  });

  // Working Hours
  const [workingHours, setWorkingHours] = useState({
    monday: { open: '08:00', close: '17:00', enabled: true },
    tuesday: { open: '08:00', close: '17:00', enabled: true },
    wednesday: { open: '08:00', close: '17:00', enabled: true },
    thursday: { open: '08:00', close: '17:00', enabled: true },
    friday: { open: '08:00', close: '16:00', enabled: true },
    saturday: { open: '09:00', close: '13:00', enabled: false },
    sunday: { open: '09:00', close: '13:00', enabled: false }
  });

  // Ticket Numbering
  const [ticketNumbering, setTicketNumbering] = useState({
    prefixes: { 
      A: 'Account Opening', 
      W: 'Withdrawal', 
      D: 'Deposit', 
      L: 'Loan', 
      C: 'Complaint', 
      XCH: 'Currency Exchange' 
    },
    resetFrequency: 'daily',
    paddingLength: 3
  });

  const sections = [
    { id: 'general', label: 'General', icon: '⚙️' },
    { id: 'queue', label: 'Queue', icon: '🎫' },
    { id: 'workingHours', label: 'Working Hours', icon: '⏰' },
    { id: 'ticketNumbering', label: 'Ticket Numbering', icon: '#️⃣' }
  ];

  const renderGeneralSettings = () => (
    <div style={{ background: colors.white, borderRadius: '20px', padding: '24px', border: `1px solid ${colors.border}` }}>
      <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, marginBottom: '20px' }}>General Settings</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: colors.textMuted, marginBottom: '5px' }}>App Name</label>
          <input type="text" value={generalSettings.appName} onChange={(e) => setGeneralSettings({...generalSettings, appName: e.target.value})} style={{ width: '100%', padding: '10px', border: `1px solid ${colors.border}`, borderRadius: '8px', background: colors.gray }} disabled />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: colors.textMuted, marginBottom: '5px' }}>Company Name</label>
          <input type="text" value={generalSettings.companyName} onChange={(e) => setGeneralSettings({...generalSettings, companyName: e.target.value})} style={{ width: '100%', padding: '10px', border: `1px solid ${colors.border}`, borderRadius: '8px', background: colors.gray }} disabled />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: colors.textMuted, marginBottom: '5px' }}>Support Email</label>
          <input type="email" value={generalSettings.supportEmail} onChange={(e) => setGeneralSettings({...generalSettings, supportEmail: e.target.value})} style={{ width: '100%', padding: '10px', border: `1px solid ${colors.border}`, borderRadius: '8px' }} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: colors.textMuted, marginBottom: '5px' }}>Support Phone</label>
          <input type="text" value={generalSettings.supportPhone} onChange={(e) => setGeneralSettings({...generalSettings, supportPhone: e.target.value})} style={{ width: '100%', padding: '10px', border: `1px solid ${colors.border}`, borderRadius: '8px' }} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: colors.textMuted, marginBottom: '5px' }}>Timezone</label>
          <select value={generalSettings.timezone} onChange={(e) => setGeneralSettings({...generalSettings, timezone: e.target.value})} style={{ width: '100%', padding: '10px', border: `1px solid ${colors.border}`, borderRadius: '8px' }}>
            <option value="Africa/Algiers">Africa/Algiers</option>
            <option value="Europe/Paris">Europe/Paris</option>
            <option value="UTC">UTC</option>
          </select>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: colors.textMuted, marginBottom: '5px' }}>Language</label>
          <select value={generalSettings.language} onChange={(e) => setGeneralSettings({...generalSettings, language: e.target.value})} style={{ width: '100%', padding: '10px', border: `1px solid ${colors.border}`, borderRadius: '8px' }}>
            <option value="en">English</option>
            <option value="fr">Français</option>
            <option value="ar">العربية</option>
          </select>
        </div>
      </div>
    </div>
  );

  const renderQueueSettings = () => (
    <div style={{ background: colors.white, borderRadius: '20px', padding: '24px', border: `1px solid ${colors.border}` }}>
      <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, marginBottom: '20px' }}>Queue Settings</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: colors.textMuted, marginBottom: '5px' }}>Default Wait Time (minutes)</label>
          <input type="number" value={queueSettings.defaultWaitTime} onChange={(e) => setQueueSettings({...queueSettings, defaultWaitTime: parseInt(e.target.value)})} style={{ width: '100%', padding: '10px', border: `1px solid ${colors.border}`, borderRadius: '8px' }} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: colors.textMuted, marginBottom: '5px' }}>Max Waiting Limit (tickets)</label>
          <input type="number" value={queueSettings.maxWaitingLimit} onChange={(e) => setQueueSettings({...queueSettings, maxWaitingLimit: parseInt(e.target.value)})} style={{ width: '100%', padding: '10px', border: `1px solid ${colors.border}`, borderRadius: '8px' }} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: colors.textMuted, marginBottom: '5px' }}>Ticket Expiration (hours)</label>
          <input type="number" value={queueSettings.ticketExpirationHours} onChange={(e) => setQueueSettings({...queueSettings, ticketExpirationHours: parseInt(e.target.value)})} style={{ width: '100%', padding: '10px', border: `1px solid ${colors.border}`, borderRadius: '8px' }} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: colors.textMuted, marginBottom: '5px' }}>Auto Missed (minutes)</label>
          <input type="number" value={queueSettings.autoMissedMinutes} onChange={(e) => setQueueSettings({...queueSettings, autoMissedMinutes: parseInt(e.target.value)})} style={{ width: '100%', padding: '10px', border: `1px solid ${colors.border}`, borderRadius: '8px' }} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: colors.textMuted, marginBottom: '5px' }}>Max Tickets Per Day</label>
          <input type="number" value={queueSettings.maxTicketsPerDay} onChange={(e) => setQueueSettings({...queueSettings, maxTicketsPerDay: parseInt(e.target.value)})} style={{ width: '100%', padding: '10px', border: `1px solid ${colors.border}`, borderRadius: '8px' }} />
        </div>
      </div>
    </div>
  );

  const renderWorkingHours = () => (
    <div style={{ background: colors.white, borderRadius: '20px', padding: '24px', border: `1px solid ${colors.border}` }}>
      <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, marginBottom: '20px' }}>Working Hours</h3>
      {Object.entries(workingHours).map(([day, hours]) => (
        <div key={day} style={{ display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '15px', padding: '10px', background: colors.gray, borderRadius: '10px' }}>
          <div style={{ width: '100px', fontWeight: '600', textTransform: 'capitalize' }}>{day}</div>
          <input type="checkbox" checked={hours.enabled} onChange={(e) => setWorkingHours({...workingHours, [day]: {...hours, enabled: e.target.checked}})} />
          <input type="time" value={hours.open} disabled={!hours.enabled} onChange={(e) => setWorkingHours({...workingHours, [day]: {...hours, open: e.target.value}})} style={{ padding: '8px', borderRadius: '8px', border: `1px solid ${colors.border}` }} />
          <span>to</span>
          <input type="time" value={hours.close} disabled={!hours.enabled} onChange={(e) => setWorkingHours({...workingHours, [day]: {...hours, close: e.target.value}})} style={{ padding: '8px', borderRadius: '8px', border: `1px solid ${colors.border}` }} />
        </div>
      ))}
    </div>
  );

  const renderTicketNumbering = () => (
    <div style={{ background: colors.white, borderRadius: '20px', padding: '24px', border: `1px solid ${colors.border}` }}>
      <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, marginBottom: '20px' }}>Ticket Numbering</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '20px', marginBottom: '20px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: colors.textMuted, marginBottom: '5px' }}>Reset Frequency</label>
          <select value={ticketNumbering.resetFrequency} onChange={(e) => setTicketNumbering({...ticketNumbering, resetFrequency: e.target.value})} style={{ width: '100%', padding: '10px', border: `1px solid ${colors.border}`, borderRadius: '8px' }}>
            <option value="daily">Daily</option>
            <option value="monthly">Monthly</option>
            <option value="never">Never</option>
          </select>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: '13px', color: colors.textMuted, marginBottom: '5px' }}>Number Padding</label>
          <input type="number" min="1" max="5" value={ticketNumbering.paddingLength} onChange={(e) => setTicketNumbering({...ticketNumbering, paddingLength: parseInt(e.target.value)})} style={{ width: '100%', padding: '10px', border: `1px solid ${colors.border}`, borderRadius: '8px' }} />
        </div>
      </div>
      <h4 style={{ fontSize: '14px', marginBottom: '10px' }}>Service Prefixes</h4>
      {Object.entries(ticketNumbering.prefixes).map(([code, name]) => (
        <div key={code} style={{ display: 'flex', gap: '10px', marginBottom: '8px' }}>
          <div style={{ width: '60px', fontWeight: '600' }}>{code}</div>
          <input type="text" value={name} onChange={(e) => setTicketNumbering({...ticketNumbering, prefixes: {...ticketNumbering.prefixes, [code]: e.target.value}})} style={{ flex: 1, padding: '8px', border: `1px solid ${colors.border}`, borderRadius: '8px' }} />
        </div>
      ))}
    </div>
  );

  const renderContent = () => {
    switch(activeSection) {
      case 'general': return renderGeneralSettings();
      case 'queue': return renderQueueSettings();
      case 'workingHours': return renderWorkingHours();
      case 'ticketNumbering': return renderTicketNumbering();
      default: return renderGeneralSettings();
    }
  };

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '24px', fontWeight: '600', color: colors.dark, marginBottom: '24px' }}>Settings</h1>

      {/* Sections Navigation */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '24px', borderBottom: `1px solid ${colors.border}`, paddingBottom: '15px' }}>
        {sections.map(section => (
          <button
            key={section.id}
            onClick={() => setActiveSection(section.id)}
            style={{
              padding: '10px 20px',
              background: activeSection === section.id ? colors.primary : 'transparent',
              color: activeSection === section.id ? 'white' : colors.dark,
              border: activeSection === section.id ? 'none' : `1px solid ${colors.border}`,
              borderRadius: '30px',
              cursor: 'pointer',
              fontSize: '14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <span>{section.icon}</span>
            <span>{section.label}</span>
          </button>
        ))}
      </div>

      {/* Content */}
      {renderContent()}
    </div>
  );
};

export default SettingsPage;