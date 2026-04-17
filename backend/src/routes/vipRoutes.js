// backend/src/routes/vipRoutes.js

const express = require('express');
const router = express.Router();
const { Appointment, Ticket, Service, Advisor, User } = require('../models');
const { authMiddleware } = require('../middlewares/auth');
const { Op } = require('sequelize');
const { v4: uuidv4 } = require('uuid');

// Get advisors list
router.get('/advisors', async (req, res) => {
  try {
    const advisors = await Advisor.findAll({
      where: { is_available: true },
      include: [{
        model: User,
        as: 'user',
        attributes: ['id', 'first_name', 'last_name']
      }]
    });
    
    res.json({ success: true, advisors });
  } catch (error) {
    console.error('Error loading advisors:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get available slots
// Get available slots - FIXED VERSION
router.get('/available-slots', authMiddleware, async (req, res) => {
  try {
    const { date, serviceId } = req.query;
    
    if (!date || !serviceId) {
      return res.status(400).json({ success: false, error: 'Date and serviceId required' });
    }
    
    console.log(`🔍 Checking available slots for date: ${date}, serviceId: ${serviceId}`);
    
    // Get ALL appointments for this date that are NOT cancelled
    const bookedAppointments = await Appointment.findAll({
      where: {
        scheduled_time: {
          [Op.between]: [`${date} 00:00:00`, `${date} 23:59:59`]
        },
        status: { [Op.not]: 'cancelled' }  // Exclude cancelled appointments only
      }
    });
    
    // Extract booked times
    const bookedTimes = bookedAppointments.map(apt => {
      const time = new Date(apt.scheduled_time);
      return `${time.getHours().toString().padStart(2,'0')}:${time.getMinutes().toString().padStart(2,'0')}`;
    });
    
    console.log('📊 Booked slots:', bookedTimes);
    
    // Return the list of booked slots (frontend will hide these)
    res.json({ 
      success: true, 
      bookedSlots: bookedTimes,
      availableSlots: getAllAvailableSlots(bookedTimes) // Optional: send available slots too
    });
    
  } catch (error) {
    console.error('Error loading slots:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Helper function to get all available slots
function getAllAvailableSlots(bookedTimes) {
  const allSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'];
  return allSlots.filter(slot => !bookedTimes.includes(slot));
}

// Create appointment (VIP only) - COMPLETE VERSION
router.post('/appointment/create', authMiddleware, async (req, res) => {
  try {
    const { serviceId, scheduledTime, notes } = req.body;
    const userId = req.user.id;
    
    console.log('📝 Creating appointment for user:', userId);
    
    // Check if user is VIP
    const user = await User.findByPk(userId);
    
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    console.log('User from DB - role:', user.role, 'is_vip:', user.is_vip);
    
    // Check VIP status - allow both is_vip flag and vip_client role
    const isVIP = (user.is_vip === 1 || user.is_vip === true || user.role === 'vip_client');
    
    if (!isVIP) {
      console.log('❌ VIP access denied for user:', userId);
      return res.status(403).json({ 
        success: false, 
        error: 'VIP access required' 
      });
    }
    
    console.log('✅ VIP access granted');
    
    // Check service exists
    const service = await Service.findByPk(serviceId);
    if (!service) {
      return res.status(404).json({ success: false, error: 'Service not found' });
    }
    
    // Check if time slot is already booked
    const existingAppointment = await Appointment.findOne({
      where: {
        service_id: serviceId,
        scheduled_time: scheduledTime,
        status: { [Op.in]: ['pending', 'confirmed'] }
      }
    });
    
    if (existingAppointment) {
      return res.status(409).json({ 
        success: false, 
        error: 'This time slot is already booked. Please choose another time.' 
      });
    }
    
    // Create appointment
    const appointment = await Appointment.create({
      id: uuidv4(),
      user_id: userId,
      service_id: serviceId,
      scheduled_time: scheduledTime,
      notes: notes || null,
      status: 'pending',
      confirmation_status: 'pending',
      type: 'vip',
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    console.log('✅ Appointment created:', appointment.id);
    
    // Emit WebSocket event for real-time update
    if (global.io) {
      global.io.emit('appointment_created', {
        appointmentId: appointment.id,
        userId: userId,
        scheduledTime: scheduledTime,
        serviceName: service.name
      });
      console.log('📢 WebSocket: appointment_created emitted');
    }
    
    res.status(201).json({
      success: true,
      message: 'Appointment request sent successfully. You will be notified once confirmed.',
      appointment: {
        id: appointment.id,
        scheduled_time: appointment.scheduled_time,
        status: appointment.confirmation_status
      }
    });
    
  } catch (error) {
    console.error('Error creating appointment:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get user's appointments
router.get('/appointments', authMiddleware, async (req, res) => {
  try {
    const appointments = await Appointment.findAll({
      where: { user_id: req.user.id },  // ✅ C'est correct ! Filtre par user_id
      include: [
        { model: Service, as: 'service', attributes: ['id', 'name', 'code'] },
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
      order: [['scheduled_time', 'DESC']]
    });
    
    res.json({ success: true, appointments });
  } catch (error) {
    console.error('Error loading appointments:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;