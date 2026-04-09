// backend/src/services/ticketCleanupService.js

const { Ticket, Counter } = require('../models');
const { Op } = require('sequelize');

class TicketCleanupService {
  constructor() {
    this.isRunning = false;
    this.intervalMinutes = 60; // Run every hour
    this.ticketLifetimeHours = 24; // Cancel tickets older than 24 hours
  }

  /**
   * Start the cleanup scheduler
   */
  start() {
    if (this.isRunning) {
      console.log('⚠️ Ticket cleanup service already running');
      return;
    }

    console.log(`🔄 Starting ticket cleanup service (runs every ${this.intervalMinutes} minutes)`);
    
    // Run immediately on start
    this.cleanupOldTickets();
    
    // Set interval
    this.interval = setInterval(() => {
      this.cleanupOldTickets();
    }, this.intervalMinutes * 60 * 1000);
    
    this.isRunning = true;
  }

  /**
   * Stop the cleanup scheduler
   */
  stop() {
    if (this.interval) {
      clearInterval(this.interval);
      this.isRunning = false;
      console.log('🛑 Ticket cleanup service stopped');
    }
  }

  /**
   * Clean up tickets older than 24 hours
   */
  async cleanupOldTickets() {
    try {
      const cutoffDate = new Date();
      cutoffDate.setHours(cutoffDate.getHours() - this.ticketLifetimeHours);
      
      console.log(`🧹 Running ticket cleanup for tickets older than ${cutoffDate.toISOString()}`);
      
      // Find old tickets that are still waiting or called
      const oldTickets = await Ticket.findAll({
        where: {
          createdAt: { [Op.lt]: cutoffDate },
          status: { [Op.in]: ['waiting', 'called', 'pending'] }
        },
        include: [{ model: Counter, as: 'ticketCounter' }]
      });
      
      if (oldTickets.length === 0) {
        console.log('✅ No old tickets to clean up');
        return { success: true, count: 0, tickets: [] };
      }
      
      console.log(`⚠️ Found ${oldTickets.length} tickets older than ${this.ticketLifetimeHours} hours`);
      
      const results = [];
      
      for (const ticket of oldTickets) {
        try {
          // Release counter if ticket was assigned
          if (ticket.counter_id && ticket.ticketCounter) {
            await ticket.ticketCounter.update({
              status: 'active',
              current_ticket_id: null
            });
            console.log(`  ✅ Released counter ${ticket.ticketCounter.number} from ticket ${ticket.ticket_number}`);
          }
          
          // Mark ticket as cancelled
          await ticket.update({
            status: 'cancelled',
            cancellation_reason: `Auto-cancelled after ${this.ticketLifetimeHours} hours`,
            completed_at: new Date()
          });
          
          results.push({
            ticket_id: ticket.id,
            ticket_number: ticket.ticket_number,
            status: 'cancelled',
            reason: `Auto-cancelled after ${this.ticketLifetimeHours} hours`,
            cancelled_at: new Date()
          });
          
          console.log(`  ❌ Cancelled old ticket: ${ticket.ticket_number}`);
          
          // Broadcast update if WebSocket is available
          if (global.io) {
            global.io.emit('ticket-update', {
              ticket_number: ticket.ticket_number,
              status: 'cancelled',
              cancelled_at: new Date()
            });
          }
          
        } catch (err) {
          console.error(`  ❌ Error cancelling ticket ${ticket.ticket_number}:`, err.message);
        }
      }
      
      console.log(`✅ Ticket cleanup completed: ${results.length} tickets cancelled`);
      
      return {
        success: true,
        count: results.length,
        tickets: results,
        cutoff_date: cutoffDate.toISOString()
      };
      
    } catch (error) {
      console.error('❌ Error during ticket cleanup:', error);
      return { success: false, error: error.message };
    }
  }

  // Add this AFTER the cleanupOldTickets function
  async cancelEndOfDayTickets() {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      console.log('🏢 Running end-of-day cleanup...');
      
      // Find all tickets created today that are not completed
      const ticketsToCancel = await Ticket.findAll({
        where: {
          createdAt: { [Op.between]: [today, tomorrow] },
          status: { [Op.in]: ['waiting', 'called', 'serving'] }
        }
      });
      
      if (ticketsToCancel.length === 0) {
        console.log('✅ No end-of-day tickets to cancel');
        return { success: true, count: 0 };
      }
      
      for (const ticket of ticketsToCancel) {
        await ticket.update({
          status: 'cancelled',
          cancellation_reason: 'Agency closed - end of day',
          completed_at: new Date()
        });
        console.log(`❌ Cancelled ticket: ${ticket.ticket_number}`);
      }
      
      console.log(`✅ Cancelled ${ticketsToCancel.length} end-of-day tickets`);
      return { success: true, count: ticketsToCancel.length };
    } catch (error) {
      console.error('❌ Error in end-of-day cleanup:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Set custom cleanup parameters
   */
  setConfig(lifetimeHours = 24, intervalMinutes = 60) {
    this.ticketLifetimeHours = lifetimeHours;
    this.intervalMinutes = intervalMinutes;
    
    // Restart with new config
    if (this.isRunning) {
      this.stop();
      this.start();
    }
  }

  /**
   * Get cleanup statistics
   */
  async getCleanupStats() {
    const cutoffDate = new Date();
    cutoffDate.setHours(cutoffDate.getHours() - this.ticketLifetimeHours);
    
    const oldTicketsCount = await Ticket.count({
      where: {
        createdAt: { [Op.lt]: cutoffDate },
        status: { [Op.in]: ['waiting', 'called', 'pending'] }
      }
    });
    
    return {
      is_running: this.isRunning,
      lifetime_hours: this.ticketLifetimeHours,
      interval_minutes: this.intervalMinutes,
      tickets_to_clean: oldTicketsCount,
      cutoff_date: cutoffDate.toISOString()
    };
  }
}

module.exports = new TicketCleanupService();