const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employeeController');
const { authMiddleware, requireEmployee } = require('../middlewares/auth');

// All routes require employee authentication
router.use(authMiddleware);
router.use(requireEmployee);

// Employee dashboard
router.get('/dashboard', employeeController.getDashboard);

router.get('/my-counter', employeeController.getMyCounter);

// Ticket operations
router.post('/call-next', employeeController.callNextTicket);
router.post('/start-serving', employeeController.startServing);
router.post('/complete', employeeController.completeService);
router.post('/missed', employeeController.markAsMissed);

module.exports = router;