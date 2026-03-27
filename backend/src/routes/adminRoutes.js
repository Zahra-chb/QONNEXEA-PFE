const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { authMiddleware, requireAdmin } = require('../middlewares/auth');
const adminController = require('../controllers/adminController');
const { Appointment, Service, User, Advisor, Notification } = require('../models');  // ← ADD ALL THESE

// Toutes les routes nécessitent une authentification admin
router.use(authMiddleware);
router.use(requireAdmin);

// Dashboard
router.get('/dashboard', adminController.getDashboard);

// ===== GESTION DES SERVICES =====
router.get('/services', adminController.getServices);
router.post('/services', adminController.createService);
router.put('/services/:id', adminController.updateService);
router.delete('/services/:id', adminController.deleteService);

// ===== GESTION DES COMPTEURS =====
router.get('/counters', adminController.getCounters);
router.post('/counters', adminController.createCounter);
router.put('/counters/:id', adminController.updateCounter);
router.delete('/counters/:id', adminController.deleteCounter);

// ===== GESTION DES AGENCES =====
router.get('/agencies', adminController.getAgencies);
router.post('/agencies', adminController.createAgency);
router.put('/agencies/:id', adminController.updateAgency);
router.delete('/agencies/:id', adminController.deleteAgency);

// ===== GESTION DES UTILISATEURS =====
router.get('/users', adminController.getUsers);
router.post('/users', adminController.createUser);
router.put('/users/:id', adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);
router.post('/users/:id/reset-password', adminController.resetPassword);

// ===== RAPPORTS =====
router.post('/reports', adminController.generateReport);

// ===== GESTION DES RENDEZ-VOUS VIP =====

// Get all appointments
router.get('/appointments', async (req, res) => {
  try {
    console.log('📡 Fetching appointments for admin...');
    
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

// Confirm appointment
router.put('/appointments/:id/confirm', async (req, res) => {
  try {
    const { id } = req.params;
    const { advisorId } = req.body;
    
    console.log(`📝 Confirming appointment ${id} with advisor ${advisorId}`);
    
    const appointment = await Appointment.findByPk(id, {
      include: [
        { model: Service, as: 'service' },
        { model: User, as: 'client' }
      ]
    });
    
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }
    
    // Get advisor name
    const advisor = await Advisor.findByPk(advisorId, {
      include: [{ model: User, as: 'user' }]
    });
    
    await appointment.update({
      advisor_id: advisorId,
      status: 'confirmed',
      confirmation_status: 'confirmed',
      confirmed_at: new Date()
    });
    
    // CREATE NOTIFICATION FOR VIP CLIENT
    await Notification.create({
      id: uuidv4(),
      user_id: appointment.user_id,
      type: 'appointment_confirmed',
      message: `✅ Your VIP appointment for ${appointment.service?.name || 'service'} on ${new Date(appointment.scheduled_time).toLocaleString()} has been CONFIRMED! Advisor: ${advisor?.user?.first_name} ${advisor?.user?.last_name}`,
      is_read: false,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    // Also create notification for advisor
    if (advisor) {
      await Notification.create({
        id: uuidv4(),
        user_id: advisor.user_id,
        type: 'appointment_assigned',
        message: `📅 You have been assigned to a VIP appointment: ${appointment.client?.first_name} ${appointment.client?.last_name} on ${new Date(appointment.scheduled_time).toLocaleString()}`,
        is_read: false,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }
    
    // Emit WebSocket notification
    if (global.io) {
      global.io.emit('new_notification', {
        user_id: appointment.user_id,
        type: 'appointment_confirmed',
        message: `✅ Your VIP appointment has been confirmed!`
      });
    }
    
    console.log('✅ Appointment confirmed and notification sent');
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
    
    const appointment = await Appointment.findByPk(id, {
      include: [
        { model: Service, as: 'service' },
        { model: User, as: 'client' }
      ]
    });
    
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }
    
    await appointment.update({
      status: 'cancelled',
      confirmation_status: 'cancelled',
      cancelled_at: new Date(),
      cancellation_reason: reason || 'Cancelled by admin'
    });
    
    // CREATE NOTIFICATION FOR VIP CLIENT
    await Notification.create({
      id: uuidv4(),
      user_id: appointment.user_id,
      type: 'appointment_cancelled',
      message: `❌ Your VIP appointment for ${appointment.service?.name || 'service'} on ${new Date(appointment.scheduled_time).toLocaleString()} has been CANCELLED. Reason: ${reason || 'No reason provided'}`,
      is_read: false,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    // Emit WebSocket notification
    if (global.io) {
      global.io.emit('new_notification', {
        user_id: appointment.user_id,
        type: 'appointment_cancelled',
        message: `❌ Your VIP appointment has been cancelled`
      });
    }
    
    console.log('✅ Appointment cancelled and notification sent');
    res.json({ success: true, message: 'Appointment cancelled' });
    
  } catch (error) {
    console.error('Error cancelling appointment:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;