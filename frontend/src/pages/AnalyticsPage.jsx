// frontend/src/pages/AnalyticsPage.jsx

import React, { useState, useEffect } from 'react';
import { API_URL } from '../config';

const API_BASE = API_URL;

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
  textMuted: '#6C757D',
  purple: '#8E44AD',
  orange: '#E67E22'
};

const AnalyticsPage = () => {
  const [activePeriod, setActivePeriod] = useState('today');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    ticketVolume: { today: 0, week: 0, month: 0, yesterday: 0, lastWeek: 0, lastMonth: 0 },
    hourlyTraffic: [],
    dailyTraffic: [],
    serviceDemand: [],
    agencyComparison: [],
    waitTimeAnalysis: { global: 0, byService: [], byHour: [], trend: 0 },
    completionRate: { completed: 0, missed: 0, cancelled: 0, rate: 0, trend: 0 },
    counterPerformance: [],
    employeePerformance: [],
    vipAnalytics: { tickets: 0, appointments: 0, avgWait: 0, trend: 0 },
    satisfaction: { average: 0, percentage: 0, total: 0, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } },
    peakHours: [],
    busiestDays: []
  });

  const getToken = () => localStorage.getItem('token') || localStorage.getItem('auth_token');

  const loadAnalytics = async () => {
    setLoading(true);
    const token = getToken();
    
    try {
      const today = new Date().toISOString().split('T')[0];
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      const monthAgo = new Date();
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      
      const [todayRes, weekRes, monthRes, servicesRes, countersRes, surveyRes] = await Promise.all([
        fetch(`${API_BASE}/api/tickets/by-date?date=${today}`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/tickets/by-date?date=${weekAgo.toISOString().split('T')[0]}`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/tickets/by-date?date=${monthAgo.toISOString().split('T')[0]}`, { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch(`${API_BASE}/api/services`),
        fetch(`${API_BASE}/api/counters`),
        fetch(`${API_BASE}/api/survey/stats`)
      ]);
      
      const todayData = await todayRes.json();
      const weekData = await weekRes.json();
      const monthData = await monthRes.json();
      const servicesData = await servicesRes.json();
      const countersData = await countersRes.json();
      const surveyData = await surveyRes.json();
      
      const todayTickets = todayData.tickets || [];
      const weekTickets = weekData.tickets || [];
      const monthTickets = monthData.tickets || [];
      const services = servicesData.services || [];
      const counters = countersData.counters || [];
      
      const completedToday = todayTickets.filter(t => t.status === 'completed').length;
      
      const hourlyMap = {};
      for (let i = 0; i < 24; i++) hourlyMap[i] = 0;
      todayTickets.forEach(t => {
        const hour = new Date(t.created_at).getHours();
        hourlyMap[hour] = (hourlyMap[hour] || 0) + 1;
      });
      const hourlyTrafficList = Object.entries(hourlyMap).map(([hour, count]) => ({ 
        hour: `${hour.toString().padStart(2, '0')}:00`, 
        count,
        percentage: todayTickets.length > 0 ? Math.round((count / todayTickets.length) * 100) : 0
      }));
      
      const dailyMap = {};
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        dailyMap[dateStr] = 0;
      }
      weekTickets.forEach(t => {
        const dateStr = new Date(t.created_at).toISOString().split('T')[0];
        if (dailyMap[dateStr] !== undefined) dailyMap[dateStr]++;
      });
      const dailyTrafficList = Object.entries(dailyMap).map(([date, count]) => ({ date, count }));
      
      const serviceMap = {};
      todayTickets.forEach(t => {
        const serviceName = t.service || 'Unknown';
        serviceMap[serviceName] = (serviceMap[serviceName] || 0) + 1;
      });
      const serviceDemandList = Object.entries(serviceMap)
        .map(([name, count]) => ({ name, count, percentage: todayTickets.length > 0 ? Math.round((count / todayTickets.length) * 100) : 0 }))
        .sort((a, b) => b.count - a.count);
      
      let totalWait = 0;
      let waitCount = 0;
      todayTickets.forEach(t => {
        if (t.wait_time && t.wait_time > 0 && t.wait_time < 120) {
          totalWait += t.wait_time;
          waitCount++;
        }
      });
      const avgWait = waitCount > 0 ? Math.round(totalWait / waitCount) : 0;
      
      const waitByHour = {};
      todayTickets.forEach(t => {
        if (t.wait_time && t.wait_time > 0) {
          const hour = new Date(t.created_at).getHours();
          if (!waitByHour[hour]) waitByHour[hour] = { total: 0, count: 0 };
          waitByHour[hour].total += t.wait_time;
          waitByHour[hour].count++;
        }
      });
      const waitByHourList = Object.entries(waitByHour).map(([hour, waitData]) => ({
        hour: `${hour.toString().padStart(2, '0')}:00`,
        avgWait: Math.round(waitData.total / waitData.count)
      })).sort((a, b) => parseInt(a.hour) - parseInt(b.hour));
      
      const missedToday = todayTickets.filter(t => t.status === 'missed').length;
      const cancelledToday = todayTickets.filter(t => t.status === 'cancelled').length;
      const completionRateValue = todayTickets.length > 0 ? Math.round((completedToday / todayTickets.length) * 100) : 0;
      
      const yesterdayTickets = weekTickets.filter(t => new Date(t.created_at).toDateString() === yesterday.toDateString());
      const completedYesterday = yesterdayTickets.filter(t => t.status === 'completed').length;
      const completionTrend = completedYesterday > 0 ? Math.round(((completedToday - completedYesterday) / completedYesterday) * 100) : 0;
      
      const counterPerf = counters.map(counter => {
        const ticketsServed = todayTickets.filter(t => t.counter === counter.number && t.status === 'completed').length;
        let avgServiceTime = 0;
        const servedTickets = todayTickets.filter(t => t.counter === counter.number && t.service_time);
        if (servedTickets.length > 0) {
          avgServiceTime = servedTickets.reduce((sum, t) => sum + (t.service_time || 0), 0) / servedTickets.length;
        }
        return {
          number: counter.number,
          name: counter.name,
          status: counter.status,
          ticketsServed,
          avgServiceTime: Math.round(avgServiceTime),
          isActive: counter.status === 'active' || counter.status === 'busy'
        };
      }).sort((a, b) => b.ticketsServed - a.ticketsServed);
      
      const vipTickets = todayTickets.filter(t => t.is_vip === true || t.priority === 'vip');
      let vipWaitTotal = 0;
      vipTickets.forEach(t => { if (t.wait_time) vipWaitTotal += t.wait_time; });
      const vipAvgWait = vipTickets.length > 0 ? Math.round(vipWaitTotal / vipTickets.length) : 0;
      const vipAppointments = todayTickets.filter(t => t.is_appointment === true).length;
      
      const vipYesterday = yesterdayTickets.filter(t => t.is_vip === true).length;
      const vipTrend = vipYesterday > 0 ? Math.round(((vipTickets.length - vipYesterday) / vipYesterday) * 100) : 0;
      
      let satisfactionAvg = 0;
      let satisfactionPercentage = 0;
      let totalSurveys = 0;
      
      if (surveyData.success && surveyData.data) {
        satisfactionAvg = surveyData.data.average_rating || 0;
        satisfactionPercentage = parseFloat(surveyData.data.satisfaction_rate) || 0;
        totalSurveys = surveyData.data.total_surveys || 0;
      }
      
      const peakHoursList = [...hourlyTrafficList].sort((a, b) => b.count - a.count).slice(0, 3);
      const busiestDaysList = [...dailyTrafficList].sort((a, b) => b.count - a.count).slice(0, 3);
      
      setData({
        ticketVolume: {
          today: todayTickets.length,
          week: weekTickets.length,
          month: monthTickets.length,
          yesterday: yesterdayTickets.length,
          lastWeek: weekTickets.length,
          lastMonth: monthTickets.length
        },
        hourlyTraffic: hourlyTrafficList,
        dailyTraffic: dailyTrafficList,
        serviceDemand: serviceDemandList,
        agencyComparison: [],
        waitTimeAnalysis: {
          global: avgWait,
          byService: [],
          byHour: waitByHourList,
          trend: 0
        },
        completionRate: {
          completed: completedToday,
          missed: missedToday,
          cancelled: cancelledToday,
          rate: completionRateValue,
          trend: completionTrend
        },
        counterPerformance: counterPerf,
        employeePerformance: [],
        vipAnalytics: {
          tickets: vipTickets.length,
          appointments: vipAppointments,
          avgWait: vipAvgWait,
          trend: vipTrend
        },
        satisfaction: {
          average: satisfactionAvg.toFixed(1),
          percentage: satisfactionPercentage,
          total: totalSurveys,
          distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
        },
        peakHours: peakHoursList,
        busiestDays: busiestDaysList
      });
      
    } catch (err) {
      console.error('Error loading analytics:', err);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const downloadCSV = () => {
    const headers = ['Metric', 'Value', 'Period', 'Date'];
    const rows = [
      ['Total Tickets', data.ticketVolume.today, 'Today', new Date().toISOString().split('T')[0]],
      ['Completed Tickets', data.completionRate.completed, 'Today', new Date().toISOString().split('T')[0]],
      ['Completion Rate', data.completionRate.rate + '%', 'Today', new Date().toISOString().split('T')[0]],
      ['Average Wait Time', data.waitTimeAnalysis.global + ' min', 'Today', new Date().toISOString().split('T')[0]],
      ['VIP Tickets', data.vipAnalytics.tickets, 'Today', new Date().toISOString().split('T')[0]],
      ['VIP Appointments', data.vipAnalytics.appointments, 'Today', new Date().toISOString().split('T')[0]],
      ['Satisfaction Rate', data.satisfaction.percentage + '%', 'Today', new Date().toISOString().split('T')[0]],
      ['Average Rating', data.satisfaction.average, 'Today', new Date().toISOString().split('T')[0]]
    ];
    
    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analytics_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadPDF = () => {
    alert('PDF Export will be available soon. Click Print to save as PDF.');
    window.print();
  };

  const BarChart = ({ data: chartData, xKey, yKey, color = colors.primary }) => (
    <div style={{ marginTop: '16px' }}>
      {chartData.map((item, idx) => {
        const maxValue = Math.max(...chartData.map(d => d[yKey]), 1);
        const percentage = (item[yKey] / maxValue) * 100;
        return (
          <div key={idx} style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
              <span style={{ fontSize: '12px', color: colors.textMuted }}>{item[xKey]}</span>
              <span style={{ fontSize: '12px', fontWeight: '600', color: color }}>{item[yKey]}</span>
            </div>
            <div style={{ width: '100%', height: '8px', background: colors.gray, borderRadius: '4px', overflow: 'hidden' }}>
              <div style={{ width: `${percentage}%`, height: '100%', background: color, borderRadius: '4px' }} />
            </div>
          </div>
        );
      })}
    </div>
  );

  const VerticalBarChart = ({ data: chartData, xKey, yKey, color = colors.primary }) => (
    <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end', height: '200px', marginTop: '20px' }}>
      {chartData.map((item, idx) => {
        const maxValue = Math.max(...chartData.map(d => d[yKey]), 1);
        const height = (item[yKey] / maxValue) * 160;
        return (
          <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ height: `${height}px`, width: '100%', background: color, borderRadius: '4px 4px 0 0', transition: 'height 0.3s' }} />
            <div style={{ marginTop: '8px', fontSize: '10px', color: colors.textMuted, textAlign: 'center' }}>{item[xKey]}</div>
            <div style={{ fontSize: '11px', fontWeight: '600', color: colors.dark }}>{item[yKey]}</div>
          </div>
        );
      })}
    </div>
  );

  const CircularProgress = ({ value, max = 100, label, color = colors.success }) => {
    const percentage = (value / max) * 100;
    const circumference = 2 * Math.PI * 50;
    const dashOffset = circumference - (percentage / 100) * circumference;
    return (
      <div style={{ textAlign: 'center' }}>
        <div style={{ position: 'relative', width: '120px', height: '120px', margin: '0 auto' }}>
          <svg width="120" height="120" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="50" fill="none" stroke={colors.gray} strokeWidth="10" />
            <circle cx="60" cy="60" r="50" fill="none" stroke={color} strokeWidth="10" 
              strokeDasharray={circumference} strokeDashoffset={dashOffset}
              transform="rotate(-90 60 60)" strokeLinecap="round" />
          </svg>
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
            <div style={{ fontSize: '24px', fontWeight: '700', color }}>{value}{max === 5 ? '' : '%'}</div>
          </div>
        </div>
        <div style={{ marginTop: '8px', fontSize: '12px', color: colors.textMuted }}>{label}</div>
      </div>
    );
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
        <div style={{ width: '48px', height: '48px', border: `3px solid ${colors.primary}`, borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '15px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: '600', color: colors.dark }}>Analytics Dashboard</h1>
               <div style={{ display: 'flex', gap: '12px' }}>
          <button onClick={downloadCSV} style={{ background: colors.success, color: 'white', border: 'none', padding: '8px 20px', borderRadius: '20px', cursor: 'pointer' }}>Export CSV</button>
        </div>
      </div>

      {/* Row 1: Key Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '24px' }}>
        <div style={{ background: `linear-gradient(135deg, ${colors.primary} 0%, ${colors.primaryLight} 100%)`, borderRadius: '20px', padding: '20px', color: 'white' }}>
          <div style={{ fontSize: '13px', opacity: 0.9 }}>Total Tickets</div>
          <div style={{ fontSize: '36px', fontWeight: '700' }}>{data.ticketVolume.today}</div>
          <div style={{ fontSize: '11px', opacity: 0.8 }}>Today</div>
        </div>
        <div style={{ background: colors.white, borderRadius: '20px', padding: '20px', border: `1px solid ${colors.border}` }}>
          <div style={{ fontSize: '13px', color: colors.textMuted }}>Completion Rate</div>
          <div style={{ fontSize: '36px', fontWeight: '700', color: colors.success }}>{data.completionRate.rate}%</div>
          <div style={{ fontSize: '11px', color: data.completionRate.trend >= 0 ? colors.success : colors.danger }}>
            {data.completionRate.trend >= 0 ? '▲' : '▼'} {Math.abs(data.completionRate.trend)}% vs yesterday
          </div>
        </div>
        <div style={{ background: colors.white, borderRadius: '20px', padding: '20px', border: `1px solid ${colors.border}` }}>
          <div style={{ fontSize: '13px', color: colors.textMuted }}>Avg Wait Time</div>
          <div style={{ fontSize: '36px', fontWeight: '700', color: colors.warning }}>{data.waitTimeAnalysis.global} min</div>
          <div style={{ fontSize: '11px', color: colors.textMuted }}>Today</div>
        </div>
        <div style={{ background: colors.white, borderRadius: '20px', padding: '20px', border: `1px solid ${colors.border}` }}>
          <div style={{ fontSize: '13px', color: colors.textMuted }}>Satisfaction</div>
          <div style={{ fontSize: '36px', fontWeight: '700', color: colors.success }}>{data.satisfaction.percentage}%</div>
          <div style={{ fontSize: '11px', color: colors.textMuted }}>{data.satisfaction.average} stars ({data.satisfaction.total} reviews)</div>
        </div>
      </div>

      

      {/* Row 3: Service Demand + Wait Time by Hour */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        <div style={{ background: colors.white, borderRadius: '20px', padding: '24px', border: `1px solid ${colors.border}` }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, marginBottom: '8px' }}>Service Demand</h3>
          <p style={{ fontSize: '12px', color: colors.textMuted, marginBottom: '16px' }}>Most requested services today</p>
          <BarChart data={data.serviceDemand.slice(0, 6)} xKey="name" yKey="count" color={colors.primary} />
        </div>
        <div style={{ background: colors.white, borderRadius: '20px', padding: '24px', border: `1px solid ${colors.border}` }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, marginBottom: '8px' }}>Wait Time by Hour</h3>
          <p style={{ fontSize: '12px', color: colors.textMuted, marginBottom: '16px' }}>Average waiting time per hour</p>
          <VerticalBarChart data={data.waitTimeAnalysis.byHour} xKey="hour" yKey="avgWait" color={colors.warning} />
        </div>
      </div>

      {/* Row 4: Completion Breakdown + VIP Analytics */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        <div style={{ background: colors.white, borderRadius: '20px', padding: '24px', border: `1px solid ${colors.border}` }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, marginBottom: '16px' }}>Completion Breakdown</h3>
          <div style={{ display: 'flex', justifyContent: 'space-around', textAlign: 'center' }}>
            <div>
              <div style={{ fontSize: '32px', fontWeight: '700', color: colors.success }}>{data.completionRate.completed}</div>
              <div style={{ fontSize: '12px', color: colors.textMuted }}>Completed</div>
            </div>
            <div>
              <div style={{ fontSize: '32px', fontWeight: '700', color: colors.warning }}>{data.completionRate.missed}</div>
              <div style={{ fontSize: '12px', color: colors.textMuted }}>Missed</div>
            </div>
            <div>
              <div style={{ fontSize: '32px', fontWeight: '700', color: colors.danger }}>{data.completionRate.cancelled}</div>
              <div style={{ fontSize: '12px', color: colors.textMuted }}>Cancelled</div>
            </div>
          </div>
        </div>
        <div style={{ background: colors.white, borderRadius: '20px', padding: '24px', border: `1px solid ${colors.border}` }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, marginBottom: '16px' }}>VIP Analytics</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '15px', textAlign: 'center' }}>
            <div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: colors.warning }}>{data.vipAnalytics.tickets}</div>
              <div style={{ fontSize: '11px', color: colors.textMuted }}>VIP Tickets</div>
            </div>
            <div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: colors.warning }}>{data.vipAnalytics.appointments}</div>
              <div style={{ fontSize: '11px', color: colors.textMuted }}>Appointments</div>
            </div>
            <div>
              <div style={{ fontSize: '28px', fontWeight: '700', color: colors.warning }}>{data.vipAnalytics.avgWait} min</div>
              <div style={{ fontSize: '11px', color: colors.textMuted }}>Avg VIP Wait</div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 5: Counter Performance + Peak Hours & Busiest Days */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        <div style={{ background: colors.white, borderRadius: '20px', padding: '24px', border: `1px solid ${colors.border}` }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, marginBottom: '16px' }}>Counter Performance</h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: colors.gray }}>
                  <th style={{ padding: '10px', textAlign: 'left' }}>Counter</th>
                  <th style={{ padding: '10px', textAlign: 'center' }}>Status</th>
                  <th style={{ padding: '10px', textAlign: 'center' }}>Served</th>
                  <th style={{ padding: '10px', textAlign: 'center' }}>Avg Time</th>
                </tr>
              </thead>
              <tbody>
                {data.counterPerformance.map(counter => (
                  <tr key={counter.number} style={{ borderBottom: `1px solid ${colors.border}` }}>
                    <td style={{ padding: '10px', fontWeight: '500' }}>#{counter.number} {counter.name}</td>
                    <td style={{ padding: '10px', textAlign: 'center' }}>
                      <span style={{ background: counter.isActive ? '#d4edda' : '#f8d7da', padding: '2px 8px', borderRadius: '12px', fontSize: '11px' }}>
                        {counter.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ padding: '10px', textAlign: 'center', fontWeight: '600' }}>{counter.ticketsServed}</td>
                    <td style={{ padding: '10px', textAlign: 'center' }}>{counter.avgServiceTime} min</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ background: colors.white, borderRadius: '20px', padding: '24px', border: `1px solid ${colors.border}` }}>
            <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, marginBottom: '16px' }}>Peak Hours</h3>
            <div style={{ display: 'flex', gap: '15px', justifyContent: 'space-around' }}>
              {data.peakHours.map((hour, idx) => (
                <div key={idx} style={{ textAlign: 'center', padding: '12px', background: colors.gray, borderRadius: '12px', flex: 1 }}>
                  <div style={{ fontSize: '20px', fontWeight: '700', color: colors.warning }}>{hour.hour}</div>
                  <div style={{ fontSize: '11px', color: colors.textMuted }}>{hour.count} tickets</div>
                  <div style={{ fontSize: '10px', color: colors.success }}>{hour.percentage}% of day</div>
                </div>
              ))}
            </div>
          </div>
          <div style={{ background: colors.white, borderRadius: '20px', padding: '24px', border: `1px solid ${colors.border}` }}>
            <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, marginBottom: '16px' }}>Busiest Days</h3>
            <div style={{ display: 'flex', gap: '15px', justifyContent: 'space-around' }}>
              {data.busiestDays.map((day, idx) => (
                <div key={idx} style={{ textAlign: 'center', padding: '12px', background: colors.gray, borderRadius: '12px', flex: 1 }}>
                  <div style={{ fontSize: '14px', fontWeight: '600', color: colors.primary }}>{day.date}</div>
                  <div style={{ fontSize: '20px', fontWeight: '700' }}>{day.count} tickets</div>
                </div>
              ))}
            </div>
          </div>
          <div style={{ background: colors.white, borderRadius: '20px', padding: '24px', border: `1px solid ${colors.border}` }}>
            <h3 style={{ fontSize: '18px', fontWeight: '600', color: colors.dark, marginBottom: '16px' }}>Satisfaction</h3>
            <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
              <CircularProgress value={data.satisfaction.percentage} max={100} label="Satisfaction Rate" color={colors.success} />
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '36px', fontWeight: '700', color: colors.warning }}>{data.satisfaction.average}</div>
                <div style={{ fontSize: '12px', color: colors.textMuted }}>Avg Rating</div>
                <div style={{ fontSize: '11px', color: colors.textMuted }}>(1-5 stars)</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '36px', fontWeight: '700', color: colors.primary }}>{data.satisfaction.total}</div>
                <div style={{ fontSize: '12px', color: colors.textMuted }}>Total Surveys</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;