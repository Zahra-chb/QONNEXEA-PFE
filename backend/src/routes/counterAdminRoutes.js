// backend/src/routes/counterAdminRoutes.js

const express = require('express');
const router = express.Router();
const { Ticket, Counter, Appointment, Service, User, Advisor } = require('../models');
const { Op } = require('sequelize');

// ✅ ADD THIS TEST ROUTE FIRST
router.get('/test', (req, res) => {
  res.json({ success: true, message: 'Counter admin route is working!' });
});

// ✅ ADD THE APPOINTMENTS ROUTE
router.get('/appointments', async (req, res) => {
  try {
    console.log('📡 Fetching appointments...');
    
    const appointments = await Appointment.findAll({
      include: [
        { 
          model: Service, 
          as: 'service', 
          attributes: ['id', 'name', 'code'] 
        },
        { 
          model: User, 
          as: 'client', 
          attributes: ['id', 'first_name', 'last_name', 'email', 'phone'] 
        },
        { 
          model: Advisor, 
          as: 'advisor',
          include: [{
            model: User,
            as: 'user',
            attributes: ['first_name', 'last_name']
          }]
        }
      ],
      order: [['scheduled_time', 'ASC']]
    });
    
    console.log(`✅ Found ${appointments.length} appointments`);
    res.json({ success: true, appointments });
  } catch (error) {
    console.error('❌ Error loading appointments:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const today = new Date(); 
    today.setHours(0,0,0,0);
    
    res.json({
      success: true,
      data: {
        stats: {
          today: await Ticket.count({ where: { createdAt: { [Op.gte]: today } } }),
          waiting: await Ticket.count({ where: { status: 'waiting' } }),
          activeCounters: await Counter.count({ where: { status: 'active' } })
        }
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Problems
router.get('/problems', async (req, res) => {
  try {
    const thirtyMin = new Date(Date.now() - 30*60000);
    const forgotten = await Ticket.count({ 
      where: { status: 'waiting', createdAt: { [Op.lt]: thirtyMin } } 
    });
    
    res.json({
      success: true,
      data: { problems: forgotten, total: forgotten }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Prioritize ticket
router.post('/queue/prioritize', async (req, res) => {
  try {
    const { ticketId } = req.body;
    await Ticket.update({ priority: 'vip' }, { where: { id: ticketId } });
    res.json({ success: true, message: 'Ticket priorisé' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reassign ticket
router.post('/queue/reassign', async (req, res) => {
  try {
    const { ticketId, newCounterId } = req.body;
    await Ticket.update({ counterId: newCounterId }, { where: { id: ticketId } });
    res.json({ success: true, message: 'Ticket réaffecté' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Toggle counter
router.post('/counter/:id/toggle', async (req, res) => {
  try {
    const { id } = req.params;
    const { action } = req.body;
    const status = action === 'open' ? 'active' : 'closed';
    
    await Counter.update({ status }, { where: { id } });
    res.json({ success: true, message: `Guichet ${action}` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ✅ ADD THESE NEW ENDPOINTS:

// Confirm appointment
router.put('/appointments/:id/confirm', async (req, res) => {
  try {
    const { id } = req.params;
    const { advisorId } = req.body;
    
    console.log(`📝 Confirming appointment ${id} with advisor ${advisorId}`);
    
    const appointment = await Appointment.findByPk(id);
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }
    
    await appointment.update({
      advisor_id: advisorId,
      status: 'confirmed',
      confirmation_status: 'confirmed',
      confirmed_at: new Date()
    });
    
    console.log('✅ Appointment confirmed');
    res.json({ success: true, message: 'Appointment confirmed' });
  } catch (error) {
    console.error('Error confirming appointment:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Cancel appointment
router.put('/appointments/:id/cancel', async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    console.log(`❌ Cancelling appointment ${id}, reason: ${reason}`);
    
    const appointment = await Appointment.findByPk(id);
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }
    
    await appointment.update({
      status: 'cancelled',
      confirmation_status: 'cancelled',
      cancelled_at: new Date(),
      cancellation_reason: reason || 'Cancelled by admin'
    });
    
    console.log('✅ Appointment cancelled');
    res.json({ success: true, message: 'Appointment cancelled' });
  } catch (error) {
    console.error('Error cancelling appointment:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;