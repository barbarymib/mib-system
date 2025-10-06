import toast from 'react-hot-toast';

/**
 * Notification Service for handling real-time notifications
 */
class NotificationService {
  constructor() {
    this.socket = null;
    this.isInitialized = false;
    this.notificationQueue = [];
    this.handlers = new Map();
  }

  /**
   * Initialize the notification service with socket instance
   * @param {Socket} socket - Socket.IO client instance
   */
  initialize(socket) {
    this.socket = socket;
    this.isInitialized = true;
    
    // Process any queued notifications
    this.processQueue();
    
    console.log('📱 Notification Service initialized');
  }

  /**
   * Process queued notifications
   */
  processQueue() {
    while (this.notificationQueue.length > 0) {
      const notification = this.notificationQueue.shift();
      this.handleNotification(notification);
    }
  }

  /**
   * Handle incoming notification
   * @param {Object} notification - Notification object
   */
  handleNotification(notification) {
    if (!this.isInitialized) {
      this.notificationQueue.push(notification);
      return;
    }

    const { type, title, message, data, priority = 'medium' } = notification;

    // Show toast notification
    this.showToast(type, title, message, priority);

    // Execute custom handlers
    if (this.handlers.has(type)) {
      const handler = this.handlers.get(type);
      try {
        handler(notification);
      } catch (error) {
        console.error(`Error executing handler for notification type ${type}:`, error);
      }
    }

    // Store notification for history
    this.storeNotification(notification);
  }

  /**
   * Show toast notification
   * @param {string} type - Notification type
   * @param {string} title - Notification title
   * @param {string} message - Notification message
   * @param {string} priority - Notification priority
   */
  showToast(type, title, message, priority) {
    const toastMessage = title ? `${title}: ${message}` : message;
    
    const options = {
      duration: this.getToastDuration(priority),
      position: 'top-right',
      style: {
        maxWidth: '400px',
      },
    };

    switch (type) {
      case 'success':
      case 'payment_received':
      case 'invoice_paid':
        toast.success(toastMessage, options);
        break;
      
      case 'error':
      case 'system_error':
        toast.error(toastMessage, { ...options, duration: 6000 });
        break;
      
      case 'warning':
      case 'maintenance_notice':
        toast(toastMessage, {
          ...options,
          icon: '⚠️',
          style: {
            ...options.style,
            background: '#FEF3C7',
            color: '#92400E',
          },
        });
        break;
      
      case 'info':
      case 'ticket_updated':
      case 'ticket_assigned':
      case 'invoice_created':
      case 'system_announcement':
        toast(toastMessage, {
          ...options,
          icon: 'ℹ️',
          style: {
            ...options.style,
            background: '#DBEAFE',
            color: '#1E40AF',
          },
        });
        break;
      
      default:
        toast(toastMessage, options);
    }
  }

  /**
   * Get toast duration based on priority
   * @param {string} priority - Notification priority
   * @returns {number} Duration in milliseconds
   */
  getToastDuration(priority) {
    switch (priority) {
      case 'high':
        return 8000;
      case 'medium':
        return 5000;
      case 'low':
        return 3000;
      default:
        return 5000;
    }
  }

  /**
   * Store notification in local storage for history
   * @param {Object} notification - Notification object
   */
  storeNotification(notification) {
    try {
      const stored = localStorage.getItem('notifications') || '[]';
      const notifications = JSON.parse(stored);
      
      // Add timestamp if not present
      if (!notification.timestamp) {
        notification.timestamp = new Date().toISOString();
      }
      
      // Add to beginning of array
      notifications.unshift(notification);
      
      // Keep only last 100 notifications
      if (notifications.length > 100) {
        notifications.splice(100);
      }
      
      localStorage.setItem('notifications', JSON.stringify(notifications));
    } catch (error) {
      console.error('Error storing notification:', error);
    }
  }

  /**
   * Get stored notifications
   * @param {number} limit - Maximum number of notifications to return
   * @returns {Array} Array of notifications
   */
  getStoredNotifications(limit = 50) {
    try {
      const stored = localStorage.getItem('notifications') || '[]';
      const notifications = JSON.parse(stored);
      return notifications.slice(0, limit);
    } catch (error) {
      console.error('Error getting stored notifications:', error);
      return [];
    }
  }

  /**
   * Clear stored notifications
   */
  clearStoredNotifications() {
    try {
      localStorage.removeItem('notifications');
    } catch (error) {
      console.error('Error clearing stored notifications:', error);
    }
  }

  /**
   * Register a custom handler for a notification type
   * @param {string} type - Notification type
   * @param {Function} handler - Handler function
   */
  registerHandler(type, handler) {
    this.handlers.set(type, handler);
  }

  /**
   * Unregister a handler for a notification type
   * @param {string} type - Notification type
   */
  unregisterHandler(type) {
    this.handlers.delete(type);
  }

  /**
   * Send a notification to a specific user
   * @param {number} userId - Target user ID
   * @param {Object} notification - Notification object
   */
  sendToUser(userId, notification) {
    if (this.socket) {
      this.socket.emit('send_notification', {
        type: 'user',
        targetId: userId,
        notification
      });
    }
  }

  /**
   * Broadcast notification to company
   * @param {number} companyId - Target company ID
   * @param {Object} notification - Notification object
   */
  broadcastToCompany(companyId, notification) {
    if (this.socket) {
      this.socket.emit('send_notification', {
        type: 'company',
        targetId: companyId,
        notification
      });
    }
  }

  /**
   * Broadcast notification to role
   * @param {string} role - Target role
   * @param {Object} notification - Notification object
   */
  broadcastToRole(role, notification) {
    if (this.socket) {
      this.socket.emit('send_notification', {
        type: 'role',
        targetId: role,
        notification
      });
    }
  }

  /**
   * Mark notification as read
   * @param {string} notificationId - Notification ID
   */
  markAsRead(notificationId) {
    try {
      const stored = localStorage.getItem('notifications') || '[]';
      const notifications = JSON.parse(stored);
      
      const notification = notifications.find(n => n.id === notificationId);
      if (notification) {
        notification.read = true;
        localStorage.setItem('notifications', JSON.stringify(notifications));
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }

  /**
   * Get unread notification count
   * @returns {number} Number of unread notifications
   */
  getUnreadCount() {
    try {
      const stored = localStorage.getItem('notifications') || '[]';
      const notifications = JSON.parse(stored);
      return notifications.filter(n => !n.read).length;
    } catch (error) {
      console.error('Error getting unread count:', error);
      return 0;
    }
  }
}

// Create singleton instance
const notificationService = new NotificationService();

export default notificationService;