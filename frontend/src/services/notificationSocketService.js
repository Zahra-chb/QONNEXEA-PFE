// frontend/src/services/notificationSocketService.js

import { io } from 'socket.io-client';
import { SOCKET_URL } from '../config';

class NotificationSocketService {
  constructor() {
    this.socket = null;
    this.ticketNumber = null;
    this.listeners = {
      onPositionUpdate: null,
      onNewNotification: null,
      onTicketCalled: null,
      onConnect: null,
      onDisconnect: null
    };
    this.pendingNotifications = [];
  }

  // Connect to WebSocket and track a ticket
  connect(ticketNumber) {
    if (!ticketNumber) {
      console.error('❌ Cannot connect: No ticket number');
      return false;
    }

    this.ticketNumber = ticketNumber;
    
    console.log(`🔌 Connecting Notification Service for ticket: ${ticketNumber}`);
    
    this.socket = io(SOCKET_URL, {
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      withCredentials: true
    });

    // Connection events
    this.socket.on('connect', () => {
      console.log(`✅ Notification Service connected for ticket: ${this.ticketNumber}`);
      this.socket.emit('track-ticket', this.ticketNumber);
      
      // Send any pending notifications that were queued
      if (this.pendingNotifications.length > 0) {
        console.log(`📦 Sending ${this.pendingNotifications.length} pending notifications`);
        this.pendingNotifications.forEach(notif => {
          if (this.listeners.onNewNotification) {
            this.listeners.onNewNotification(notif);
          }
        });
        this.pendingNotifications = [];
      }
      
      if (this.listeners.onConnect) this.listeners.onConnect();
    });

    this.socket.on('disconnect', () => {
      console.log(`🔴 Notification Service disconnected for ticket: ${this.ticketNumber}`);
      if (this.listeners.onDisconnect) this.listeners.onDisconnect();
    });

    this.socket.on('connect_error', (error) => {
      console.error('❌ Notification Service connection error:', error.message);
    });

    // Position update event
    this.socket.on('ticket-update', (data) => {
      console.log('📍 Position update received:', data);
      if (data.ticket_number === this.ticketNumber) {
        if (this.listeners.onPositionUpdate) {
          this.listeners.onPositionUpdate({
            position: data.position,
            peopleAhead: data.people_ahead,
            waitTime: data.wait_time,
            status: data.status,
            counter: data.counter
          });
        }
      }
    });

    // New notification event (for 7, 5, 2 people ahead)
    this.socket.on('new_notification', (notification) => {
      console.log('📢 NEW NOTIFICATION RECEIVED FROM SOCKET:', notification);
      
      const formattedNotification = {
        id: notification.id || Date.now(),
        title: notification.title || this.getNotificationTitle(notification.type),
        message: notification.message,
        type: notification.type || 'queue_update',
        createdAt: notification.createdAt || new Date(),
        isRead: false
      };
      
      // Call listener immediately if connected
      if (this.listeners.onNewNotification) {
        this.listeners.onNewNotification(formattedNotification);
      } else {
        // Queue for later
        this.pendingNotifications.push(formattedNotification);
      }
    });

    // Ticket called event
    this.socket.on('ticket_called', (data) => {
      console.log('🎫 Ticket called event received:', data);
      if (data.ticket_number === this.ticketNumber) {
        const turnNotification = {
          id: Date.now(),
          title: '🎯 YOUR TURN NOW!',
          message: `Ticket ${data.ticket_number} called to Counter ${data.counter || data.counter_id}. Please proceed now!`,
          type: 'turn_called',
          createdAt: new Date(),
          isRead: false
        };
        
        if (this.listeners.onNewNotification) {
          this.listeners.onNewNotification(turnNotification);
        }
        
        if (this.listeners.onTicketCalled) {
          this.listeners.onTicketCalled({
            ticketNumber: data.ticket_number,
            counter: data.counter || data.counter_id,
            service: data.service,
            timestamp: data.timestamp || new Date()
          });
        }
      }
    });

    return true;
  }

  getNotificationTitle(type) {
    switch(type) {
      case 'queue_update': return 'Queue Update';
      case 'turn_called': return '🎯 Your Turn!';
      case 'appointment_confirmed': return '✅ Appointment Confirmed';
      case 'appointment_cancelled': return '❌ Appointment Cancelled';
      default: return 'Notification';
    }
  }

  // Register callbacks
  onPositionUpdate(callback) {
    this.listeners.onPositionUpdate = callback;
  }

  onNewNotification(callback) {
    this.listeners.onNewNotification = callback;
  }

  onTicketCalled(callback) {
    this.listeners.onTicketCalled = callback;
  }

  onConnect(callback) {
    this.listeners.onConnect = callback;
  }

  onDisconnect(callback) {
    this.listeners.onDisconnect = callback;
  }

  // Disconnect
  disconnect() {
    if (this.socket) {
      console.log(`🔌 Disconnecting Notification Service for ticket: ${this.ticketNumber}`);
      this.socket.emit('untrack-ticket', this.ticketNumber);
      this.socket.disconnect();
      this.socket = null;
      this.ticketNumber = null;
    }
  }

  // Check connection status
  isConnected() {
    return this.socket && this.socket.connected;
  }
}

// Singleton instance
const notificationSocketService = new NotificationSocketService();
export default notificationSocketService;