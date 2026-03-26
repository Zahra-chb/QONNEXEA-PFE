// backend/src/routes/superAdminRoutes.js

const express = require('express');
const router = express.Router();
const { authMiddleware, requireSuperAdmin } = require('../middlewares/auth');
const superAdminController = require('../controllers/superAdminController');

// All routes require authentication
router.use(authMiddleware);
router.use(requireSuperAdmin);

// Dashboard
router.get('/dashboard', superAdminController.getDashboard);

// Agencies
router.get('/agencies', superAdminController.getAgencies);
router.post('/agencies', superAdminController.createAgency);
router.put('/agencies/:id', superAdminController.updateAgency);
router.delete('/agencies/:id', superAdminController.deleteAgency);  // ← MAKE SURE THIS EXISTS

// Services
router.get('/services', superAdminController.getServices);
router.post('/services', superAdminController.createService);
router.put('/services/:id', superAdminController.updateService);
router.delete('/services/:id', superAdminController.deleteService);  // ← MAKE SURE THIS EXISTS

// Counters
router.get('/counters', superAdminController.getCounters);
router.post('/counters', superAdminController.createCounter);
router.put('/counters/:id', superAdminController.updateCounter);
router.delete('/counters/:id', superAdminController.deleteCounter);  // ← MAKE SURE THIS EXISTS

// Users
router.get('/users', superAdminController.getUsers);
router.post('/users', superAdminController.createUser);
router.put('/users/:id', superAdminController.updateUser);
router.delete('/users/:id', superAdminController.deleteUser);  // ← MAKE SURE THIS EXISTS
router.post('/users/:id/reset-password', superAdminController.resetPassword);

// Reports
router.post('/reports', superAdminController.generateReport);

module.exports = router;