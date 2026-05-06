// backend/src/server.js

const express = require('express');
const cors = require('cors');
const compression = require('compression');
const helmet = require('helmet');
const xss = require('xss-clean');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const responseTime = require('response-time');
const http = require('http');
const { Server } = require('socket.io');

//const QueueNotificationService = require('./services/queueNotificationService');
require('dotenv').config();

const cron = require('node-cron');

// Add this at the top of your server.js
console.log('Server time:', new Date().toString());
console.log('Server timezone offset:', new Date().getTimezoneOffset());

const { User, Service, Ticket, Counter, Notification, Appointment, Advisor } = require('./models');

// Import des routes
const employeeRoutes = require('./routes/employeeRoutes');
const adminRoutes = require('./routes/adminRoutes');
const notificationScheduler = require('./services/notificationScheduler');
const TicketCleanupService = require('./services/ticketCleanupService');
const vipRoutes = require('./routes/vipRoutes');
const queueRoutes = require('./routes/queueRoutes');
const statsRoutes = require('./routes/statsRoutes');
const authRoutes = require('./routes/authRoutes');
const counterAdminRoutes = require('./routes/counterAdminRoutes');
const publicRoutes = require('./routes/publicRoutes');
const faqRoutes = require('./routes/faqRoutes');
const priorityRoutes = require('./routes/priorityRoutes');
const ticketRoutes = require('./routes/ticketRoutes');
const { sequelize } = require('./config/database');

// ==================== SÉQUENCE GLOBALE POUR TICKETS SÉQUENTIELS ====================
let globalSequence = null;
let lastSequenceDate = null;

async function getNextGlobalSequence() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Vérifier si on a changé de jour
  const todayStr = today.toISOString().split('T')[0];
  
  if (lastSequenceDate !== todayStr) {
    // Chercher le dernier ticket créé aujourd'hui
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const lastTicket = await Ticket.findOne({
      where: {
        createdAt: { [Op.between]: [today, tomorrow] }
      },
      order: [['createdAt', 'DESC']]
    });
    
    if (lastTicket && lastTicket.ticket_number) {
      const match = lastTicket.ticket_number.match(/\d+$/);
      if (match) {
        globalSequence = parseInt(match[0]);
      } else {
        globalSequence = 0;
      }
    } else {
      globalSequence = 0;
    }
    lastSequenceDate = todayStr;
  }
  
  globalSequence++;
  return globalSequence;
}

const surveyRoutes = require('./routes/surveyRoutes');
const superAdminRoutes = require('./routes/superAdminRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
      'https://qonnexa-frontend-807930488959.europe-west9.run.app',
      'https://qonnexa-backend-807930488959.europe-west9.run.app'
    ],
    credentials: true
  }
});

// Make io accessible globally
global.io = io;
const sentQueueNotifications = new Set();
// Socket.io connection handling
// Socket.io connection handling
io.on('connection', (socket) => {
  socket.on('track-ticket', (ticketNumber) => {
  console.log(`👀 Client tracking ticket: ${ticketNumber}`);
  console.log(`📡 Socket ${socket.id} joining room ticket-${ticketNumber}`);
  socket.join(`ticket-${ticketNumber}`);
  
  // Vérifier combien de sockets sont dans la room
  const room = io.sockets.adapter.rooms.get(`ticket-${ticketNumber}`);
  console.log(`📊 Room ticket-${ticketNumber} has ${room ? room.size : 0} clients`);
});
  console.log('🟢 Client connected:', socket.id);
  
  // Get user ID from token
  const token = socket.handshake.auth.token;
  if (token) {
    try {
      const jwt = require('jsonwebtoken');
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'bank-queue-dev-secret-2024');
      const userId = decoded.userId;
      
      // Join user to their personal room
      socket.join(`user_${userId}`);
      socket.join(`appointment_${userId}`);
      console.log(`📡 User ${userId} joined appointment room`);
    } catch (err) {
      console.log('Invalid token for socket connection');
    }
  }
  
  // ✅ ADD THIS - Handle ticket tracking
  socket.on('track-ticket', (ticketNumber) => {
    console.log(`👀 Client tracking ticket: ${ticketNumber}`);
    socket.join(`ticket-${ticketNumber}`);
  });
  
  // ✅ ADD THIS - Handle untracking ticket
  socket.on('untrack-ticket', (ticketNumber) => {
    console.log(`👋 Client stopped tracking ticket: ${ticketNumber}`);
    socket.leave(`ticket-${ticketNumber}`);
  });
  
  socket.on('track-appointments', (userId) => {
    console.log(`👀 Client tracking appointments for user: ${userId}`);
    socket.join(`appointment_${userId}`);
  });
  
  socket.on('disconnect', () => {
    console.log('🔴 Client disconnected:', socket.id);
  });
});
// Function to broadcast ticket updates
// Function to broadcast ticket updates
const broadcastTicketUpdate = async (ticketNumber) => {
  try {
    const { Ticket, Service, Counter, Notification } = require('./models');
    const { Op } = require('sequelize');
    // ==================== FONCTIONS POUR LES NOTIFICATIONS ====================
function wasQueueNotificationSent(ticketNumber, threshold) {
  const key = `${ticketNumber}_${threshold}`;
  return sentQueueNotifications.has(key);
}

function markQueueNotificationAsSent(ticketNumber, threshold) {
  const key = `${ticketNumber}_${threshold}`;
  sentQueueNotifications.add(key);
}
    const { v4: uuidv4 } = require('uuid');
    
    // Get fresh ticket data
    const ticket = await Ticket.findOne({
      where: { ticket_number: ticketNumber },
      include: [
        { model: Service, as: 'ticketService' },
        { model: Counter, as: 'ticketCounter' }
      ]
    });
    
    if (!ticket) return;
    
    // Calculate real-time position
    const position = await Ticket.count({
      where: {
        status: 'waiting',
        createdAt: { [Op.lt]: ticket.createdAt }
      }
    }) + 1;
    
    const peopleAhead = position - 1;
    
    // Calculate wait time
    const waitingTickets = await Ticket.findAll({
      where: {
        service_id: ticket.service_id,
        status: 'waiting',
        createdAt: { [Op.lt]: ticket.createdAt }
      },
      order: [['createdAt', 'ASC']]
    });
    
    const completedTickets = await Ticket.findAll({
      where: {
        service_id: ticket.service_id,
        status: 'completed',
        actual_service_time: { [Op.ne]: null }
      },
      limit: 50,
      order: [['completed_at', 'DESC']]
    });
    
    let avgServiceTime = 15;
    if (completedTickets.length > 0) {
      const totalTime = completedTickets.reduce((sum, t) => sum + (t.actual_service_time || 0), 0);
      avgServiceTime = totalTime / completedTickets.length;
    }
    
    const waitTime = Math.ceil((peopleAhead + 1) * avgServiceTime);
    
    // Broadcast position update
    io.to(`ticket-${ticketNumber}`).emit('ticket-update', {
      ticket_number: ticket.ticket_number,
      position: position,
      people_ahead: peopleAhead,
      wait_time: waitTime,
      status: ticket.status,
      counter: ticket.ticketCounter?.number,
      updated_at: new Date()
    });
    
    // ============== NOTIFICATION SYSTEM DEBUG ==============
    console.log('🔎 [NOTIF DEBUG] Start notification check', {
      ticket_number: ticket.ticket_number,
      ticket_id: ticket.id,
      client_id: ticket.client_id,
      status: ticket.status,
      position,
      peopleAhead,
      socket_room: `ticket-${ticket.ticket_number}`
    });

    if (ticket.status !== 'waiting') {
      console.log('⛔ [NOTIF DEBUG] Skip notification: ticket is not waiting', {
        ticket_number: ticket.ticket_number,
        status: ticket.status
      });
    } else {
      let threshold = null;
      let title = '';
      let message = '';

       if (peopleAhead === 3) {
        threshold = 'queue_soon_3';
        title = '⚠️ Your turn is very close';
        message = `Only 3 people ahead of you! Please be ready. Position: ${position}`;
      } else if (peopleAhead === 2) {
        threshold = 'queue_soon_2';
        title = '⚠️ Your turn is almost here';
        message = `Only 2 people ahead of you! Please stay nearby. Position: ${position}`;
      }

      const notifKey = `${ticket.ticket_number}_${threshold}`;

      if (threshold && !sentQueueNotifications.has(notifKey)) {
        sentQueueNotifications.add(notifKey);
        
        const payload = {
          id: Date.now(),
          title,
          message,
          type: 'queue_update',
          ticket_number: ticket.ticket_number,
          peopleAhead,
          position,
          threshold,
          createdAt: new Date()
        };

        io.to(`ticket-${ticket.ticket_number}`).emit('new_notification', payload);
        console.log(`📢 Notification envoyée: ${notifKey}`);
      }
    }
    
    console.log(`📢 Broadcast update for ${ticketNumber}: position ${position}, wait ${waitTime}min`);
    
  } catch (error) {
    console.error('Error broadcasting ticket update:', error);
  }
};

// Call this whenever ticket status changes
const updateTicketAndBroadcast = async (ticketId, updates) => {
  const ticket = await Ticket.findByPk(ticketId);
  if (ticket) {
    await ticket.update(updates);
    await broadcastTicketUpdate(ticket.ticket_number);
  }
};

