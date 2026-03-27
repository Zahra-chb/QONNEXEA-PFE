// backend/src/controllers/superAdminController.js

const { User, Agency, Service, Counter, Ticket } = require('../models');
const { Op } = require('sequelize');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const superAdminController = {
  // Dashboard
  getDashboard: async (req, res) => {
    try {
      const [totalAgencies, totalServices, totalCounters, totalUsers] = await Promise.all([
        Agency.count(),
        Service.count(),
        Counter.count(),
        User.count()
      ]);
      
      res.json({
        success: true,
        data: { totalAgencies, totalServices, totalCounters, totalUsers }
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // Agencies
  getAgencies: async (req, res) => {
    try {
      const agencies = await Agency.findAll({
        order: [['createdAt', 'DESC']]
      });
      res.json({ success: true, data: agencies });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  createAgency: async (req, res) => {
    try {
      const { code, name, address, city, is_active } = req.body;
      
      const existingAgency = await Agency.findOne({ where: { code } });
      if (existingAgency) {
        return res.status(400).json({ success: false, error: 'Agency code already exists' });
      }
      
      const agency = await Agency.create({
        id: uuidv4(),
        code,
        name,
        address: address || '',
        city: city || '',
        is_active: is_active !== undefined ? is_active : true,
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
      const updates = req.body;
      
      const agency = await Agency.findByPk(id);
      if (!agency) {
        return res.status(404).json({ success: false, error: 'Agency not found' });
      }
      
      updates.updatedAt = new Date();
      await agency.update(updates);
      
      res.json({ success: true, data: agency });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  deleteAgency: async (req, res) => {
    try {
      const { id } = req.params;
      
      await Agency.destroy({ where: { id } });
      res.json({ success: true, message: 'Agency deleted successfully' });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // Services
  getServices: async (req, res) => {
    try {
      const services = await Service.findAll({
        order: [['code', 'ASC']]
      });
      res.json({ success: true, services });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  createService: async (req, res) => {
    try {
      const { code, name, estimated_time } = req.body;
      
      const existingService = await Service.findOne({ where: { code } });
      if (existingService) {
        return res.status(400).json({ success: false, error: 'Service code already exists' });
      }
      
      const service = await Service.create({
        id: uuidv4(),
        code,
        name,
        estimated_time: estimated_time || 15,
        is_active: true,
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
      
      await service.update(updates);
      res.json({ success: true, service });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  deleteService: async (req, res) => {
    try {
      const { id } = req.params;
      await Service.destroy({ where: { id } });
      res.json({ success: true, message: 'Service deleted' });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // Counters
  getCounters: async (req, res) => {
    try {
      const counters = await Counter.findAll({
        include: [
          { model: User, as: 'counterEmployee', attributes: ['id', 'first_name', 'last_name'] }
        ],
        order: [['number', 'ASC']]
      });
      res.json({ success: true, counters });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  createCounter: async (req, res) => {
    try {
      const { number, name, location } = req.body;
      
      const existingCounter = await Counter.findOne({ where: { number } });
      if (existingCounter) {
        return res.status(400).json({ success: false, error: `Counter ${number} already exists` });
      }
      
      const counter = await Counter.create({
        id: uuidv4(),
        number,
        name: name || `Counter ${number}`,
        location: location || 'Main Hall',
        status: 'inactive',
        is_active: true,
        services: [],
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
      
      await counter.update(updates);
      res.json({ success: true, counter });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  deleteCounter: async (req, res) => {
    try {
      const { id } = req.params;
      await Counter.destroy({ where: { id } });
      res.json({ success: true, message: 'Counter deleted' });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // Users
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
        phone: phone || null,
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

  generateReport: async (req, res) => {
    try {
      const { startDate, endDate } = req.body;
      
      const tickets = await Ticket.findAll({
        where: {
          createdAt: {
            [Op.between]: [new Date(startDate), new Date(endDate)]
          }
        },
        include: [
          { model: Service, as: 'ticketService' },
          { model: Counter, as: 'ticketCounter' }
        ]
      });
      
      res.json({
        success: true,
        report: {
          total: tickets.length,
          tickets: tickets.slice(0, 100)
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
};

module.exports = superAdminController;