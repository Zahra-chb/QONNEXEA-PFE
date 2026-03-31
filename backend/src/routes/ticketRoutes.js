const express = require('express');
const router = express.Router();
const { Ticket, Service, Counter } = require('../models');
const { Op } = require('sequelize');
const ticketManagementController = require('../controllers/ticketManagementController');
const authMiddleware = require('../middlewares/authMiddleware');

console.log('✅ ticketRoutes.js LOADED WITH CORRECT PATHS');

// ==================== ROUTE POUR RÉCUPÉRER LES TICKETS PAR DATE ====================
router.get('/by-date', async (req, res) => {
  try {
    const { date } = req.query;
    console.log('📅 Fetching tickets for date:', date);
    
    if (!date) {
      return res.status(400).json({ success: false, error: 'Date parameter required' });
    }
    
    const startDate = new Date(date);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);
    
    const tickets = await Ticket.findAll({
      where: { createdAt: { [Op.between]: [startDate, endDate] } },
      include: [
        { model: Service, as: 'ticketService', attributes: ['name', 'code'] },
        { model: Counter, as: 'ticketCounter', attributes: ['number'] }
      ],
      order: [['createdAt', 'DESC']]
    });
    
    console.log(`✅ Found ${tickets.length} tickets for ${date}`);
    
    const formattedTickets = tickets.map(ticket => {
      let finalStatus = ticket.status;
      if (finalStatus === 'cancelled') {
        finalStatus = 'missed';
      }
      
      return {
        id: ticket.id,
        ticket_number: ticket.ticket_number,
        service: ticket.ticketService?.name || 'Unknown',
        service_code: ticket.ticketService?.code || 'N/A',
        customer_name: ticket.customer_name || 'Anonymous',
        status: finalStatus,
        original_status: ticket.status,
        called_at: ticket.called_at,
        created_at: ticket.createdAt,
        completed_at: ticket.completed_at,
        counter: ticket.ticketCounter?.number || null,
wait_time: ticket.called_at ? Math.floor((new Date(ticket.called_at) - new Date(ticket.createdAt)) / 60000) : 0    };
    });
    
    res.json({ success: true, tickets: formattedTickets });
  } catch (error) {
    console.error('❌ Error fetching tickets by date:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== ROUTES EXISTANTES ====================

// Public routes (no authentication needed)
router.post('/normal', ticketManagementController.createNormalTicket);
router.get('/status', ticketManagementController.getTicketStatus);
router.get('/queue-stats', ticketManagementController.getQueueStatistics);

// Client routes (require authentication)
router.post('/vip', authMiddleware, ticketManagementController.createVIPTicket);
router.post('/cancel', authMiddleware, ticketManagementController.cancelTicket);

// Admin routes (require admin role)
router.put('/prioritize', authMiddleware.requireRole(['admin', 'super_admin']), ticketManagementController.prioritizeTicket);
router.put('/reassign', authMiddleware.requireRole(['admin', 'super_admin']), ticketManagementController.reassignTicket);

module.exports = router;