// ==================== APPOINTMENT WEBSOCKET BROADCAST ====================
// Broadcast appointment updates to all relevant clients
const broadcastAppointmentUpdate = async (appointmentId, action, appointmentData = null) => {
  try {
    const { Appointment, Service, User, Advisor } = require('./models');
    
    let appointment = appointmentData;
    if (!appointment && appointmentId) {
      appointment = await Appointment.findByPk(appointmentId, {
        include: [
          { model: Service, as: 'service', attributes: ['id', 'name', 'code'] },
          { model: User, as: 'client', attributes: ['id', 'first_name', 'last_name', 'email'] },
          { 
            model: Advisor, 
            as: 'advisor',
            include: [{ model: User, as: 'user', attributes: ['first_name', 'last_name'] }]
          }
        ]
      });
    }
    
    if (!appointment) return;
    
    if (global.io) {
      global.io.emit('appointment_updated', {
        action,
        appointment: {
          id: appointment.id,
          user_id: appointment.user_id,
          service_name: appointment.service?.name,
          client_name: appointment.client ? `${appointment.client.first_name} ${appointment.client.last_name}` : 'VIP Client',
          scheduled_time: appointment.scheduled_time,
          confirmation_status: appointment.confirmation_status,
          cancellation_reason: appointment.cancellation_reason
        }
      });
      
      if (appointment.user_id) {
        global.io.emit(`appointment_${appointment.user_id}`, {
          action,
          appointment: {
            id: appointment.id,
            service_name: appointment.service?.name,
            scheduled_time: appointment.scheduled_time,
            confirmation_status: appointment.confirmation_status,
            cancellation_reason: appointment.cancellation_reason
          }
        });
      }
      
      console.log(`📢 WebSocket broadcast: appointment_${action} for appointment ${appointment.id}`);
    }
  } catch (error) {
    console.error('Error broadcasting appointment update:', error);
  }
};

// ==================== CONFIGURATION DE SÉCURITÉ ====================

// 1. Helmet - Headers de sécurité
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      imgSrc: ["'self'", "data:", "https:", "http:"],

      connectSrc: ["'self'", "ws:", "wss:", "https://qonnexa-frontend-807930488959.europe-west9.run.app", "https://qonnexa-backend-807930488959.europe-west9.run.app", "http://localhost:3000"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"]
    }
  },
  crossOriginEmbedderPolicy: false
}));

// 2. Protection XSS
app.use(xss());

// 3. Sanitisation MongoDB
app.use(mongoSanitize());

// 4. Protection contre la pollution des paramètres
app.use(hpp());

// 5. CORS configuré
app.use(cors({
  origin: '*',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept']
}));

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Credentials', 'true');
  
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Middleware supplémentaire pour s'assurer que CORS est bien appliqué
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Credentials', 'true');
  
  // Répondre immédiatement aux requêtes OPTIONS (pré-vol)
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});


// 6. Rate limiting
const createLimiter = (windowMs, max) => rateLimit({
  windowMs,
  max,
  keyGenerator: ipKeyGenerator,
  message: 'Too many requests'
});

// Limiteurs différents pour différents types de requêtes
const limiters = {
  publicApi: createLimiter(60 * 1000, 60),
  api: createLimiter(15 * 60 * 1000, 100),
  ticketCreation: createLimiter(60 * 1000, 5),
  auth: createLimiter(15 * 60 * 1000, 10)
};

// Appliquer les rate limiters
app.use('/api/public/ticket', limiters.ticketCreation);
app.use('/api/auth', limiters.auth);
app.use('/api/public', limiters.publicApi);
app.use('/api/', limiters.api);

// ==================== OPTIMISATION DES PERFORMANCES ====================

// 1. Compression GZIP
app.use(compression({
  level: 6,
  threshold: 1024,
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  }
}));

// 2. Monitoring du temps de réponse
app.use(responseTime((req, res, time) => {
  if (time > 1000) {
    console.warn(`⚠️ Slow request: ${req.method} ${req.path} - ${time}ms`);
  }
  res.setHeader('X-Response-Time', `${time.toFixed(2)}ms`);
}));

// 3. Body parser avec limites
app.use(express.json({ 
  limit: '50kb',
  verify: (req, res, buf) => {
    req.rawBody = buf.toString();
  }
}));

app.use(express.urlencoded({ 
  extended: true, 
  limit: '50kb',
  parameterLimit: 50
}));

// ==================== MIDDLEWARE PERSONNALISÉ ====================

// Middleware de logging
app.use((req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const logLevel = duration > 500 ? 'warn' : 'info';
    
    console[logLevel](`${new Date().toISOString()} - ${req.method} ${req.path} - ${res.statusCode} - ${duration}ms - ${req.ip}`);
  });
  
  next();
});

