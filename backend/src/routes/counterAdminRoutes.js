const express = require('express');
const router = express.Router();
const { Ticket, Counter, Appointment, Service, User, Advisor, Notification } = require('../models');
const { Op } = require('sequelize');
const { v4: uuidv4 } = require('uuid');


// Test route
router.get('/test-db', async (req, res) => {
  try {
    const { sequelize } = require('../config/database');
    const [results] = await sequelize.query('SELECT * FROM appointments');
    res.json({ success: true, count: results.length, data: results });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
});

router.get('/test', (req, res) => {
  res.json({ success: true, message: 'Counter admin route is working!' });
});

// GET ALL APPOINTMENTS
router.get('/appointments', async (req, res) => {
  try {
    console.log('📡 Fetching ALL appointments...');
    const appointments = await Appointment.findAll({
      order: [['createdAt', 'DESC']]
    });
    console.log(`✅ Found ${appointments.length} appointments`);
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

// ✅ CONFIRM APPOINTMENT - COMPLETELY REWRITTEN WITH NO TITLE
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
    
    // Update appointment
    await appointment.update({
      advisor_id: advisorId || null,
      status: 'confirmed',
      confirmation_status: 'confirmed',
      confirmed_at: new Date()
    });
    
    // Create notification - ABSOLUTELY NO TITLE FIELD ANYWHERE
    if (appointment.user_id) {

      const formattedDate = new Date(appointment.scheduled_time).toLocaleString();
      const serviceName = appointment.service?.name || 'your service';
      
      // Direct SQL insert to bypass Sequelize completely
      const { sequelize } = require('../config/database');
      await sequelize.query(
        `INSERT INTO notifications (id, user_id, type, message, is_read, createdAt, updatedAt) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        {
          replacements: [
            uuidv4(),
            appointment.user_id,
            'appointment_confirmed',
            `✅ Your VIP appointment for ${serviceName} on ${formattedDate} has been CONFIRMED.`,
            false,
            new Date(),
            new Date()
          ]

        }
      );
      
      console.log(`✅ Notification created for user ${appointment.user_id}`);
    }
    
    // WebSocket notification
    if (global.io) {
      global.io.emit('appointment_updated', { 
        appointmentId: id, 
        status: 'confirmed' 
      });
      if (appointment.user_id) {
        global.io.to(`user_${appointment.user_id}`).emit('appointment_confirmed', {
          appointmentId: id,
          status: 'confirmed'
        });
      }
      console.log(`📢 WebSocket: confirmed event sent for appointment ${id}`);
    }
    
    res.json({ success: true, message: 'Appointment confirmed' });
    
  } catch (error) {
    console.error('❌ Error confirming appointment:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ✅ CANCEL APPOINTMENT - COMPLETELY REWRITTEN WITH NO TITLE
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
    
    // Create notification using direct SQL - NO TITLE
    if (appointment.user_id) {

      const formattedDate = new Date(appointment.scheduled_time).toLocaleString();
      const serviceName = appointment.service?.name || 'your service';
      
      const { sequelize } = require('../config/database');
      await sequelize.query(
        `INSERT INTO notifications (id, user_id, type, message, is_read, createdAt, updatedAt) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        {
          replacements: [
            uuidv4(),
            appointment.user_id,
            'appointment_cancelled',
            `❌ Your VIP appointment for ${serviceName} on ${formattedDate} has been CANCELLED. Reason: ${cancelReason}`,
            false,
            new Date(),
            new Date()
          ]
        }
      );
      
      console.log(`✅ Cancellation notification created for user ${appointment.user_id}`);
    }
    

    // WebSocket notification
    if (global.io) {
      global.io.emit('appointment_updated', { 
        appointmentId: id, 
        status: 'cancelled' 
      });
      if (appointment.user_id) {
        global.io.to(`user_${appointment.user_id}`).emit('appointment_cancelled', {
          appointmentId: id,
          status: 'cancelled',
          reason: cancelReason
        });
      }
      console.log(`📢 WebSocket: cancelled event sent for appointment ${id}`);
    }
    
    res.json({ success: true, message: 'Appointment cancelled' });
    
  } catch (error) {
    console.error('❌ Error cancelling appointment:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});


module.exports = router;