const { Service, Counter, Agency, User, Ticket, Appointment, Advisor, Notification } = require('../models');
const { Op } = require('sequelize');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const adminController = {
  // Dashboard
  getDashboard: async (req, res) => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const [
        totalServices,
        totalCounters,
        totalAgencies,
        totalUsers,
        ticketsToday
      ] = await Promise.all([
        Service.count(),
        Counter.count(),
        Agency.count(),
        User.count(),
        Ticket.count({ where: { createdAt: { [Op.gte]: today } } })
      ]);

      res.json({
        success: true,
        data: { totalServices, totalCounters, totalAgencies, totalUsers, ticketsToday }
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // ===== SERVICES =====
  getServices: async (req, res) => {
    try {
      const services = await Service.findAll();
      res.json({ success: true, services });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  createService: async (req, res) => {
    try {
      const { code, name, description, estimated_time, is_active } = req.body;
      
      const service = await Service.create({
        id: uuidv4(),
        code,
        name,
        description,
        estimated_time: estimated_time || 15,
        is_active: is_active !== undefined ? is_active : true,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      
      res.status(201).json({ success: true, service });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  updateService: async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const service = await Service.findByPk(id);
      if (!service) {
        return res.status(404).json({ success: false, error: 'Service not found' });
      }
      
      updates.updatedAt = new Date();
      await service.update(updates);
      
      res.json({ success: true, service });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  deleteService: async (req, res) => {
    try {
      const { id } = req.params;
      
      const tickets = await Ticket.count({ where: { service_id: id } });
      if (tickets > 0) {
        return res.status(400).json({ 
          success: false, 
          error: 'Cannot delete service with existing tickets' 
        });
      }
      
      await Service.destroy({ where: { id } });
      res.json({ success: true, message: 'Service deleted' });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // ===== COMPTEURS =====
  getCounters: async (req, res) => {
    try {
      const counters = await Counter.findAll({
        include: [
          { model: User, as: 'counterEmployee', attributes: ['id', 'first_name', 'last_name'] }
        ]
      });
      res.json({ success: true, counters });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  createCounter: async (req, res) => {
    try {
      const { number, name, status, services, location, agency_id } = req.body;
      
      const counter = await Counter.create({
        id: uuidv4(),
        number,
        name: name || `Counter ${number}`,
        status: status || 'inactive',
        services: services || [],
        location: location || 'Main Hall',
        agency_id,
        is_active: true,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      
      res.status(201).json({ success: true, counter });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  updateCounter: async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const counter = await Counter.findByPk(id);
      if (!counter) {
        return res.status(404).json({ success: false, error: 'Counter not found' });
      }
      
      updates.updatedAt = new Date();
      await counter.update(updates);
      
      res.json({ success: true, counter });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  deleteCounter: async (req, res) => {
    try {
      const { id } = req.params;
      
      const tickets = await Ticket.count({ where: { counter_id: id } });
      if (tickets > 0) {
        return res.status(400).json({ 
          success: false, 
          error: 'Cannot delete counter with existing tickets' 
        });
      }
      
      await Counter.destroy({ where: { id } });
      res.json({ success: true, message: 'Counter deleted' });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // ===== AGENCES =====
  getAgencies: async (req, res) => {
    try {
      const agencies = await Agency.findAll();
      res.json({ success: true, data: agencies });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  createAgency: async (req, res) => {
    try {
      const agency = await Agency.create({
        id: uuidv4(),
        ...req.body,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      res.status(201).json({ success: true, data: agency });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  updateAgency: async (req, res) => {
    try {
      const { id } = req.params;
      const agency = await Agency.findByPk(id);
      if (!agency) {
        return res.status(404).json({ success: false, error: 'Agency not found' });
      }
      await agency.update(req.body);
      res.json({ success: true, data: agency });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  deleteAgency: async (req, res) => {
    try {
      const { id } = req.params;
      await Agency.update({ is_active: false }, { where: { id } });
      res.json({ success: true, message: 'Agency deactivated' });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // ===== GESTION DES RENDEZ-VOUS VIP =====
  getPendingAppointments: async (req, res) => {
    try {
      const appointments = await Appointment.findAll({
        where: { confirmation_status: 'pending' },
        include: [
          { model: User, as: 'client', attributes: ['id', 'first_name', 'last_name', 'email'] },
          { model: Service, as: 'service', attributes: ['id', 'name', 'code'] },
          { model: Advisor, as: 'advisor', include: [{ model: User, as: 'user', attributes: ['id', 'first_name', 'last_name'] }] }
        ],
        order: [['scheduled_time', 'ASC']]
      });
      res.json({ success: true, appointments: appointments || [] });
    } catch (error) {
      console.error('❌ Error getting pending appointments:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // Confirmer un rendez-vous (AVEC NOTIFICATION)
// Confirmer un rendez-vous (AVEC NOTIFICATION ET WEBSOCKET)
confirmAppointment: async (req, res) => {
  try {
    const { id } = req.params;
    const { advisorId } = req.body;
    
    console.log('📝 Confirming appointment:', id, 'with advisor:', advisorId);
    
    const appointment = await Appointment.findByPk(id, {
      include: [
        { model: User, as: 'client', attributes: ['id', 'email', 'first_name', 'last_name'] },
        { model: Service, as: 'service', attributes: ['id', 'name', 'code'] }
      ]
    });
    
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }
    
    console.log('📋 Appointment found - User ID:', appointment.user_id);
    
    let advisorName = '';
    let advisorUser = null;
    if (advisorId) {
      const advisor = await Advisor.findByPk(advisorId, {
        include: [{ model: User, as: 'user', attributes: ['first_name', 'last_name'] }]
      });
      if (advisor) {
        advisorUser = advisor.user;
        advisorName = `${advisor.user.first_name} ${advisor.user.last_name}`;
      }
    }
    
    await appointment.update({
      confirmation_status: 'confirmed',
      status: 'confirmed', 
      advisor_id: advisorId || null,
      confirmed_at: new Date()
    });
    
    // ✅ CREATE NOTIFICATION FOR VIP CLIENT
    if (appointment.user_id) {
      const formattedDate = new Date(appointment.scheduled_time).toLocaleString();
      const serviceName = appointment.service?.name || 'your service';
      
      const notificationMessage = `✅ Your VIP appointment for ${serviceName} on ${formattedDate} has been confirmed${advisorName ? ` with ${advisorName}` : ''}.`;
      
      const notification = await Notification.create({
        id: uuidv4(),
        user_id: appointment.user_id,
        type: 'appointment_confirmed',
        title: '✅ Appointment Confirmed',
        message: notificationMessage,
        is_read: false,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      
      console.log(`✅ Notification created with ID: ${notification.id}`);
      
      // ✅ EMIT WEBSOCKET EVENT - CRITICAL
      if (global.io) {
        // Emit to the specific user's room
        global.io.to(`user_${appointment.user_id}`).emit('new_notification', notification);
        global.io.to(`appointment_${appointment.user_id}`).emit('appointment_confirmed', {
          appointmentId: id,
          status: 'confirmed',
          message: notificationMessage
        });
        
        // Also emit globally for debugging
        global.io.emit('notification_created', {
          userId: appointment.user_id,
          notification: notification
        });
        
        console.log(`📢 WebSocket: Notification emitted to user ${appointment.user_id}`);
      }
    }
    
    res.json({ 
      success: true, 
      message: 'Appointment confirmed successfully'
    });
    
  } catch (error) {
    console.error('❌ Error confirming appointment:', error);
    res.status(500).json({ success: false, error: error.message });
  }
},

// Annuler un rendez-vous (AVEC NOTIFICATION ET WEBSOCKET)
cancelAppointment: async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const appointment = await Appointment.findByPk(id, {
      include: [
        { model: User, as: 'client', attributes: ['id', 'email', 'first_name', 'last_name'] },
        { model: Service, as: 'service', attributes: ['id', 'name', 'code'] }
      ]
    });
    
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }
    
    const cancelReason = reason || 'Cancelled by admin';
    
    await appointment.update({
      confirmation_status: 'cancelled',
      status: 'cancelled',
      cancelled_at: new Date(),
      cancellation_reason: cancelReason
    });
    
    // ✅ CREATE NOTIFICATION FOR VIP CLIENT
    if (appointment.user_id) {
      const formattedDate = new Date(appointment.scheduled_time).toLocaleString();
      const serviceName = appointment.service?.name || 'your service';
      
      const notificationMessage = `❌ VIP Appointment Cancelled. Your appointment for ${serviceName} on ${formattedDate} has been cancelled. Reason: ${cancelReason}`;
      
      const notification = await Notification.create({
        id: uuidv4(),
        user_id: appointment.user_id,
        type: 'appointment_cancelled',
        title: '❌ Appointment Cancelled',
        message: notificationMessage,
        is_read: false,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      
      console.log(`📧 Cancellation notification created for client ${appointment.user_id}`);
      
      // ✅ EMIT WEBSOCKET EVENT - CRITICAL
      if (global.io) {
        // Emit to the specific user's room
        global.io.to(`user_${appointment.user_id}`).emit('new_notification', notification);
        global.io.to(`appointment_${appointment.user_id}`).emit('appointment_cancelled', {
          appointmentId: id,
          status: 'cancelled',
          reason: cancelReason,
          message: notificationMessage
        });
        
        // Also emit globally for debugging
        global.io.emit('notification_created', {
          userId: appointment.user_id,
          notification: notification
        });
        
        console.log(`📢 WebSocket: Cancellation notification emitted to user ${appointment.user_id}`);
      }
    }
    
    res.json({ 
      success: true, 
      message: 'Appointment cancelled successfully' 
    });
    
  } catch (error) {
    console.error('❌ Error cancelling appointment:', error);
    res.status(500).json({ success: false, error: error.message });
  }
},

  // ===== UTILISATEURS =====
  getUsers: async (req, res) => {
    try {
      const users = await User.findAll({
        attributes: { exclude: ['password'] },
        order: [['createdAt', 'DESC']]
      });
      res.json({ success: true, data: { users } });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  createUser: async (req, res) => {
    try {
      const { email, password, first_name, last_name, role, phone } = req.body;
      
      const existingUser = await User.findOne({ where: { email } });
      if (existingUser) {
        return res.status(400).json({ success: false, error: 'Email already exists' });
      }
      
      const hashedPassword = await bcrypt.hash(password || '123456', 10);
      
      const user = await User.create({
        id: uuidv4(),
        email,
        password: hashedPassword,
        first_name,
        last_name,
        role: role || 'employee',
        phone,
        is_active: true,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      
      const userResponse = user.toJSON();
      delete userResponse.password;
      
      res.status(201).json({ success: true, user: userResponse });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  updateUser: async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      if (updates.password) {
        updates.password = await bcrypt.hash(updates.password, 10);
      }
      
      const user = await User.findByPk(id);
      if (!user) {
        return res.status(404).json({ success: false, error: 'User not found' });
      }
      
      await user.update(updates);
      
      const userResponse = user.toJSON();
      delete userResponse.password;
      
      res.json({ success: true, user: userResponse });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  deleteUser: async (req, res) => {
    try {
      const { id } = req.params;
      await User.destroy({ where: { id } });
      res.json({ success: true, message: 'User deleted' });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  resetPassword: async (req, res) => {
    try {
      const { id } = req.params;
      const hashedPassword = await bcrypt.hash('123456', 10);
      await User.update({ password: hashedPassword }, { where: { id } });
      res.json({ success: true, message: 'Password reset to 123456' });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // ===== RAPPORTS =====
  generateReport: async (req, res) => {
    try {
      const { startDate, endDate, reportType = 'daily' } = req.body;
      
      const tickets = await Ticket.findAll({
        where: {
          createdAt: { [Op.between]: [new Date(startDate), new Date(endDate)] }
        },
        include: [
          { model: Service, as: 'ticketService' },
          { model: Counter, as: 'ticketCounter' },
          { model: User, as: 'servingEmployee' }
        ]
      });
      
      res.json({
        success: true,
        report: {
          period: { start: startDate, end: endDate },
          type: reportType,
          total: tickets.length,
          tickets: tickets.slice(0, 100)
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
};

module.exports = adminController;