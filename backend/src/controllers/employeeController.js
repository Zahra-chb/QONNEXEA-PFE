const { Ticket, Counter, Service, User } = require('../models');
const { Op } = require('sequelize');

const employeeController = {
  // Get employee dashboard
async getDashboard(req, res) {
  try {
    const employeeId = req.user.id;
    
    // Chercher le compteur assigné à cet employé
    const counter = await Counter.findOne({ 
      where: { employee_id: employeeId }
    });
    
    if (!counter) {
      return res.json({
        success: true,
        dashboard: {
          employee: {
            name: `${req.user.first_name} ${req.user.last_name}`,
            counter: 'No counter assigned',
            status: 'inactive'
          },
          stats: {
            served_today: 0,
            waiting_tickets: 0,
            avg_service_time: '0'
          },
          current_ticket: null
        }
      });
    }
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const servedToday = await Ticket.count({
      where: {
        counter_id: counter.id,
        status: 'completed',
        completed_at: { [Op.between]: [today, tomorrow] }
      }
    });
    
    const waitingTickets = await Ticket.count({
      where: { status: 'waiting' }
    });
    
    let currentTicket = null;
    if (counter.current_ticket_id) {
      currentTicket = await Ticket.findByPk(counter.current_ticket_id, {
        include: [{ model: Service, as: 'ticketService' }]
      });
    }
    
    res.json({
      success: true,
      dashboard: {
        employee: {
          name: `${req.user.first_name} ${req.user.last_name}`,
          counter: counter.number,
          status: counter.status
        },
        stats: {
          served_today: servedToday,
          waiting_tickets: waitingTickets,
          avg_service_time: '0'
        },
        current_ticket: currentTicket ? {
          id: currentTicket.id,
          number: currentTicket.ticket_number,
          service: currentTicket.ticketService?.name,
          customer_name: currentTicket.customer_name,
          status: currentTicket.status
        } : null
      }
    });
    
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
},

  // Call next ticket
  async callNextTicket(req, res) {
    try {
      const { counterId } = req.body;
      const employeeId = req.user.id;

      console.log('📞 Calling next ticket for counter:', counterId);

      if (!counterId) {
        return res.status(400).json({
          success: false,
          error: 'Counter ID required'
        });
      }

      let nextTicket = await Ticket.findOne({
        where: { status: 'waiting', priority: 'vip' },
        include: [{ model: Service, as: 'ticketService' }],
        order: [['createdAt', 'ASC']]
      });

      if (!nextTicket) {
        nextTicket = await Ticket.findOne({
          where: { status: 'waiting' },
          include: [{ model: Service, as: 'ticketService' }],
          order: [['createdAt', 'ASC']]
        });
      }

      if (!nextTicket) {
        return res.status(404).json({
          success: false,
          message: 'No tickets in queue'
        });
      }

      await nextTicket.update({
        status: 'called',
        counter_id: counterId,
        called_at: new Date()
      });

      await Counter.update(
        { current_ticket_id: nextTicket.id, status: 'busy' },
        { where: { id: counterId } }
      );
    // Récupérer le numéro du compteur
    const counterData = await Counter.findByPk(counterId);
    const counterNumber = counterData ? counterData.number : counterId;
      if (global.io) {
           global.io.emit('ticket_called', {
      ticket_number: nextTicket.ticket_number,
      counter: counterNumber,
      counter_id: counterId,
      service: nextTicket.ticketService?.name,
      called_at: new Date()
    });
        global.io.emit('stats_update', { type: 'ticket', action: 'called' });
      }

      res.json({
        success: true,
        message: `Ticket ${nextTicket.ticket_number} called`,
        ticket: {
          id: nextTicket.id,
          number: nextTicket.ticket_number,
          service: nextTicket.ticketService?.name,
          priority: nextTicket.priority,
          customer_name: nextTicket.customer_name,
          status: nextTicket.status
        }
      });

    } catch (error) {
      console.error('❌ Call next ticket error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Start serving ticket
  async startServing(req, res) {
    try {
      const { ticketId } = req.body;
      const employeeId = req.user.id;

      console.log('▶️ Starting to serve ticket:', ticketId);

      if (!ticketId) {
        return res.status(400).json({
          success: false,
          error: 'Ticket ID required'
        });
      }

      const ticket = await Ticket.findByPk(ticketId, {
        include: [{ model: Service, as: 'ticketService' }]
      });

      if (!ticket) {
        return res.status(404).json({
          success: false,
          error: 'Ticket not found'
        });
      }

      if (ticket.status === 'serving') {
        return res.status(400).json({
          success: false,
          error: 'Ticket is already being served'
        });
      }

      if (ticket.status !== 'called') {
        return res.status(400).json({
          success: false,
          error: 'Ticket must be called first before serving'
        });
      }

      await ticket.update({
        status: 'serving',
        serving_started_at: new Date()
      });

      console.log('✅ Ticket status updated to serving');

      if (global.io) {
        global.io.emit('ticket_update', {
          ticket_number: ticket.ticket_number,
          status: 'serving',
          updated_at: new Date()
        });
      }

      res.json({
        success: true,
        message: `Now serving ticket ${ticket.ticket_number}`,
        ticket: {
          id: ticket.id,
          number: ticket.ticket_number,
          service: ticket.ticketService?.name,
          customer_name: ticket.customer_name,
          status: ticket.status
        }
      });

    } catch (error) {
      console.error('❌ Start serving error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Complete ticket service
  async completeService(req, res) {
    try {
      const { ticketId } = req.body;
      const employeeId = req.user.id;

      console.log('✅ Completing ticket:', ticketId);

      if (!ticketId) {
        return res.status(400).json({
          success: false,
          error: 'Ticket ID required'
        });
      }

      const ticket = await Ticket.findByPk(ticketId);

      if (!ticket) {
        return res.status(404).json({
          success: false,
          error: 'Ticket not found'
        });
      }

      if (ticket.status !== 'serving') {
        return res.status(400).json({
          success: false,
          error: 'Ticket is not currently being served'
        });
      }

      const startTime = ticket.serving_started_at || ticket.called_at;
      const actualServiceTime = Math.floor((new Date() - new Date(startTime)) / 60000);

      await ticket.update({
        status: 'completed',
        completed_at: new Date(),
        actual_service_time: actualServiceTime
      });

      console.log('✅ Ticket completed, service time:', actualServiceTime, 'min');

      if (ticket.counter_id) {
        await Counter.update(
          { current_ticket_id: null, status: 'active' },
          { where: { id: ticket.counter_id } }
        );
        console.log('✅ Counter released');
      }

      if (global.io) {
        global.io.emit('ticket_completed', {
          ticket_number: ticket.ticket_number,
          status: 'completed',
          completed_at: new Date()
        });
        global.io.emit('stats_update', { type: 'ticket', action: 'complete' });
        global.io.emit('daily_report_update', {
          date: new Date().toISOString().split('T')[0]
        });
        console.log('📢 WebSocket: ticket_completed emitted');
      }

      res.json({
        success: true,
        message: `Ticket ${ticket.ticket_number} completed`,
        ticket: {
          id: ticket.id,
          number: ticket.ticket_number,
          status: ticket.status,
          service_time: actualServiceTime + ' min',
          completed_at: ticket.completed_at
        }
      });

    } catch (error) {
      console.error('❌ Complete service error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // Mark ticket as missed
  async markAsMissed(req, res) {
    try {
      const { ticketId, reason } = req.body;
      const employeeId = req.user.id;

      console.log('⏰ Marking ticket as missed:', ticketId);

      if (!ticketId) {
        return res.status(400).json({
          success: false,
          error: 'Ticket ID required'
        });
      }

      const ticket = await Ticket.findByPk(ticketId, {
        include: [{ model: Service, as: 'ticketService' }]
      });

      if (!ticket) {
        return res.status(404).json({
          success: false,
          error: 'Ticket not found'
        });
      }

      if (!['called', 'waiting'].includes(ticket.status)) {
        return res.status(400).json({
          success: false,
          error: `Ticket with status "${ticket.status}" cannot be marked as missed`
        });
      }

      await ticket.update({
        status: 'missed',
        missed_at: new Date(),
        cancellation_reason: reason || 'Customer did not show'
      });

      console.log('✅ Ticket marked as missed');

      if (ticket.counter_id) {
        await Counter.update(
          { current_ticket_id: null, status: 'active' },
          { where: { id: ticket.counter_id } }
        );
        console.log('✅ Counter released');
      }

      if (global.io) {
        global.io.emit('ticket_missed', {
          ticket_number: ticket.ticket_number,
          service: ticket.ticketService?.name,
          status: 'missed',
          missed_at: new Date()
        });
        global.io.emit('stats_update', { type: 'ticket', action: 'missed' });
        global.io.emit('daily_report_update', {
          date: new Date().toISOString().split('T')[0]
        });
        console.log('📢 WebSocket: ticket_missed emitted');
      }

      res.json({
        success: true,
        message: `Ticket ${ticket.ticket_number} marked as missed`,
        ticket: {
          id: ticket.id,
          number: ticket.ticket_number,
          service: ticket.ticketService?.name,
          status: 'missed'
        }
      });

    } catch (error) {
      console.error('❌ Mark as missed error:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  },

  // ✅ ADD THIS FUNCTION INSIDE THE OBJECT (before the closing brace)
  async getMyCounter(req, res) {
    try {
      const employeeId = req.user.id;
      
      console.log('🔍 Looking for counter with employee_id:', employeeId);
      
      const counter = await Counter.findOne({
        where: { employee_id: employeeId },
        attributes: ['id', 'number', 'name', 'status', 'current_ticket_id', 'services', 'location']
      });
      
      if (!counter) {
        return res.status(404).json({
          success: false,
          error: 'No counter assigned to you'
        });
      }
      
      console.log('✅ Found counter:', counter.number);
      
      res.json({
        success: true,
        counter: {
          id: counter.id,
          number: counter.number,
          name: counter.name,
          status: counter.status,
          current_ticket_id: counter.current_ticket_id,
          services: counter.services,
          location: counter.location
        }
      });
      
    } catch (error) {
      console.error('Error getting employee counter:', error);
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  }
};

module.exports = employeeController;