// backend/src/routes/vipRoutes.js

const express = require('express');
const router = express.Router();
const { Appointment, Ticket, Service, Advisor, User } = require('../models');
const { authMiddleware } = require('../middlewares/auth');
const { Op } = require('sequelize');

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
router.get('/available-slots', authMiddleware, async (req, res) => {
  try {
    const { date, serviceId } = req.query;
    
    if (!date || !serviceId) {
      return res.status(400).json({ success: false, error: 'Date and serviceId required' });
    }
    
    // Get booked appointments for this date
    const bookedAppointments = await Appointment.findAll({
      where: {
        scheduled_time: {
          [Op.between]: [`${date} 00:00:00`, `${date} 23:59:59`]
        },
        service_id: serviceId,
        status: { [Op.ne]: 'cancelled' }
      }
    });
    
    const bookedTimes = bookedAppointments.map(apt => {
      const time = new Date(apt.scheduled_time);
      return `${time.getHours().toString().padStart(2,'0')}:${time.getMinutes().toString().padStart(2,'0')}`;
    });
    
    res.json({ success: true, bookedSlots: bookedTimes });
    
  } catch (error) {
    console.error('Error loading slots:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create appointment (VIP only)
router.post('/appointment/create', authMiddleware, async (req, res) => {
  try {
    const { serviceId, scheduledTime, notes } = req.body;
    const userId = req.user.id;
    
    // Check if user is VIP
    const user = await User.findByPk(userId);
    if (!user.is_vip && user.role !== 'vip_client') {
      return res.status(403).json({ success: false, error: 'VIP access required' });
    }
    
    // Check service exists
    const service = await Service.findByPk(serviceId);
    if (!service) {
      return res.status(404).json({ success: false, error: 'Service not found' });
    }
    
    // Create appointment
    const appointment = await Appointment.create({
      user_id: userId,
      service_id: serviceId,
      scheduled_time: scheduledTime,
      notes,
      status: 'pending',
      confirmation_status: 'pending'
    });
    
    res.status(201).json({
      success: true,
      message: 'Appointment request sent',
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
      where: { user_id: req.user.id },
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