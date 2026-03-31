// backend/src/services/statsService.js

const { Ticket, Service, Counter, User, sequelize } = require('../models');
const { Op } = require('sequelize');

class StatsService {
  async getDailyStats(date = new Date()) {
    const startDate = new Date(date);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);

    const tickets = await Ticket.findAll({
      where: { createdAt: { [Op.between]: [startDate, endDate] } },
      include: [{ model: Service, as: 'ticketService' }]
    });

    const totalTickets = tickets.length;
    const completedTickets = tickets.filter(t => t.status === 'completed').length;
    
    // Calcul du temps d'attente moyen
    let totalWaitTime = 0;
    let waitCount = 0;
    tickets.forEach(ticket => {
      if (ticket.called_at) {
        const waitTime = (new Date(ticket.called_at) - new Date(ticket.createdAt)) / 60000;
        totalWaitTime += waitTime;
        waitCount++;
      }
    });
    const avgWaitTime = waitCount > 0 ? (totalWaitTime / waitCount).toFixed(1) : 0;
    
    // Service breakdown
    const serviceMap = {};
    tickets.forEach(ticket => {
      const serviceName = ticket.ticketService?.name || 'Unknown';
      serviceMap[serviceName] = (serviceMap[serviceName] || 0) + 1;
    });
    const serviceBreakdown = Object.entries(serviceMap).map(([service, count]) => ({
      service,
      count,
      percentage: totalTickets > 0 ? ((count / totalTickets) * 100).toFixed(1) + '%' : '0%'
    }));

    // Hourly distribution
    const hourlyCount = {};
    for (let i = 0; i < 24; i++) hourlyCount[i] = 0;
    tickets.forEach(ticket => {
      const hour = new Date(ticket.createdAt).getHours();
      hourlyCount[hour]++;
    });
    const hourlyDistribution = Object.entries(hourlyCount).map(([hour, count]) => ({
      hour: hour.toString().padStart(2, '0') + ':00',
      tickets: count
    }));

    return {
      success: true,
      data: {
        date: startDate.toISOString().split('T')[0],
        summary: {
          total_tickets: totalTickets,
          completed_tickets: completedTickets,
          completion_rate: totalTickets > 0 ? ((completedTickets / totalTickets) * 100).toFixed(1) : 0,
          avg_wait_time: avgWaitTime
        },
        service_breakdown: serviceBreakdown,
        hourly_distribution: hourlyDistribution
      }
    };
  }

  async getRealTimeStats() {
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    const waitingTickets = await Ticket.count({ where: { status: 'waiting' } });
    const servingTickets = await Ticket.count({ where: { status: 'serving' } });
    
    // Calcul du temps d'attente actuel
    const waitingList = await Ticket.findAll({ where: { status: 'waiting' } });
    let totalWait = 0;
    waitingList.forEach(ticket => {
      totalWait += (now - new Date(ticket.createdAt)) / 60000;
    });
    const avgWait = waitingList.length > 0 ? (totalWait / waitingList.length).toFixed(1) : 0;

    const counters = await Counter.findAll({
      where: { is_active: true },
      include: [
        { model: User, as: 'counterEmployee', attributes: ['first_name', 'last_name'] },
        { model: Ticket, as: 'currentTicket', include: [{ model: Service, as: 'ticketService' }] }
      ]
    });

    const countersStatus = counters.map(counter => ({
      id: counter.id,
      number: counter.number,
      status: counter.status,
      employee: counter.counterEmployee ? `${counter.counterEmployee.first_name} ${counter.counterEmployee.last_name}` : 'Unassigned',
      current_ticket: counter.currentTicket ? {
        number: counter.currentTicket.ticket_number,
        service: counter.currentTicket.ticketService?.name,
        start_time: counter.currentTicket.serving_started_at
      } : null
    }));

    return {
      success: true,
      data: {
        timestamp: now,
        queue_status: {
          waiting: waitingTickets,
          serving: servingTickets,
          total_active: waitingTickets + servingTickets,
          avg_wait_time: avgWait
        },
        counters: countersStatus,
        alerts: []
      }
    };
  }

  // ... reste des méthodes
}

module.exports = new StatsService();