// Middleware pour détecter les activités suspectes
app.use((req, res, next) => {
  const suspiciousPatterns = [
    /<script>/i,
    /DROP TABLE/i,
    /UNION SELECT/i,
    /OR 1=1/i,
    /--/,
    /\/\*.*\*\//,
    /exec\(/i,
    /eval\(/i
  ];

  const checkString = JSON.stringify({
    body: req.body,
    query: req.query,
    params: req.params
  }).toLowerCase();

  for (const pattern of suspiciousPatterns) {
    if (pattern.test(checkString)) {
      console.warn(`🚨 Suspicious activity detected from ${req.ip}:`, {
        method: req.method,
        url: req.url,
        pattern: pattern.toString()
      });
      break;
    }
  }
  
  next();
});

// 🟢 FIX: Allow employee endpoints without token (TESTING ONLY)
app.use('/api/employee', (req, res, next) => {
  req.user = { id: 'test-employee', role: 'employee' };
  next();
});

app.use('/api/admin', (req, res, next) => {
  console.log('🔓 Admin route accessed - bypassing auth');
  next();
});

// ==================== ROUTES DE BASE ====================
app.get('/', (req, res) => {
  res.json({ 
    message: '🏦 Bank Queue Management System API',
    status: '✅ Online',
    version: '2.0.0',
    environment: process.env.NODE_ENV || 'development',
    documentation: '/api/docs',
    health: '/health',
    ready: '/ready',
    features: [
      'VIP Ticket Management',
      'Auto-missed handling',
      'Satisfaction surveys',
      'Multi-agency support',
      'Real-time monitoring',
      'WebSocket Live Updates'
    ]
  });
});

// Health check
app.get('/health', (req, res) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: {
      rss: `${Math.round(process.memoryUsage().rss / 1024 / 1024)}MB`,
      heapTotal: `${Math.round(process.memoryUsage().heapTotal / 1024 / 1024)}MB`,
      heapUsed: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`
    },
    database: 'connected',
    websocket: 'active',
    features: {
      ticket_monitoring: 'active',
      vip_support: 'enabled',
      survey_system: 'ready',
      live_updates: 'enabled'
    }
  });
});

// Ready check
app.get('/ready', async (req, res) => {
  try {
    await sequelize.authenticate();
    res.json({ 
      status: 'ready',
      timestamp: new Date().toISOString(),
      websocket: 'ready'
    });
  } catch (error) {
    res.status(503).json({ 
      status: 'not_ready',
      error: 'Database connection failed'
    });
  }
});

// ==================== PUBLIC TICKET CREATION ====================
app.post('/api/public/ticket', async (req, res) => {
  try {
    const { serviceId } = req.body;
    
    // Vérifier le service
    const service = await Service.findByPk(serviceId);
    if (!service) {
      return res.status(404).json({ success: false, error: 'Service not found' });
    }
    
    // Générer un numéro unique avec timestamp
    const timestamp = Date.now().toString().slice(-6);
    const ticketNumber = `${service.name}${timestamp}`;
    
    // Créer le ticket
    const ticket = await Ticket.create({
      ticket_number: ticketNumber,
      service_id: serviceId,
      status: 'waiting',
      priority: 'normal',
      customer_name: 'Walk-in Client',
      is_vip: false,
      is_appointment: false,
      estimated_wait_time: 15,
      ticket_type: 'virtual'
    });
    
    // Broadcast new ticket
    setTimeout(() => broadcastTicketUpdate(ticket.ticket_number), 500);
    
    res.json({
      success: true,
      ticket: {
        number: ticket.ticket_number,
        service: service.name,
        created_at: ticket.createdAt
      }
    });
  } catch (error) {
    console.error('❌ Public ticket error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      errors: error.errors ? error.errors.map(e => e.message) : []
    });
  }
});



// ==================== IMPORT MODELS ====================
const { Survey, Agency } = require('./models');
const { Op } = require('sequelize');

// ==================== ROUTES D'API ====================
// 🔓 TEMPORARY BYPASS - Must be BEFORE the actual routes
app.use('/api/admin', (req, res, next) => {
  console.log('🔓 Admin route accessed - bypassing auth');
  next();
});
// Routes publiques
app.use('/api/public', publicRoutes);
app.use('/api/faq', faqRoutes);
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/auth', authRoutes);
app.use('/api/vip', vipRoutes);
app.use('/api/employee', employeeRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/counter-admin', counterAdminRoutes);
app.use('/api/queue', queueRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/priority', priorityRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/survey', surveyRoutes);
app.use('/api/superadmin', superAdminRoutes);
console.log('✅ Routes loaded:', [
  '/api/auth', '/api/employee', '/api/admin', '/api/queue',
  '/api/stats', '/api/priority', '/api/tickets'
]);

// ==================== ROUTES DE COMPATIBILITÉ ====================

// Services (public)
app.get('/api/services', async (req, res) => {
  try {
    const services = await Service.findAll({
      where: { is_active: true },
      attributes: ['id', 'code', 'name', 'description', 'estimated_time'],
      order: [['name', 'ASC']]
    });
    res.json({ success: true, count: services.length, services });
  } catch (error) {
    console.error('Services error:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Counters (public)
app.get('/api/counters', async (req, res) => {
  try {
    const counters = await Counter.findAll({
      attributes: ['id', 'number', 'name', 'status', 'location', 'is_active', 'createdAt'],
      order: [['number', 'ASC']]
    });
    
    res.json({ 
      success: true, 
      count: counters.length,
      counters: counters.map(c => ({
        id: c.id,
        number: c.number,
        name: c.name,
        status: c.status,
        service: 'General',
        location: c.location,
        is_active: c.is_active,
        created_at: c.createdAt
      }))
    });
  } catch (error) {
    console.error('Counters error:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// ==================== TICKET ROUTES ====================

// Create normal ticket (physical or virtual)
app.post('/api/tickets/generate', async (req, res) => {
  const transaction = await sequelize.transaction();
  
  try {
    const { serviceCode, customerName, ticketType } = req.body;
    
    if (!serviceCode) {
      await transaction.rollback();
      return res.status(400).json({ success: false, error: 'Service code is required' });
    }

    const service = await Service.findOne({ 
      where: { code: serviceCode, is_active: true },
      transaction 
    });
    
    if (!service) {
      await transaction.rollback();
      return res.status(400).json({ success: false, error: `Service ${serviceCode} not available` });
    }

    // Séquence globale AVEC VERROUILLAGE
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const lastTicket = await Ticket.findOne({
      where: {
        createdAt: { [Op.between]: [today, tomorrow] }
      },
      order: [['createdAt', 'DESC']],
      lock: transaction.LOCK.UPDATE,
      transaction
    });
    
    let globalSeq = 1;
    if (lastTicket && lastTicket.ticket_number) {
      const match = lastTicket.ticket_number.match(/\d+$/);
      if (match) {
        globalSeq = parseInt(match[0]) + 1;
      }
    }
    
    const ticketNumber = `${serviceCode}${globalSeq.toString().padStart(3, '0')}`;
    
    // Vérification finale pour éviter les doublons
    const existing = await Ticket.findOne({
      where: { ticket_number: ticketNumber },
      transaction
    });
    
    if (existing) {
      await transaction.rollback();
      return res.status(409).json({ 
        success: false, 
        error: `Ticket ${ticketNumber} already exists. Please retry.` 
      });
    }
    
    const waitingCount = await Ticket.count({ 
      where: { status: 'waiting' },
      transaction 
    });
    const estimatedWait = Math.max(5, (waitingCount + 1) * 5);

    const ticket = await Ticket.create({
      ticket_number: ticketNumber,
      service_id: service.id,
      status: 'waiting',
      priority: 'normal',
      customer_name: customerName || 'Customer',
      is_vip: false,
      is_appointment: false,
      estimated_wait_time: estimatedWait,
      ticket_type: ticketType === 'physical' ? 'physical' : 'virtual'
    }, { transaction });
    
    await transaction.commit();
    
    console.log(`✅ Ticket ${ticketNumber} created - Global sequence #${globalSeq}`);

    if (global.io) {
      global.io.emit('ticket_created', {
        ticket_number: ticket.ticket_number,
        service: service.name,
        timestamp: new Date()
      });
    }

    res.status(201).json({
      success: true,
      ticket: {
        id: ticket.id,
        number: ticket.ticket_number,
        service: service.name,
        estimated_wait: estimatedWait,
        created_at: ticket.createdAt,
        type: ticket.ticket_type,
        global_sequence: globalSeq
      }
    });

  } catch (error) {
    await transaction.rollback();
    console.error('❌ ERROR:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});  


// VIP appointment booking
app.post('/api/tickets/vip-appointment', async (req, res) => {
  try {
    const { clientId, serviceCode, appointmentTime, reason, vipCode } = req.body;
    
    if (!serviceCode || !appointmentTime) {
      return res.status(400).json({
        success: false,
        error: 'serviceCode and appointmentTime are required'
      });
    }
    
    if (vipCode) {
      const isValidVIP = await validateVipCode(vipCode);
      if (!isValidVIP) {
        return res.status(403).json({
          success: false,
          error: 'Invalid VIP code'
        });
      }
    }
    
    let user = null;
    if (clientId) {
      user = await User.findByPk(clientId);
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }
      
      if (!user.is_vip && user.role !== 'vip_client') {
        return res.status(403).json({
          success: false,
          error: 'Only VIP clients can book appointments'
        });
      }
    }
    
    const appointmentDate = new Date(appointmentTime);
    const now = new Date();
    
    if (appointmentDate <= now) {
      return res.status(400).json({
        success: false,
        error: 'Appointment time must be in the future'
      });
    }
    
    const hour = appointmentDate.getHours();
    if (hour < 8 || hour > 17) {
      return res.status(400).json({
        success: false,
        error: 'Appointments only available between 8:00 and 17:00'
      });
    }
    
    const service = await Service.findOne({ 
      where: { name: serviceCode, is_active: true } 
    });
    
    if (!service) {
      return res.status(400).json({
        success: false,
        error: 'Service not available'
      });
    }
    
    const isVip = vipCode ? await validateVipCode(vipCode) : false;
    const priority = isVip ? 'vip' : 'normal';

    // Check for existing appointments
    const existingAppointment = await Ticket.findOne({
      where: {
        service_id: service.id,
        is_appointment: true,
        appointment_time: {
          [Op.between]: [
            new Date(appointmentDate.getTime() - 30 * 60000),
            new Date(appointmentDate.getTime() + 30 * 60000)
          ]
        },
        status: { [Op.in]: ['waiting', 'called'] }
      }
    });
    
    if (existingAppointment) {
      return res.status(409).json({
        success: false,
        error: 'Time slot already booked. Please choose another time.',
        available_slots: await getAvailableSlots(service.id, appointmentDate)
      });
    }

    // Génération du numéro de ticket
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const lastTicket = await Ticket.findOne({
      where: {
        service_id: service.id,
        createdAt: { [Op.gte]: today },
        is_appointment: true
      },
      order: [['createdAt', 'DESC']]
    });
    
    let seqNumber = 1;
    if (lastTicket && lastTicket.ticket_number) {
      const match = lastTicket.ticket_number.match(/VIP\d+$/);
      if (match) {
        const numMatch = match[0].match(/\d+$/);
        if (numMatch) seqNumber = parseInt(numMatch[0]) + 1;
      }
    }
    const ticketNumber = `VIP${serviceCode}${seqNumber.toString().padStart(3, '0')}`;

     // Création du ticket
    const ticket = await Ticket.create({
      ticket_number: ticketNumber,
      service_id: service.id,
      client_id: clientId,
      customer_name: user ? `${user.first_name} ${user.last_name}` : 'VIP Client',
      priority: 'vip',
      status: 'waiting',
      is_vip: 1,
      is_appointment: 1,
      appointment_time: appointmentDate,
      appointment_reason: reason,
      estimated_wait_time: 0,
      vip_code_used: vipCode,
      ticket_type: 'virtual'
    });
    
    // ✅ AJOUTE CES 10 LIGNES ICI
    const { v4: uuidv4 } = require('uuid');
    const newAppointment = await Appointment.create({
      id: uuidv4(),
      user_id: clientId,
      service_id: service.id,
      scheduled_time: appointmentDate,
      notes: reason,
      status: 'pending',
      confirmation_status: 'pending',
      type: 'vip'
    });
    console.log('✅ Appointment created in appointments table:', newAppointment.id);
    
    // Broadcast new ticket
    setTimeout(() =>
       broadcastTicketUpdate(ticket.ticket_number), 500);
  
    // Broadcast to admins that a new VIP appointment was created
    if (global.io) {
      global.io.emit('appointment_created', {
        appointmentId: ticket.id,
        clientName: user ? `${user.first_name} ${user.last_name}` : 'VIP Client',
        serviceName: service.name,
        scheduledTime: appointmentDate,
        ticketNumber: ticketNumber
      });
      console.log('📢 Broadcast: appointment_created for VIP appointment', ticketNumber);
    }
    
    res.status(201).json({
      success: true,
      message: 'VIP appointment booked successfully',
      ticket: {
        id: ticket.id,
        number: ticketNumber,
        service: service.name,
        priority: 'vip',
        is_vip: true,
        estimated_wait: 0,
        created_at: ticket.createdAt,
        message: `VIP appointment booked. Your ticket is ${ticketNumber}`
      }
    });

  } catch (error) {
    console.error('VIP appointment error:', error);
    res.status(500).json({
      success: false,
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// Generate VIP ticket
app.post('/api/tickets/vip/generate', async (req, res) => {
  try {
    const { service_code, vip_code, customer_name } = req.body;
    
    if (!service_code) {
      return res.status(400).json({
        success: false,
        error: 'Service code is required'
      });
    }
    
    const service = await Service.findOne({ 
      where: { name: service_code, is_active: true } 
    });
    
    if (!service) {
      return res.status(400).json({
        success: false,
        error: 'Service not available'
      });
    }
    
    const isVip = vip_code ? await validateVipCode(vip_code) : true;
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const lastTicket = await Ticket.findOne({
      where: {
        service_id: service.id,
        ticket_number: { [Op.like]: `VIP${service_code}%` },
        createdAt: { [Op.between]: [today, tomorrow] }
      },
      order: [['createdAt', 'DESC']]
    });
    
    let seqNumber = 1;
    if (lastTicket && lastTicket.ticket_number) {
      const match = lastTicket.ticket_number.match(/\d+$/);
      if (match) seqNumber = parseInt(match[0]) + 1;
    }
    
    const ticketNumber = `VIP${service_code}${seqNumber.toString().padStart(3, '0')}`;
    
    const waitingCount = await Ticket.count({
      where: {
        service_id: service.id,
        status: 'waiting'
      }
    });
    
    // Calculate VIP wait time (priority)
    const completedTickets = await Ticket.findAll({
      where: {
        service_id: service.id,
        status: 'completed',
        actual_service_time: { [Op.ne]: null }
      },
      limit: 50,
      order: [['completed_at', 'DESC']]
    });
    
    let avgServiceTime = service.estimated_time || 15;
    if (completedTickets.length > 0) {
      const totalTime = completedTickets.reduce((sum, t) => sum + (t.actual_service_time || 0), 0);
      avgServiceTime = totalTime / completedTickets.length;
    }
    
    const estimatedWait = Math.max(5, Math.ceil(waitingCount * avgServiceTime * 0.5));
    
    const ticket = await Ticket.create({
      ticket_number: ticketNumber,
      service_id: service.id,
      priority: 'vip',
      status: 'waiting',
      customer_name: customer_name || 'VIP Client',
      is_vip: true,
      is_appointment: false,
      vip_code_used: vip_code || 'SYSTEM_GENERATED',
      estimated_wait_time: estimatedWait,
      ticket_type: 'virtual'
    });
    
    // Broadcast new ticket
    setTimeout(() => broadcastTicketUpdate(ticket.ticket_number), 500);
    
    res.json({
      success: true,
      message: 'VIP ticket generated successfully',
      ticket: {
        number: ticketNumber,
        service: service.name,
        priority: 'vip',
        is_vip: true,
        estimated_wait: estimatedWait,
        created_at: ticket.createdAt
      }
    });
    
  } catch (error) {
    console.error('❌ VIP ticket error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Admin: Prioritize Ticket
app.post('/api/admin/tickets/prioritize', async (req, res) => {
  try {
    const { ticket_id, new_priority } = req.body;
    
    if (!ticket_id || !new_priority) {
      return res.status(400).json({
        success: false,
        error: 'Ticket ID and new priority are required'
      });
    }
    
    const validPriorities = ['normal', 'vip', 'urgent', 'disabled', 'elderly', 'pregnant'];
    if (!validPriorities.includes(new_priority)) {
      return res.status(400).json({
        success: false,
        error: `Invalid priority. Must be one of: ${validPriorities.join(', ')}`
      });
    }
    
    const ticket = await Ticket.findByPk(ticket_id);
    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: 'Ticket not found'
      });
    }
    
    if (ticket.status !== 'waiting') {
      return res.status(400).json({
        success: false,
        error: `Cannot change priority for ticket with status: ${ticket.status}`
      });
    }
    
    await ticket.update({
      priority: new_priority,
      is_vip: new_priority === 'vip' ? 1 : 0,
      priority_changed_at: new Date()
    });
    
    // Broadcast update
    await broadcastTicketUpdate(ticket.ticket_number);
    
    res.json({
      success: true,
      message: `Ticket priority updated to ${new_priority}`,
      ticket: {
        id: ticket.id,
        number: ticket.ticket_number,
        new_priority: new_priority,
        is_vip: new_priority === 'vip'
      }
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Admin: Reassign Ticket
app.post('/api/admin/tickets/reassign', async (req, res) => {
  try {
    const { ticket_id, new_service_code, reason } = req.body;
    
    if (!ticket_id || !new_service_code) {
      return res.status(400).json({
        success: false,
        error: 'Ticket ID and new service code are required'
      });
    }
    
    const ticket = await Ticket.findByPk(ticket_id, {
      include: [{ model: Service, as: 'ticketService' }]
    });
    
    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: 'Ticket not found'
      });
    }
    
    const newService = await Service.findOne({
      where: { name: new_service_code, is_active: true }
    });
    
    if (!newService) {
      return res.status(400).json({
        success: false,
        error: 'New service not available'
      });
    }
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const lastTicket = await Ticket.findOne({
      where: {
        service_id: newService.id,
        createdAt: { [Op.gte]: today },
        ticket_number: { [Op.like]: `${new_service_code}%` }
      },
      order: [['createdAt', 'DESC']]
    });
    
    let seqNumber = 1;
    if (lastTicket && lastTicket.ticket_number) {
      const match = lastTicket.ticket_number.match(/\d+$/);
      if (match) seqNumber = parseInt(match[0]) + 1;
    }
    
    const newTicketNumber = `${new_service_code}${seqNumber.toString().padStart(3, '0')}`;
    
    await ticket.update({
      status: 'transferred',
      transferred_from: ticket.ticket_number,
      notes: `Transferred to ${new_service_code}: ${reason || 'No reason provided'}`,
      transferred_at: new Date()
    });
    
    const newTicket = await Ticket.create({
      ticket_number: newTicketNumber,
      service_id: newService.id,
      priority: ticket.priority,
      status: 'waiting',
      customer_name: ticket.customer_name,
      client_id: ticket.client_id,
      is_vip: ticket.is_vip,
      is_appointment: ticket.is_appointment,
      appointment_time: ticket.appointment_time,
      estimated_wait_time: await calculateWaitTime(newService.id, ticket.priority),
      transferred_from: ticket.ticket_number,
      ticket_type: ticket.ticket_type
    });
    
    // Broadcast updates for both tickets
    await broadcastTicketUpdate(ticket.ticket_number);
    await broadcastTicketUpdate(newTicket.ticket_number);
    
    res.json({
      success: true,
      message: `Ticket reassigned to ${newService.name}`,
      data: {
        original_ticket: {
          number: ticket.ticket_number,
          status: 'transferred'
        },
        new_ticket: {
          number: newTicketNumber,
          service: newService.name,
          estimated_wait: newTicket.estimated_wait_time,
          position_in_queue: await getQueuePosition(newTicket.id)
        }
      }
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get Queue Statistics
app.get('/api/queue/stats', async (req, res) => {
  try {
    const { service_code } = req.query;
    
    let where = { status: 'waiting' };
    let service = null;
    
    if (service_code) {
      service = await Service.findOne({ where: { name: service_code } });
      if (service) where.service_id = service.id;
    }
    
    const tickets = await Ticket.findAll({
      where,
      include: [{ model: Service, as: 'ticketService' }],
      order: [['createdAt', 'ASC']]
    });
    
    const stats = {
      total_waiting: tickets.length,
      by_service: {},
      next_tickets: tickets.slice(0, 5).map(t => ({
        number: t.ticket_number,
        service: t.ticketService?.name || 'Unknown',
        waiting_since: t.createdAt
      }))
    };
    
    tickets.forEach(t => {
      const serviceName = t.ticketService?.name || 'Unknown';
      stats.by_service[serviceName] = (stats.by_service[serviceName] || 0) + 1;
    });
    
    const missedToday = await Ticket.count({
      where: {
        status: 'missed',
        createdAt: {
          [Op.gte]: new Date().setHours(0, 0, 0, 0)
        }
      }
    });
    
    res.json({
      success: true,
      data: {
        ...stats,
        missed_tickets_today: missedToday,
        timestamp: new Date()
      }
    });
    
  } catch (error) {
    console.error('❌ Queue stats error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get queue status
app.get('/api/tickets/queue', async (req, res) => {
  try {
    const { serviceCode } = req.query;
    
    let where = { status: 'waiting' };
    
    if (serviceCode) {
      const service = await Service.findOne({ where: { name: serviceCode } });
      if (service) {
        where.service_id = service.id;
      }
    }
    
    const count = await Ticket.count({ where });
    
    // ✅ CHANGE DE 5 À 50 POUR VOIR TOUS LES TICKETS
const nextTickets = await Ticket.findAll({
  where,
  include: [{ model: Service, as: 'ticketService' }],
  order: [['createdAt', 'ASC']],  
  limit: 50
});
    
    const activeCounters = await Counter.count({
      where: { 
        status: ['active', 'busy'],
        is_active: true 
      }
    });
    
    res.json({
      success: true,
      data: {
        total_waiting: count,
        active_counters: activeCounters,
        next_tickets: nextTickets.map(t => ({
          number: t.ticket_number,
          service: t.ticketService?.name,
          ticket_type: t.ticket_type,  // ← AJOUTE ÇA
          waiting_since: t.createdAt
        })),
        estimated_wait: count * 10,
        message: count > 10 ? 'High queue volume' : 'Normal queue'
      }
    });
  } catch (error) {
    console.error('Queue status error:', error);
    res.json({
      success: true,
      data: {
        total_waiting: 0,
        active_counters: 0,
        next_tickets: [],
        estimated_wait: 0,
        message: 'Queue system ready'
      }
    });
  }
});

// Get all tickets
app.get('/api/tickets', async (req, res) => {
  try {
    const { status, limit = 10 } = req.query;
    
    let where = {};
    if (status) where.status = status;
    
    const tickets = await Ticket.findAll({
      where,
      include: [
        { model: Service, as: 'ticketService' },
        { model: Counter, as: 'ticketCounter' }
      ],
      order: [['createdAt', 'DESC']],
      limit: parseInt(limit)
    });
    
    res.json({
      success: true,
      count: tickets.length,
      tickets: tickets.map(t => ({
        id: t.id,
        number: t.ticket_number,
        status: t.status,
        priority: t.priority,
        is_vip: t.is_vip === 1 ? true : false,
        is_appointment: t.is_appointment === 1 ? true : false,
        service: t.ticketService?.name,
        counter: t.ticketCounter?.number,
        customer_name: t.customer_name,
        created_at: t.createdAt,
        called_at: t.called_at,
        completed_at: t.completed_at,
        ticket_type: t.ticket_type
      }))
    });
  } catch (error) {
    console.error('Get tickets error:', error);
    res.json({
      success: true,
      count: 0,
      tickets: []
    });
  }
});

// Get ticket by ID
app.get('/api/tickets/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const ticket = await Ticket.findOne({
      where: {
        [Op.or]: [
          { id: id },
          { ticket_number: id }
        ]
      },
      include: [
        { model: Service, as: 'ticketService' },
        { model: Counter, as: 'ticketCounter' },
        { model: User, as: 'ticketClient', attributes: ['id', 'first_name', 'last_name', 'phone'] },
        { model: User, as: 'servingEmployee', attributes: ['id', 'first_name', 'last_name'] }
      ]
    });
    
    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: 'Ticket not found'
      });
    }
    
    let position = null;
    if (ticket.status === 'waiting') {
      position = await Ticket.count({
        where: {
          service_id: ticket.service_id,
          status: 'waiting',
          [Op.or]: [
            { priority: { [Op.gt]: ticket.priority } },
            {
              priority: ticket.priority,
              createdAt: { [Op.lt]: ticket.createdAt }
            }
          ]
        }
      }) + 1;
    }
    
    res.json({
      success: true,
      ticket: {
        id: ticket.id,
        number: ticket.ticket_number,
        status: ticket.status,
        priority: ticket.priority,
        is_vip: ticket.is_vip === 1 ? true : false,
        is_appointment: ticket.is_appointment === 1 ? true : false,
        appointment_time: ticket.appointment_time,
        service: ticket.ticketService?.name,
        service_code: ticket.ticketService?.name,
        counter: ticket.ticketCounter?.number,
        customer_name: ticket.customer_name,
        client: ticket.ticketClient,
        employee: ticket.servingEmployee,
        created_at: ticket.createdAt,
        called_at: ticket.called_at,
        serving_started_at: ticket.serving_started_at,
        completed_at: ticket.completed_at,
        estimated_wait: ticket.estimated_wait_time,
        actual_wait: ticket.actual_wait_time,
        position_in_queue: position,
        has_survey: ticket.has_survey === 1 ? true : false,
        ticket_type: ticket.ticket_type
      }
    });
  } catch (error) {
    console.error('Get ticket error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Cancel ticket
app.post('/api/tickets/:id/cancel', async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const ticket = await Ticket.findByPk(id);
    
    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: 'Ticket not found'
      });
    }
    
    if (ticket.status === 'serving' || ticket.status === 'completed') {
      return res.status(400).json({
        success: false,
        error: `Cannot cancel ticket with status: ${ticket.status}`
      });
    }
    
    await ticket.update({
      status: 'cancelled',
      cancellation_reason: reason || 'Customer request',
      cancelled_at: new Date()
    });
    
    if (ticket.counter_id) {
      const counter = await Counter.findByPk(ticket.counter_id);
      if (counter) {
        await counter.update({
          status: 'active',
          current_ticket_id: null
        });
      }
    }
    
    // Broadcast update
    await broadcastTicketUpdate(ticket.ticket_number);
    
    res.json({
      success: true,
      message: `Ticket ${ticket.ticket_number} cancelled`,
      ticket: {
        id: ticket.id,
        number: ticket.ticket_number,
        status: 'cancelled',
        cancelled_at: new Date(),
        reason: reason || 'Customer request'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get ticket position
app.get('/api/tickets/:id/position', async (req, res) => {
  try {
    const { id } = req.params;
    
    const ticket = await Ticket.findOne({
      where: {
        [Op.or]: [
          { id: id },
          { ticket_number: id }
        ]
      }
    });
    
    if (!ticket) {
      return res.status(404).json({
        success: false,
        error: 'Ticket not found'
      });
    }
    
    if (ticket.status !== 'waiting') {
      return res.json({
        success: true,
        message: `Ticket is ${ticket.status}, not in queue`,
        position: null,
        status: ticket.status
      });
    }
    
    // ✅ Compter TOUS les tickets en attente, PAS SEULEMENT ceux du même service
    const position = await Ticket.count({
      where: {
        status: 'waiting',
        createdAt: { [Op.lt]: ticket.createdAt }
      }
    }) + 1;
    
    const totalInQueue = await Ticket.count({
      where: {
        status: 'waiting'
      }
    });
    
    res.json({
      success: true,
      data: {
        ticket_number: ticket.ticket_number,
        service_id: ticket.service_id,
        position: position,
        total_in_queue: totalInQueue,
        estimated_wait: position * 10,
        message: `You are position ${position} in queue`
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Call next ticket
app.post('/api/tickets/call-next', async (req, res) => {
  try {
    const { counterId } = req.body;
     // ✅ Vérification: Counter ma3ndoch ticket déjà
    const counter = await Counter.findByPk(counterId);
    if (counter && counter.current_ticket_id) {
      const currentTicket = await Ticket.findByPk(counter.current_ticket_id);
      if (currentTicket && currentTicket.status !== 'completed' && currentTicket.status !== 'cancelled') {
        return res.status(400).json({
          success: false,
          error: `Counter ${counter.number} already has ticket ${currentTicket.ticket_number}`
        });
      }
    }

    let nextTicket = await Ticket.findOne({
      where: { 
        status: 'waiting'
      },
      include: [
        { model: Service, as: 'ticketService' }
      ],
      order: [
        ['priority', 'DESC'],
        ['is_appointment', 'DESC'],
        ['createdAt', 'ASC']
      ]
    });
        // Récupérer le numéro du compteur
    
    if (!nextTicket) {
      return res.json({
        success: false,
        message: 'No tickets waiting in queue'
      });
    }
    
    await nextTicket.update({ 
      status: 'called',
      called_at: new Date(),
      ...(counterId && { counter_id: counterId })
    });
    
    if (counterId) {
      const counter = await Counter.findByPk(counterId);
      if (counter) {
        await counter.update({
          status: 'busy',
          current_ticket_id: nextTicket.id
        });
      }
    }
    
    // Broadcast update
    await broadcastTicketUpdate(nextTicket.ticket_number);

    // Force la mise à jour de TOUS les tickets
const allWaiting = await Ticket.findAll({ where: { status: 'waiting' } });
for (const t of allWaiting) {
  await broadcastTicketUpdate(t.ticket_number);
}
        // Broadcast WebSocket event
   // After calling a ticket, update ALL waiting tickets
   const counterData = await Counter.findByPk(counterId);
    const counterNumber = counterData ? counterData.number : counterId;
    

    console.log('🔍 BACKEND - counterNumber:', counterNumber, 'counterId:', counterId);
    global.io.emit('ticket_called', {
  ticket_number: nextTicket.ticket_number,
  counter: counterNumber,
  counter_id: counterId,
  timestamp: new Date()
});
      // Notification "C'est votre tour" via new_notification
    const threshold = 'ahead_0';
    if (!wasQueueNotificationSent(nextTicket.ticket_number, threshold)) {
      markQueueNotificationAsSent(nextTicket.ticket_number, threshold);
      
      io.to(`ticket-${nextTicket.ticket_number}`).emit('new_notification', {
        id: `${nextTicket.ticket_number}-${threshold}`,
        ticket_number: nextTicket.ticket_number,
        threshold,
        title: "🎯 YOUR TURN NOW!",
        message: `Ticket ${nextTicket.ticket_number} called to Counter ${counterNumber}. Please proceed now!`,
        type: 'turn_called',
        peopleAhead: 0,
        position: 0,
        counter: counterNumber,
        createdAt: new Date()
      });
      console.log(`📢 Notification sent: ${nextTicket.ticket_number} ahead_0 (Counter ${counterNumber})`);
    }
  // ✅ ADD THIS - Update all waiting tickets
  const allWaitingTickets = await Ticket.findAll({
    where: { status: 'waiting' }
  });
  
  for (const waitingTicket of allWaitingTickets) {
    await broadcastTicketUpdate(waitingTicket.ticket_number);
  }


    res.json({
      success: true,
message: `Ticket ${nextTicket.ticket_number} called to Counter ${counterNumber}. Please proceed now!`,      ticket: {
        id: nextTicket.id,
        number: nextTicket.ticket_number,
        service: nextTicket.ticketService?.name,
        priority: nextTicket.priority,
        is_vip: nextTicket.is_vip === 1 ? true : false,
        is_appointment: nextTicket.is_appointment === 1 ? true : false,
        customer_name: nextTicket.customer_name,
        waiting_time: Math.floor((new Date() - new Date(nextTicket.createdAt)) / 60000) + ' min'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Complete ticket
app.post('/api/tickets/:id/complete', async (req, res) => {
  try {
    const ticketId = req.params.id;
    const { notes } = req.body;
    
    const ticket = await Ticket.findByPk(ticketId);
    
    if (!ticket) {
      return res.status(404).json({
        success: false,
        message: 'Ticket not found'
      });
    }
    
    if (ticket.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Ticket already completed'
      });
    }
    
    const now = new Date();
    const waitTime = ticket.called_at ? 
      Math.floor((new Date(ticket.called_at) - new Date(ticket.createdAt)) / 60000) : 0;
    const serviceTime = ticket.serving_started_at ? 
      Math.floor((now - new Date(ticket.serving_started_at)) / 60000) : 
      Math.floor((now - (ticket.called_at ? new Date(ticket.called_at) : new Date(ticket.createdAt))) / 60000);
    const totalTime = Math.floor((now - new Date(ticket.createdAt)) / 60000);
    
    await ticket.update({
      status: 'completed',
      completed_at: now,
      actual_wait_time: waitTime,
      actual_service_time: serviceTime,
      total_time: totalTime,
      notes
    });
    
    if (ticket.counter_id) {
      const counter = await Counter.findByPk(ticket.counter_id);
      if (counter) {
        await counter.update({
          status: 'active',
          current_ticket_id: null
        });
      }
    }
    
    // Broadcast update to all tickets in queue (their positions changed)
  // Broadcast update to all tickets in queue (their positions changed)
const waitingTickets = await Ticket.findAll({
  where: {
    service_id: ticket.service_id,
    status: 'waiting'
    // No createdAt filter - get ALL waiting tickets
  }
});

for (const waitingTicket of waitingTickets) {
  await broadcastTicketUpdate(waitingTicket.ticket_number);
}

        // Broadcast WebSocket event
    if (global.io) {
      global.io.emit('ticket_completed', {
        ticket_number: ticket.ticket_number,
        timestamp: new Date()
      });
      global.io.emit('stats_update', { type: 'ticket', action: 'complete' });
      console.log(`📢 WebSocket: ticket_completed ${ticket.ticket_number}`);
    }
    
    res.json({
      success: true,
      message: `Ticket ${ticket.ticket_number} completed`,
      ticket: {
        id: ticket.id,
        number: ticket.ticket_number,
        service_time: serviceTime + ' min',
        wait_time: waitTime + ' min',
        total_time: totalTime + ' min',
        completed_at: now
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ==================== FAQ ENDPOINT ====================
app.get('/api/public/faq', (req, res) => {
  res.json({
    success: true,
    faq: [
      { question: "Comment prendre un ticket ?", answer: "..." }
    ]
  });
});

// ==================== TICKET MONITORING CRON JOB ====================

async function checkMissedTickets() {
  try {
    console.log('🔄 Running missed ticket check...');
    
    const timeoutMinutes = 5;
    const timeoutMs = timeoutMinutes * 60 * 1000;
    const cutoffTime = new Date(Date.now() - timeoutMs);
    
    const missedTickets = await sequelize.query(
      `SELECT t.*, c.id as "counter.id", c.number as "counter.number", c.name as "counter.name"
       FROM tickets t
       LEFT OUTER JOIN counters c ON t.counter_id = c.id
       WHERE t.status = 'called' 
         AND t.called_at < :cutoffTime 
         AND t.serving_started_at IS NULL`,
      {
        replacements: { cutoffTime },
        type: sequelize.QueryTypes.SELECT,
        model: Ticket,
        mapToModel: true
      }
    );
    
    if (!missedTickets || missedTickets.length === 0) {
      console.log('✅ No missed tickets found');
      return;
    }
    
    console.log(`⚠️  Found ${missedTickets.length} missed tickets`);
    
    for (const ticket of missedTickets) {
      await ticket.update({
        status: 'missed',
        missed_at: new Date(),
        notes: `Auto-marked as missed after ${timeoutMinutes} minutes`
      });
      
      if (ticket.counter_id) {
        await Counter.update(
          { status: 'active', current_ticket_id: null },
          { where: { id: ticket.counter_id } }
        );
      }
      
      // Broadcast update
      await broadcastTicketUpdate(ticket.ticket_number);
      
      console.log(`❌ Ticket ${ticket.ticket_number} marked as missed`);
    }
    
  } catch (error) {
    console.error('❌ Error in missed ticket check:', error);
  }
}

let missedTicketInterval;
function startMissedTicketMonitor() {
  checkMissedTickets();
  missedTicketInterval = setInterval(checkMissedTickets, 5 * 60 * 1000);
  console.log('✅ Missed ticket monitor started (runs every 5 minutes)');
}

function stopMissedTicketMonitor() {
  if (missedTicketInterval) {
    clearInterval(missedTicketInterval);
    console.log('🛑 Missed ticket monitor stopped');
  }
}

// ==================== HELPER FUNCTIONS ====================

async function validateVipCode(code) {
  const validCodes = ['VIP001', 'VIP002', 'VIPGOLD', 'VIPPLATINUM', 'VIP2024'];
  return validCodes.includes(code?.toUpperCase());
}

async function calculateWaitTime(serviceId, priority) {
  try {
    const waitingCount = await Ticket.count({
      where: { 
        service_id: serviceId,
        status: 'waiting'
      }
    });

    const service = await Service.findByPk(serviceId);
    const baseTime = service?.estimated_time || 15;

    let waitTime = waitingCount * baseTime;
    
    if (priority === 'vip') waitTime = Math.max(5, waitTime * 0.5);
    if (priority === 'urgent') waitTime = Math.max(2, waitTime * 0.3);
    
    return Math.ceil(waitTime);
  } catch (error) {
    console.error('Wait time calculation error:', error);
    return 15;
  }
}

async function getAvailableSlots(serviceId, date) {
  const slots = [];
  const baseDate = new Date(date);
  baseDate.setHours(8, 0, 0, 0);
  
  for (let i = 0; i < 18; i++) {
    const slotTime = new Date(baseDate.getTime() + (i * 30 * 60000));
    
    const existing = await Ticket.findOne({
      where: {
        service_id: serviceId,
        is_appointment: true,
        appointment_time: {
          [Op.between]: [
            new Date(slotTime.getTime() - 30 * 60000),
            new Date(slotTime.getTime() + 30 * 60000)
          ]
        },
        status: { [Op.in]: ['waiting', 'called'] }
      }
    });
    
    if (!existing && slotTime > new Date()) {
      slots.push({
        time: slotTime,
        formatted: slotTime.toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit',
          hour12: false 
        })
      });
    }
  }
  
  return slots.slice(0, 5);
}

async function getQueuePosition(ticketId) {
  const ticket = await Ticket.findByPk(ticketId);
  if (!ticket || ticket.status !== 'waiting') return null;
  
  const position = await Ticket.count({
    where: {
      service_id: ticket.service_id,
      status: 'waiting',
      [Op.or]: [
        { priority: { [Op.gt]: ticket.priority } },
        {
          priority: ticket.priority,
          createdAt: { [Op.lt]: ticket.createdAt }
        }
      ]
    }
  });
  
  return position + 1;
}

async function calculateAllWaitTimes() {
  try {
    const services = await Service.findAll({ where: { is_active: true } });
    const waitTimes = {};
    
    for (const service of services) {
      const waitingCount = await Ticket.count({
        where: { 
          service_id: service.id,
          status: 'waiting'
        }
      });
      
      const baseTime = service.estimated_time || 15;
      
      waitTimes[service.name] = {
        normal: Math.ceil(waitingCount * baseTime),
        vip: Math.max(5, Math.ceil(waitingCount * baseTime * 0.3))
      };
    }
    
    return waitTimes;
  } catch (error) {
    console.error('Error calculating wait times:', error);
    return {};
  }
}

// ==================== MISSING EMPLOYEE ROUTES ====================

// Get current ticket for counter
app.get('/api/employee/ticket/current', async (req, res) => {
  try {
    const { counterId } = req.query;
    
    if (!counterId) {
      return res.status(400).json({ success: false, error: 'Counter ID required' });
    }
    
    const counter = await Counter.findByPk(counterId);
const counterNumber = counter ? counter.number : counterId;
    if (!counter) {
      return res.status(404).json({ success: false, error: 'Counter not found' });
    }
    
    if (!counter.current_ticket_id) {
      return res.json({ success: true, data: null });
    }
    
    const ticket = await Ticket.findByPk(counter.current_ticket_id, {
      include: [
        { model: Service, as: 'ticketService' },
        { model: User, as: 'ticketClient' }
      ]
    });
    
    res.json({ success: true, data: { counter, ticket } });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get all counters status
app.get('/api/employee/counters/status', async (req, res) => {
  try {
    const counters = await Counter.findAll({
      include: [
        { model: Ticket, as: 'currentTicket', include: [{ model: Service, as: 'ticketService' }] },
        { model: User, as: 'counterEmployee' }
      ]
    });
    
    res.json({ success: true, data: counters });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== MISSING ADMIN ROUTES ====================

// Get all agencies
// Get all agencies (exists)
app.get('/api/admin/agencies', async (req, res) => {
});


// Create agency
app.post('/api/admin/agencies', async (req, res) => {

});

// Get agency by ID
app.get('/api/admin/agencies/:id', async (req, res) => {
  
});

// Update agency
app.put('/api/admin/agencies/:id', async (req, res) => {
 
});

// Delete agency
app.delete('/api/admin/agencies/:id', async (req, res) => {
  
});

// Add services to agency
app.post('/api/admin/agencies/:agencyId/services', async (req, res) => {
  try {
    const agency = await Agency.findByPk(req.params.agencyId);
    if (!agency) {
      return res.status(404).json({ success: false, error: 'Agency not found' });
    }
    
    const currentServices = agency.services || [];
    const updatedServices = [...new Set([...currentServices, ...req.body.service_codes])];
    await agency.update({ services: updatedServices });
    
    res.json({ success: true, data: updatedServices });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Add services to counter
app.post('/api/admin/counters/:counterId/services', async (req, res) => {
  try {
    const counter = await Counter.findByPk(req.params.counterId);
    if (!counter) {
      return res.status(404).json({ success: false, error: 'Counter not found' });
    }
    
    const currentServices = counter.services || [];
    const updatedServices = [...new Set([...currentServices, ...req.body.service_codes])];
    await counter.update({ services: updatedServices });
    
    res.json({ success: true, data: updatedServices });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get counter by ID (admin)
app.get('/api/admin/counters/:id', async (req, res) => {
  try {
    const counter = await Counter.findByPk(req.params.id, {
      include: [
        { model: User, as: 'counterEmployee' },
        { model: Agency, as: 'counterAgency' }
      ]
    });
    if (!counter) {
      return res.status(404).json({ success: false, error: 'Counter not found' });
    }
    res.json({ success: true, data: counter });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
// ==================== ADMIN APPOINTMENT ROUTES ====================

// GET /api/admin/appointments - Récupérer tous les rendez-vous (admin)
app.get('/api/admin/appointments', async (req, res) => {
  try {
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
            attributes: ['id', 'first_name', 'last_name']
          }]
        }
      ],
      order: [['scheduled_time', 'ASC']]
    });
    
    res.json({ 
      success: true, 
      appointments: appointments || [] 
    });
  } catch (error) {
    console.error('❌ Error fetching admin appointments:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      appointments: [] 
    });
  }
});

// PUT /api/admin/appointments/:id/confirm - Confirmer un rendez-vous
app.put('/api/admin/appointments/:id/confirm', async (req, res) => {
  try {
    const { id } = req.params;
    const { advisorId } = req.body;
    
    const appointment = await Appointment.findByPk(id);
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Rendez-vous non trouvé' });
    }
    
    await appointment.update({
      advisor_id: advisorId,
      status: 'confirmed',
      confirmation_status: 'confirmed',
      confirmed_at: new Date()
    });
    
    // ✅ ADD THIS - Broadcast to all connected clients
    if (global.io) {
      global.io.emit('appointment_updated', { 
        appointmentId: id, 
        status: 'confirmed' 
      });
    }
    
    res.json({ success: true, message: 'Rendez-vous confirmé', appointment });
  } catch (error) {
    console.error('❌ Error confirming appointment:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /api/admin/appointments/:id/cancel - Annuler un rendez-vous
app.put('/api/admin/appointments/:id/cancel', async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const appointment = await Appointment.findByPk(id);
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Rendez-vous non trouvé' });
    }
    
    await appointment.update({
      status: 'cancelled',
      confirmation_status: 'cancelled',
      cancelled_at: new Date(),
      cancellation_reason: reason || 'Annulé par l\'admin'
    });
    
    // ✅ ADD THIS - Broadcast to all connected clients
    if (global.io) {
      global.io.emit('appointment_updated', { 
        appointmentId: id, 
        status: 'cancelled' 
      });
    }
    
    res.json({ success: true, message: 'Rendez-vous annulé', appointment });
  } catch (error) {
    console.error('❌ Error cancelling appointment:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/vip/advisors - Récupérer la liste des conseillers
app.get('/api/vip/advisors', async (req, res) => {
  try {
    const advisors = await Advisor.findAll({
      where: { is_available: true },
      include: [{
        model: User,
        as: 'user',
        attributes: ['id', 'first_name', 'last_name', 'email']
      }]
    });
    
    res.json({ success: true, advisors: advisors || [] });
  } catch (error) {
    console.error('❌ Error fetching advisors:', error);
    res.status(500).json({ success: false, error: error.message, advisors: [] });
  }
});

// GET /api/vip/available-slots - Récupérer les créneaux disponibles
app.get('/api/vip/available-slots', async (req, res) => {
  try {
    const { date, serviceId } = req.query;
    
    if (!date || !serviceId) {
      return res.status(400).json({ success: false, error: 'Date and serviceId required' });
    }
    
    const bookedAppointments = await Appointment.findAll({
      where: {
        scheduled_time: {
          [Op.between]: [`${date} 00:00:00`, `${date} 23:59:59`]
        },
        service_id: serviceId,
        status: { [Op.in]: ['pending', 'confirmed'] }
      }
    });
    
    const bookedSlots = bookedAppointments.map(apt => {
      const time = new Date(apt.scheduled_time);
      return `${time.getHours().toString().padStart(2,'0')}:${time.getMinutes().toString().padStart(2,'0')}`;
    });
    
    res.json({ success: true, bookedSlots });
  } catch (error) {
    console.error('❌ Error loading slots:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});
// ==================== ADMIN APPOINTMENT ROUTES ====================

// GET /api/admin/appointments - Récupérer tous les rendez-vous (admin)
app.get('/api/admin/appointments', async (req, res) => {
  try {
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
          attributes: ['id', 'first_name', 'last_name', 'email']
        }
      ],
      order: [['scheduled_time', 'ASC']]
    });
    
    res.json({ success: true, appointments });
  } catch (error) {
    console.error('❌ Error:', error);
    res.json({ success: true, appointments: [] });
  }
});

// PUT /api/admin/appointments/:id/confirm - Confirmer un rendez-vous
// PUT /api/admin/appointments/:id/confirm - Confirmer un rendez-vous
app.put('/api/admin/appointments/:id/confirm', async (req, res) => {
  try {
    const { id } = req.params;
    const { advisorId } = req.body;
    
    const appointment = await Appointment.findByPk(id, {
      include: [
        { model: User, as: 'client', attributes: ['id', 'first_name', 'last_name'] },
        { model: Service, as: 'service', attributes: ['name'] }
      ]
    });
    
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Rendez-vous non trouvé' });
    }
    
    await appointment.update({
      advisor_id: advisorId,
      status: 'confirmed',
      confirmation_status: 'confirmed',
      confirmed_at: new Date()
    });
    
    // Send notification to client
   // Send notification to client
if (appointment.user_id) {
  const { v4: uuidv4 } = require('uuid');
  const formattedDate = new Date(appointment.scheduled_time).toLocaleString();
  
  const notification = await Notification.create({
    id: uuidv4(),
    user_id: appointment.user_id,
    type: 'appointment_confirmed',
    message: `✅ Appointment Confirmed: Your VIP appointment for ${appointment.service?.name || 'service'} on ${formattedDate} has been ACCEPTED.`,
    is_read: false,
    createdAt: new Date(),
    updatedAt: new Date()
  });
  
  // ✅ ADD THIS - Emit WebSocket event
  if (global.io) {
    global.io.to(`user_${appointment.user_id}`).emit('new_notification', notification);
    console.log(`📢 WebSocket: new_notification sent to user_${appointment.user_id}`);
  }
}
    
    // BROADCAST VIA WEBSOCKET
    await broadcastAppointmentUpdate(id, 'confirmed');
    
    res.json({ success: true, message: 'Rendez-vous confirmé' });
  } catch (error) {
    console.error('❌ Error confirming appointment:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /api/admin/appointments/:id/cancel - Annuler un rendez-vous
// PUT /api/admin/appointments/:id/cancel - Annuler un rendez-vous
app.put('/api/admin/appointments/:id/cancel', async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    
    const appointment = await Appointment.findByPk(id, {
      include: [
        { model: User, as: 'client', attributes: ['id', 'first_name', 'last_name'] },
        { model: Service, as: 'service', attributes: ['name'] }
      ]
    });
    
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Rendez-vous non trouvé' });
    }
    
    const cancelReason = reason || 'Annulé par l\'admin';
    
    const updateData = {
      status: 'cancelled',
      confirmation_status: 'cancelled',
      cancelled_at: new Date(),
      cancellation_reason: cancelReason
    };
    
    await appointment.update(updateData);
    
    // Send notification to client
    if (appointment.user_id) {
      const { v4: uuidv4 } = require('uuid');
      const formattedDate = new Date(appointment.scheduled_time).toLocaleString();
      
      await Notification.create({
  id: uuidv4(),
  user_id: appointment.user_id,
  type: 'appointment_cancelled',
  message: `❌ Appointment Cancelled: Your VIP appointment for ${appointment.service?.name || 'service'} on ${formattedDate} has been CANCELLED. Reason: ${cancelReason}`,
  is_read: false,
  createdAt: new Date(),
  updatedAt: new Date()
});
    }
    
    // BROADCAST VIA WEBSOCKET
    await broadcastAppointmentUpdate(id, 'cancelled');
    
    res.json({ success: true, message: 'Rendez-vous annulé' });
  } catch (error) {
    console.error('❌ Error cancelling appointment:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});
// ==================== 404 HANDLER ====================
app.use('*', (req, res) => {
  res.status(404).json({ 
    success: false,
    error: 'Route not found',
    path: req.path,
    method: req.method,
    available_endpoints: [
      'GET  /api/services',
      'GET  /api/counters',
      'POST /api/tickets/generate',
      'POST /api/tickets/vip-appointment',
      'POST /api/tickets/vip/generate',
      'POST /api/admin/tickets/prioritize',
      'POST /api/admin/tickets/reassign',
      'GET  /api/queue/stats',
      'GET  /api/tickets/queue',
      'GET  /api/tickets/:id',
      'GET  /api/tickets/:id/position',
      'POST /api/tickets/:id/cancel',
      'POST /api/tickets/call-next',
      'POST /api/tickets/:id/complete',
      'POST /api/survey/submit',
      'GET  /api/survey/stats',
      'GET  /api/survey/ticket/:ticketId',
      'GET  /api/survey/dashboard',
      'POST /api/admin/services',
      'GET  /api/stats/daily',
      'GET  /api/stats/period',
      'GET  /api/stats/realtime',
      'GET  /api/admin/counters/:id'
    ]
  });
});

// ==================== MISSING ADMIN ROUTES ====================

// Get all services (admin)
app.get('/api/admin/services', async (req, res) => {
  try {
    const services = await Service.findAll({
      order: [['code', 'ASC']]
    });
    res.json({ success: true, services: services });
  } catch (error) {
    console.error('Error in /api/admin/services:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get all counters (MISSING)
app.get('/api/admin/counters', async (req, res) => {
  try {
    const counters = await Counter.findAll({
      order: [['number', 'ASC']]
    });
    res.json({ success: true, counters: counters });
  } catch (error) {
    console.error('Error in /api/admin/counters:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get all users (MISSING)
app.get('/api/admin/users', async (req, res) => {
  try {
    const users = await User.findAll({
      attributes: { exclude: ['password'] },
      order: [['createdAt', 'DESC']]
    });
    res.json({ success: true, data: { users: users } });
  } catch (error) {
    console.error('Error in /api/admin/users:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});


// Create service (admin)
app.post('/api/admin/services', async (req, res) => {
  try {
    const { code, name, estimated_time } = req.body;
    const { v4: uuidv4 } = require('uuid');
    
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
    console.error('Error creating service:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create counter (admin)
app.post('/api/admin/counters', async (req, res) => {
  try {
    const { number, name, location } = req.body;
    const { v4: uuidv4 } = require('uuid');
    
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
    console.error('Error creating counter:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create user (admin)
app.post('/api/admin/users', async (req, res) => {
  try {
    const { email, password, first_name, last_name, role, phone } = req.body;
    const { v4: uuidv4 } = require('uuid');
    const bcrypt = require('bcryptjs');
    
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
    console.error('Error creating user:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update user (admin)
app.put('/api/admin/users/:id', async (req, res) => {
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
    console.error('Error updating user:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete user (admin)
app.delete('/api/admin/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const user = await User.findByPk(id);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    
    await user.destroy();
    res.json({ success: true, message: 'User deleted' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Update counter (admin)
app.put('/api/admin/counters/:id', async (req, res) => {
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
    console.error('Error updating counter:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete counter (admin)
app.delete('/api/admin/counters/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const counter = await Counter.findByPk(id);
    if (!counter) {
      return res.status(404).json({ success: false, error: 'Counter not found' });
    }
    
    await counter.destroy();
    res.json({ success: true, message: 'Counter deleted' });
  } catch (error) {
    console.error('Error deleting counter:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== GLOBAL ERROR HANDLER ====================
app.use((err, req, res, next) => {
  console.error('🚨 Server error:', err.stack);
  
  res.status(err.status || 500).json({
    success: false,
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});






// ==================== PERIODIC TICKET UPDATE ====================
setInterval(async () => {
  const waitingTickets = await Ticket.findAll({ where: { status: 'waiting' } });
  console.log(`🔄 Mise à jour périodique de ${waitingTickets.length} tickets en attente`);
  for (const ticket of waitingTickets) {
    await broadcastTicketUpdate(ticket.ticket_number);
  }
}, 15000);
// ==================== START SERVER ====================

async function startServer() {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connection established');

    try {
// await sequelize.sync({ alter: true });
console.log('✅ Database sync skipped (tables already exist)');      console.log('✅ Database synchronized successfully');
    } catch (syncError) {
      console.log('⚠️  Database sync error:', syncError.message);
      console.log('⚠️  Trying without alter...');
      try {
        await sequelize.sync();
        console.log('✅ Database synchronized without alter');
      } catch (secondSyncError) {
        console.log('⚠️ Second sync error:', secondSyncError.message);
        console.log('⚠️ Continuing with existing schema...');
      }
    }
     TicketCleanupService.start();
    console.log('🧹 Ticket cleanup service started - cancels tickets older than 24 hours');

    startMissedTicketMonitor();
    
    // ✅ ADD THIS RIGHT HERE (after startMissedTicketMonitor())
    const cron = require('node-cron');
    
    // Run end-of-day cleanup at 5 PM every day
    cron.schedule('0 17 * * *', async () => {
      console.log('⏰ Running scheduled end-of-day cleanup...');
      await TicketCleanupService.cancelEndOfDayTickets();
    });
    console.log('✅ Scheduled end-of-day cleanup at 5:00 PM');

    server.listen(PORT, '0.0.0.0', () => {
      console.log('='.repeat(70));
      console.log('🏦 BANK QUEUE SYSTEM - COMPLETE INTEGRATION');
      console.log('='.repeat(70));
      console.log(`✅ Local access: http://localhost:${PORT}`);
      //////////////////////////////////////////
      console.log(`✅ Network access: http://10.164.109.243:${PORT}`);
      console.log(`✅ WebSocket server ready`);
      console.log(`✅ Health check: http://localhost:${PORT}/health`);
      console.log('\n📋 TICKET MANAGEMENT:');
      console.log('  POST /api/tickets/generate       - Create NORMAL ticket');
      console.log('  POST /api/tickets/vip/generate   - Create VIP ticket');
      console.log('  GET  /api/tickets/queue         - Queue status');
      console.log('  GET  /api/queue/stats           - Statistics');
      console.log('\n📋 SATISFACTION SURVEYS:');
      console.log('  POST /api/survey/submit          - Submit survey');
      console.log('  GET  /api/survey/stats          - Survey statistics');
      console.log('  GET  /api/survey/ticket/:id     - Get survey by ticket');
      console.log('  GET  /api/survey/dashboard      - Dashboard summary');
      console.log('\n📋 AGENCY MANAGEMENT:');
      console.log('  POST /api/admin/agencies         - Create agency');
      console.log('  GET  /api/admin/agencies         - List agencies');
      console.log('  PUT  /api/admin/agencies/:id     - Update agency');
      console.log('  DELETE /api/admin/agencies/:id   - Delete agency');
      console.log('\n📋 NEW ENDPOINTS ADDED:');
      console.log('  POST /api/admin/services         - Create new service');
      console.log('  GET  /api/stats/daily            - Daily statistics');
      console.log('  GET  /api/stats/period           - Period statistics');
      console.log('  GET  /api/stats/realtime         - Real-time statistics');
      console.log('  GET  /api/admin/counters/:id     - Get counter by ID');
      console.log('  GET  /api/test123                - Test endpoint');
      console.log('='.repeat(70));
      console.log('🔄 Auto-missed monitor: ACTIVE (runs every 5 minutes)');
      console.log('📡 WebSocket: ACTIVE (live updates enabled)');
      console.log('='.repeat(70));
    });
    
    // Graceful shutdown
    const gracefulShutdown = (signal) => {
      console.log(`\n${signal} received. Starting graceful shutdown...`);
      
      // Close WebSocket connections
      io.close(() => {
        console.log('✅ WebSocket server closed');
      });
      
      server.close(() => {
        console.log('✅ HTTP server closed');
        
        sequelize.close().then(() => {
          console.log('✅ Database connection closed');
          console.log('👋 Server shutdown complete');
          process.exit(0);
        }).catch(err => {
          console.error('❌ Error closing database:', err);
          process.exit(1);
        });
      });
      
      setTimeout(() => {
        console.error('⏰ Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };
    
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    
  } catch (error) {
    console.error('❌ Server failed:', error.message);
    process.exit(1);
  }
}

// ==================== ENDPOINTS MANQUANTS AJOUTÉS ====================

// Get counter by ID
app.get('/api/admin/counters/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const counter = await Counter.findByPk(id, {
      include: [
        { 
          model: User, 
          as: 'counterEmployee',
          attributes: ['id', 'first_name', 'last_name']
        },
        {
          model: Agency,
          as: 'counterAgency'
        }
      ]
    });
    
    if (!counter) {
      return res.status(404).json({
        success: false,
        error: 'Counter not found'
      });
    }
    
    res.json({
      success: true,
      counter
    });
  } catch (error) {
    console.error('❌ Get counter error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Add services to counter
app.post('/api/admin/counters/:counterId/services', async (req, res) => {
  try {
    const { counterId } = req.params;
    const { service_codes } = req.body;
    
    if (!service_codes || !Array.isArray(service_codes)) {
      return res.status(400).json({
        success: false,
        error: 'Service codes array is required'
      });
    }
    
    const counter = await Counter.findByPk(counterId);
    if (!counter) {
      return res.status(404).json({
        success: false,
        error: 'Counter not found'
      });
    }
    
    const currentServices = counter.services || [];
    const updatedServices = [...new Set([...currentServices, ...service_codes])];
    
    await counter.update({ services: updatedServices });
    
    res.json({
      success: true,
      message: 'Services added to counter successfully',
      counter: {
        id: counter.id,
        number: counter.number,
        services: updatedServices
      }
    });
  } catch (error) {
    console.error('❌ Add services to counter error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Update service
app.put('/api/admin/services/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    
    const service = await Service.findByPk(id);
    if (!service) {
      return res.status(404).json({
        success: false,
        error: 'Service not found'
      });
    }
    
    await service.update(updates);
    
    res.json({
      success: true,
      message: 'Service updated successfully',
      service
    });
  } catch (error) {
    console.error('❌ Update service error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ==================== TICKET CLEANUP ENDPOINTS ====================

// Get cleanup service status
app.get('/api/admin/tickets/cleanup-status', async (req, res) => {
  try {
    const stats = await TicketCleanupService.getCleanupStats();
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('❌ Error getting cleanup status:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Manually trigger cleanup
app.post('/api/admin/tickets/cleanup', async (req, res) => {
  try {
    const result = await TicketCleanupService.cleanupOldTickets();
    res.json(result);
  } catch (error) {
    console.error('❌ Error during manual cleanup:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Configure cleanup service
app.post('/api/admin/tickets/cleanup-config', async (req, res) => {
  try {
    const { lifetimeHours, intervalMinutes } = req.body;
    
    if (lifetimeHours && (lifetimeHours < 1 || lifetimeHours > 168)) {
      return res.status(400).json({
        success: false,
        error: 'lifetimeHours must be between 1 and 168 hours'
      });
    }
    
    if (intervalMinutes && (intervalMinutes < 5 || intervalMinutes > 1440)) {
      return res.status(400).json({
        success: false,
        error: 'intervalMinutes must be between 5 and 1440 minutes'
      });
    }
    
    TicketCleanupService.setConfig(
      lifetimeHours || 24,
      intervalMinutes || 60
    );
    
    res.json({
      success: true,
      message: 'Cleanup service configured',
      config: {
        lifetime_hours: TicketCleanupService.ticketLifetimeHours,
        interval_minutes: TicketCleanupService.intervalMinutes
      }
    });
  } catch (error) {
    console.error('❌ Error configuring cleanup:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});
// TEMPORARY - Add this endpoint to create VIP user
app.post('/api/create-vip', async (req, res) => {
  try {
    const bcrypt = require('bcryptjs');
    const { v4: uuidv4 } = require('uuid');
    
    // Delete existing VIP user
    await User.destroy({ where: { email: 'vip1@agb.dz' } });
    
    // Hash the password
    const hashedPassword = await bcrypt.hash('1234', 10);
    
    // Create VIP user
    const vipUser = await User.create({
      id: uuidv4(),
      email: 'vip1@agb.dz',
      password: hashedPassword,
      first_name: 'VIP',
      last_name: 'Client',
      role: 'vip_client',
      is_vip: 1,
      is_active: 1,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    res.json({
      success: true,
      message: 'VIP user created successfully',
      user: {
        email: vipUser.email,
        role: vipUser.role,
        is_vip: vipUser.is_vip
      }
    });
  } catch (error) {
    console.error('Error creating VIP:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==================== RESET QUOTIDIEN À MINUIT ====================
const resetDailyTickets = async () => {
  try {
    console.log('🕛 MIDNIGHT RESET - Cancelling all waiting tickets...');
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // 1. Annuler tous les tickets en attente (waiting, called, serving)
    const ticketsToCancel = await Ticket.findAll({
      where: {
        status: { [Op.in]: ['waiting', 'called', 'serving'] }
      }
    });
    
    let cancelledCount = 0;
    for (const ticket of ticketsToCancel) {
      await ticket.update({
        status: 'cancelled',
        cancellation_reason: 'Daily reset - midnight cleanup',
        completed_at: new Date()
      });
      cancelledCount++;
    }
    
    console.log(`✅ ${cancelledCount} tickets cancelled during midnight reset`);
    
    // 2. Optionnel : Supprimer les tickets annulés de la veille (pour libérer les numéros)
    const oldDate = new Date();
    oldDate.setDate(oldDate.getDate() - 7); // Garder 7 jours d'historique
    
    const deletedCount = await Ticket.destroy({
      where: {
        status: 'cancelled',
        createdAt: { [Op.lt]: oldDate }
      }
    });
    
    console.log(`🗑️ ${deletedCount} old cancelled tickets deleted from database`);
    
    // 3. Réinitialiser les compteurs (optionnel - selon ta logique)
    // Pas besoin car ta séquence GLOBALE recommence à 0 le lendemain
    
  } catch (error) {
    console.error('❌ Error during midnight reset:', error);
  }
};

cron.schedule('0 0 * * *', () => {
  console.log('🕛 Running scheduled midnight reset...');
  resetDailyTickets();
});

// Optionnel : Aussi un reset à 23:59 pour les tickets non complétés
cron.schedule('59 23 * * *', () => {
  console.log('⚠️ Pre-midnight cleanup - marking remaining tickets as missed...');
  resetDailyTickets();
});

// ==================== EMPLOYEE ROUTES ====================
// Vérifiez que ces routes sont bien dans votre fichier routes/employeeRoutes.js

console.log('✅ Endpoints manquants ajoutés!');

startServer();
