// backend/src/controllers/ticketController.js

const queueService = require('../services/queueservice');

const ticketController = {
    // PUBLIC - Generate ticket
    generateTicket: async (req, res) => {
        try {
            const { serviceCode, customerName, vipCode } = req.body;
            
            if (!serviceCode) {
                return res.status(400).json({ 
                    success: false, 
                    error: 'Service code required' 
                });
            }

            const result = await queueService.generateTicket(
                serviceCode, 
                customerName || 'Customer',
                vipCode
            );

            if (!result.success) {
                return res.status(400).json(result);
            }

            // ✅ WebSocket - Émettre l'événement de création de ticket
            if (global.io) {
                global.io.emit('ticket_created', result.ticket);
                global.io.emit('stats_update', { type: 'ticket', action: 'create' });
                console.log('📢 WebSocket: ticket_created emitted');
            }

            res.json({
                success: true,
                message: 'Ticket generated',
                data: result.ticket
            });

        } catch (error) {
            res.status(500).json({ 
                success: false, 
                error: error.message 
            });
        }
    },

    // EMPLOYEE - Get next ticket
    getNextTicket: async (req, res) => {
        try {
            const { counterId } = req.body;
            
            if (!counterId) {
                return res.status(400).json({ 
                    success: false, 
                    error: 'Counter ID required' 
                });
            }

            const ticket = await queueService.getNextTicket(counterId);

            if (!ticket) {
                return res.status(404).json({ 
                    success: false, 
                    message: 'No tickets in queue' 
                });
            }

            // ✅ WebSocket - Émettre l'événement d'appel de ticket
            if (global.io) {
                global.io.emit('ticket_called', ticket);
                global.io.emit('stats_update', { type: 'ticket', action: 'called' });
                console.log('📢 WebSocket: ticket_called emitted');
            }

            res.json({
                success: true,
                data: ticket
            });

        } catch (error) {
            res.status(500).json({ 
                success: false, 
                error: error.message 
            });
        }
    },

    // Mark ticket as serving
    serveTicket: async (req, res) => {
        try {
            const { ticketId } = req.body;
            await queueService.serveTicket(ticketId);
            
            // ✅ WebSocket - Émettre l'événement de service en cours
            if (global.io) {
                global.io.emit('ticket_update', { ticketId, status: 'serving' });
                console.log('📢 WebSocket: ticket_serving emitted');
            }
            
            res.json({ success: true });
        } catch (error) {
            res.status(500).json({ 
                success: false, 
                error: error.message 
            });
        }
    },

    // Mark ticket as completed
    completeTicket: async (req, res) => {
        try {
            const { ticketId } = req.body;
            await queueService.completeTicket(ticketId);
            
            // ✅ WebSocket - Émettre l'événement de complétion
            if (global.io) {
                global.io.emit('ticket_completed', { ticketId, status: 'completed' });
                global.io.emit('stats_update', { type: 'ticket', action: 'complete' });
                global.io.emit('daily_report_update', { 
                    date: new Date().toISOString().split('T')[0] 
                });
                console.log('📢 WebSocket: ticket_completed emitted');
            }
            
            res.json({ success: true });
        } catch (error) {
            res.status(500).json({ 
                success: false, 
                error: error.message 
            });
        }
    },

    // Get queue status
    getQueueStatus: async (req, res) => {
        try {
            const { serviceCode } = req.query;
            const status = await queueService.getQueueStatus(serviceCode);
            res.json({ success: true, data: status });
        } catch (error) {
            res.status(500).json({ 
                success: false, 
                error: error.message 
            });
        }
    }
};

module.exports = ticketController;