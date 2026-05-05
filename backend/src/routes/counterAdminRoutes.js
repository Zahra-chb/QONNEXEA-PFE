const express = require('express');
const router = express.Router();
const { Ticket, Counter, Appointment, Service, User, Advisor, Notification } = require('../models');
const { Op } = require('sequelize');
const { v4: uuidv4 } = require('uuid');


// Test route - AJOUTE CE CI AU DÉBUT
router.get('/test-db', async (req, res) => {
  try {
    const { sequelize } = require('../config/database');
    const [results] = await sequelize.query('SELECT * FROM appointments');
    res.json({ success: true, count: results.length, data: results });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
});
// Test route
router.get('/test', (req, res) => {
  res.json({ success: true, message: 'Counter admin route is working!' });
});

// GET ALL APPOINTMENTS (including confirmed/cancelled)
router.get('/appointments', async (req, res) => {
  try {
    console.log('📡 Fetching ALL appointments...');
    
    // Requête simple sans associations pour tester
    const appointments = await Appointment.findAll({
      order: [['createdAt', 'DESC']]
    });
    
    console.log(`✅ Found ${appointments.length} appointments`);
    console.log('Appointments:', appointments.map(a => a.id));
    
    res.json({ success: true, appointments });
  } catch (error) {
    console.error('❌ Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});
// GET PENDING APPOINTMENTS ONLY
router.get('/appointments/pending', async (req, res) => {
  try {
    const appointments = await Appointment.findAll({
      where: { confirmation_status: 'pending' },
      include: [
        { model: Service, as: 'service', attributes: ['id', 'name', 'code'] },
        { model: User, as: 'client', attributes: ['id', 'first_name', 'last_name', 'email', 'phone'] },
        { model: Advisor, as: 'advisor', include: [{ model: User, as: 'user', attributes: ['first_name', 'last_name'] }] }
      ],
      order: [['scheduled_time', 'ASC']]
    });
    
    res.json({ success: true, appointments });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const today = new Date(); 
    today.setHours(0,0,0,0);
    
    const pendingCount = await Appointment.count({ where: { confirmation_status: 'pending' } });
    const confirmedCount = await Appointment.count({ where: { confirmation_status: 'confirmed' } });
    const cancelledCount = await Appointment.count({ where: { confirmation_status: 'cancelled' } });
    
    res.json({
      success: true,
      data: {
        stats: {
          today: await Ticket.count({ where: { createdAt: { [Op.gte]: today } } }),
          waiting: await Ticket.count({ where: { status: 'waiting' } }),
          activeCounters: await Counter.count({ where: { status: 'active' } }),
          pendingAppointments: pendingCount,
          confirmedAppointments: confirmedCount,
          cancelledAppointments: cancelledCount
        }
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all advisors
router.get('/advisors', async (req, res) => {
  try {
    const advisors = await Advisor.findAll({
      where: { is_available: true },
      include: [{
        model: User,
        as: 'user',
        attributes: ['id', 'first_name', 'last_name', 'email']
      }]
    });
    res.json({ success: true, advisors });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// CONFIRMER APPOINTMENT - VERSION SÉCURISÉE
router.put('/appointments/:id/confirm', async (req, res) => {
  try {
    const { id } = req.params;
    const { advisorId } = req.body;
    
    console.log(`📝 Confirming appointment: ${id}`);
    
    const appointment = await Appointment.findByPk(id, {
      include: [
        { model: User, as: 'client', attributes: ['id', 'first_name', 'last_name', 'email'] },
        { model: Service, as: 'service', attributes: ['id', 'name', 'code'] }
      ]
    });
    
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }
    
    // Mettre à jour le rendez-vous
    await appointment.update({
      advisor_id: advisorId || null,
      status: 'confirmed',
      confirmation_status: 'confirmed',
      confirmed_at: new Date()
    });
    
    // Créer la notification (SANS WebSocket pour éviter l'erreur)
    let notification = null;
    if (appointment.user_id) {
      try {
        const { v4: uuidv4 } = require('uuid');
        const formattedDate = new Date(appointment.scheduled_time).toLocaleString();
        
        notification = await Notification.create({
          id: uuidv4(),
          user_id: appointment.user_id,
          type: 'appointment_confirmed',
          title: '✅ Appointment Confirmed',
          message: `Your VIP appointment for ${appointment.service?.name || 'service'} on ${formattedDate} has been CONFIRMED.`,
          is_read: false,
          createdAt: new Date(),
          updatedAt: new Date()
        });
        console.log(`✅ Notification created for user ${appointment.user_id}`);
      } catch (notifError) {
        console.error('Notification creation failed:', notifError.message);
        // Continue même si notification échoue
      }
    }
    
    // Envoyer WebSocket (avec vérification de sécurité)
    try {
      if (global.io) {
        if (appointment.user_id) {
          global.io.to(`user_${appointment.user_id}`).emit('new_notification', notification);
        }
        global.io.emit('appointment_updated', { appointmentId: id, status: 'confirmed' });
        console.log(`📢 WebSocket: confirmed event sent for appointment ${id}`);
      } else {
        console.log('⚠️ WebSocket not available (global.io is null)');
      }
    } catch (wsError) {
      console.error('WebSocket error:', wsError.message);
      // Ne pas bloquer la réponse
    }
    
    res.json({ success: true, message: 'Appointment confirmed', appointment });
    
  } catch (error) {
    console.error('❌ Error confirming appointment:', error);
    console.error('Stack trace:', error.stack);
    res.status(500).json({ success: false, error: error.message, stack: error.stack });
  }
});

// ANNULER APPOINTMENT - VERSION SÉCURISÉE
router.put('/appointments/:id/cancel', async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    console.log(`📝 Cancelling appointment: ${id}`);
    
    const appointment = await Appointment.findByPk(id, {
      include: [
        { model: User, as: 'client', attributes: ['id', 'first_name', 'last_name', 'email'] },
        { model: Service, as: 'service', attributes: ['id', 'name', 'code'] }
      ]
    });
    
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }
    
    const cancelReason = reason || 'Cancelled by admin';
    
    await appointment.update({
      status: 'cancelled',
      confirmation_status: 'cancelled',
      cancelled_at: new Date(),
      cancellation_reason: cancelReason
    });
    
    // Créer la notification
    let notification = null;
    if (appointment.user_id) {
      try {
        const { v4: uuidv4 } = require('uuid');
        const formattedDate = new Date(appointment.scheduled_time).toLocaleString();
        
        notification = await Notification.create({
          id: uuidv4(),
          user_id: appointment.user_id,
          type: 'appointment_cancelled',
          title: '❌ Appointment Cancelled',
          message: `Your VIP appointment for ${appointment.service?.name || 'service'} on ${formattedDate} has been CANCELLED. Reason: ${cancelReason}`,
          is_read: false,
          createdAt: new Date(),
          updatedAt: new Date()
        });
        console.log(`✅ Cancellation notification created for user ${appointment.user_id}`);
      } catch (notifError) {
        console.error('Notification creation failed:', notifError.message);
      }
    }
    
    // Envoyer WebSocket
    try {
      if (global.io) {
        if (appointment.user_id) {
          global.io.to(`user_${appointment.user_id}`).emit('new_notification', notification);
        }
        global.io.emit('appointment_updated', { appointmentId: id, status: 'cancelled' });
        console.log(`📢 WebSocket: cancelled event sent for appointment ${id}`);
      }
    } catch (wsError) {
      console.error('WebSocket error:', wsError.message);
    }
    
    res.json({ success: true, message: 'Appointment cancelled', appointment });
    
  } catch (error) {
    console.error('❌ Error cancelling appointment:', error);
    console.error('Stack trace:', error.stack);
    res.status(500).json({ success: false, error: error.message, stack: error.stack });
  }
});
router.put('/appointments/:id/confirm', async (req, res) => {
  try {
    const { id } = req.params;
    const { advisorId } = req.body;
    
    const appointment = await Appointment.findByPk(id, {
      include: [
        { model: User, as: 'client' },
        { model: Service, as: 'service' }
      ]
    });
    
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }
    
    await appointment.update({
      advisor_id: advisorId || null,
      status: 'confirmed',
      confirmation_status: 'confirmed',
      confirmed_at: new Date()
    });
    
    // ✅ CRÉER LA NOTIFICATION DANS LA BASE
    if (appointment.user_id) {
      const { v4: uuidv4 } = require('uuid');
      const notification = await Notification.create({
        id: uuidv4(),
        user_id: appointment.user_id,
        type: 'appointment_confirmed',
        title: '✅ Appointment Confirmed',
        message: `Your VIP appointment for ${appointment.service?.name || 'service'} on ${new Date(appointment.scheduled_time).toLocaleString()} has been CONFIRMED.`,
        is_read: false,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      
      // ✅ ÉMETTRE VIA WEBSOCKET VERS LE CLIENT SPECIFIQUE
      if (global.io) {
        // Émettre à la room spécifique de l'utilisateur
        global.io.to(`user_${appointment.user_id}`).emit('new_notification', notification);
        global.io.to(`appointment_${appointment.user_id}`).emit('appointment_confirmed', {
          appointmentId: id,
          status: 'confirmed',
          message: notification.message
        });
        
        // Émettre globalement aussi
        global.io.emit('notification_created', {
          userId: appointment.user_id,
          notification: notification
        });
        
        console.log(`📢 WebSocket: Notification sent to user_${appointment.user_id}`);
      }
    }
    
    res.json({ success: true, message: 'Appointment confirmed' });
    
  } catch (error) {
    console.error('Error confirming appointment:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Annuler un rendez-vous (AVEC NOTIFICATION WEBSOCKET)
router.put('/appointments/:id/cancel', async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const appointment = await Appointment.findByPk(id, {
      include: [
        { model: User, as: 'client' },
        { model: Service, as: 'service' }
      ]
    });
    
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }
    
    const cancelReason = reason || 'Cancelled by admin';
    
    await appointment.update({
      status: 'cancelled',
      confirmation_status: 'cancelled',
      cancelled_at: new Date(),
      cancellation_reason: cancelReason
    });
    
    // ✅ CRÉER LA NOTIFICATION D'ANNULATION
    if (appointment.user_id) {
      const { v4: uuidv4 } = require('uuid');
      const notification = await Notification.create({
        id: uuidv4(),
        user_id: appointment.user_id,
        type: 'appointment_cancelled',
        title: '❌ Appointment Cancelled',
        message: `Your VIP appointment for ${appointment.service?.name || 'service'} on ${new Date(appointment.scheduled_time).toLocaleString()} has been CANCELLED. Reason: ${cancelReason}`,
        is_read: false,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      
      // ✅ ÉMETTRE VIA WEBSOCKET
      if (global.io) {
        global.io.to(`user_${appointment.user_id}`).emit('new_notification', notification);
        global.io.to(`appointment_${appointment.user_id}`).emit('appointment_cancelled', {
          appointmentId: id,
          status: 'cancelled',
          reason: cancelReason,
          message: notification.message
        });
        
        console.log(`📢 WebSocket: Cancellation sent to user_${appointment.user_id}`);
      }
    }
    
    res.json({ success: true, message: 'Appointment cancelled' });
    
  } catch (error) {
    console.error('Error cancelling appointment:', error);
    res.status(500).json({ success: false, error: error.message });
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



module.exports = router;