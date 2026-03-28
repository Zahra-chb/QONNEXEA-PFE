// backend/src/routes/superAdminRoutes.js

const express = require('express');
const router = express.Router();
const superAdminController = require('../controllers/superAdminController');

// Dashboard
router.get('/dashboard', superAdminController.getDashboard);

// Agencies
router.get('/agencies', superAdminController.getAgencies);
router.post('/agencies', superAdminController.createAgency);
router.put('/agencies/:id', superAdminController.updateAgency);
router.delete('/agencies/:id', superAdminController.deleteAgency);

// Services
router.get('/services', superAdminController.getServices);
router.post('/services', superAdminController.createService);
router.put('/services/:id', superAdminController.updateService);
router.delete('/services/:id', superAdminController.deleteService);

// Counters
router.get('/counters', superAdminController.getCounters);
router.post('/counters', superAdminController.createCounter);
router.put('/counters/:id', superAdminController.updateCounter);
router.delete('/counters/:id', superAdminController.deleteCounter);

// Users
router.get('/users', superAdminController.getUsers);
router.post('/users', superAdminController.createUser);
router.put('/users/:id', superAdminController.updateUser);
router.delete('/users/:id', superAdminController.deleteUser);
router.post('/users/:id/reset-password', superAdminController.resetPassword);

// Reports
router.post('/reports', superAdminController.generateReport);

module.exports = router;