const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { getUserById } = require('../utils/userHelpers');

class SocketService {
  constructor() {
    this.io = null;
    this.connectedUsers = new Map(); // userId -> socketId
    this.userRooms = new Map(); // userId -> Set of room names
  }

  initialize(server) {
    this.io = new Server(server, {
      cors: {
        origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:3000'],
        credentials: process.env.CORS_CREDENTIALS === 'true',
        methods: ['GET', 'POST']
      },
      transports: ['websocket', 'polling']
    });

    // Authentication middleware
    this.io.use(async (socket, next) => {
      try {
        const token = socket.handshake.auth.token;
        if (!token) {
          return next(new Error('Authentication error: No token provided'));
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await getUserById(decoded.userId);
        
        if (!user) {
          return next(new Error('Authentication error: User not found'));
        }

        socket.userId = user.id;
        socket.user = user;
        next();
      } catch (error) {
        next(new Error('Authentication error: Invalid token'));
      }
    });

    this.io.on('connection', (socket) => {
      this.handleConnection(socket);
    });

    console.log('✅ Socket.IO service initialized');
  }

  handleConnection(socket) {
    const userId = socket.userId;
    const user = socket.user;

    console.log(`User ${user.email} connected with socket ${socket.id}`);

    // Store user connection
    this.connectedUsers.set(userId, socket.id);
    if (!this.userRooms.has(userId)) {
      this.userRooms.set(userId, new Set());
    }

    // Join user-specific room
    const userRoom = `user_${userId}`;
    socket.join(userRoom);
    this.userRooms.get(userId).add(userRoom);

    // Join company-specific room if user has a company
    if (user.companyId) {
      const companyRoom = `company_${user.companyId}`;
      socket.join(companyRoom);
      this.userRooms.get(userId).add(companyRoom);
    }

    // Join role-based rooms
    if (user.role) {
      const roleRoom = `role_${user.role}`;
      socket.join(roleRoom);
      this.userRooms.get(userId).add(roleRoom);
    }

    // Handle custom room joining
    socket.on('join', (data) => {
      if (data.userId && data.userId === userId) {
        const userRoom = `user_${data.userId}`;
        socket.join(userRoom);
        this.userRooms.get(userId).add(userRoom);
      }
      
      if (data.companyId && data.companyId === user.companyId) {
        const companyRoom = `company_${data.companyId}`;
        socket.join(companyRoom);
        this.userRooms.get(userId).add(companyRoom);
      }
    });

    // Handle typing indicators
    socket.on('typing', (data) => {
      socket.to(data.room).emit('typing', {
        userId: userId,
        userName: user.name,
        ...data
      });
    });

    socket.on('stop_typing', (data) => {
      socket.to(data.room).emit('stop_typing', {
        userId: userId,
        userName: user.name,
        ...data
      });
    });

    // Handle custom events
    socket.on('custom_event', (data) => {
      // Handle custom events from clients
      console.log('Custom event received:', data);
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      console.log(`User ${user.email} disconnected: ${reason}`);
      
      // Clean up user data
      this.connectedUsers.delete(userId);
      this.userRooms.delete(userId);

      // Notify others about user going offline
      this.broadcastToCompany(user.companyId, 'user_offline', {
        userId: userId,
        userName: user.name,
        timestamp: new Date().toISOString()
      });
    });

    // Notify others about user coming online
    this.broadcastToCompany(user.companyId, 'user_online', {
      userId: userId,
      userName: user.name,
      timestamp: new Date().toISOString()
    });
  }

  // Send notification to specific user
  sendToUser(userId, event, data) {
    const socketId = this.connectedUsers.get(userId);
    if (socketId) {
      this.io.to(socketId).emit(event, data);
      return true;
    }
    return false;
  }

  // Send notification to all users in a company
  broadcastToCompany(companyId, event, data) {
    if (companyId) {
      this.io.to(`company_${companyId}`).emit(event, data);
    }
  }

  // Send notification to all users with a specific role
  broadcastToRole(role, event, data) {
    this.io.to(`role_${role}`).emit(event, data);
  }

  // Send notification to all connected users
  broadcastToAll(event, data) {
    this.io.emit(event, data);
  }

  // Send notification to specific room
  sendToRoom(room, event, data) {
    this.io.to(room).emit(event, data);
  }

  // Get connected users count
  getConnectedUsersCount() {
    return this.connectedUsers.size;
  }

  // Get connected users for a company
  getCompanyConnectedUsers(companyId) {
    const users = [];
    for (const [userId, socketId] of this.connectedUsers.entries()) {
      const socket = this.io.sockets.sockets.get(socketId);
      if (socket && socket.user.companyId === companyId) {
        users.push({
          userId: userId,
          userName: socket.user.name,
          email: socket.user.email
        });
      }
    }
    return users;
  }

  // Check if user is online
  isUserOnline(userId) {
    return this.connectedUsers.has(userId);
  }

  // Notification methods for different events
  notifyTicketUpdate(ticketId, ticketNumber, companyId, assigneeId = null) {
    const data = {
      ticketId,
      ticketNumber,
      timestamp: new Date().toISOString()
    };

    // Notify company members
    this.broadcastToCompany(companyId, 'ticket_updated', data);

    // Notify assignee specifically if different from company broadcast
    if (assigneeId) {
      this.sendToUser(assigneeId, 'ticket_assigned', {
        ...data,
        assigneeId
      });
    }
  }

  notifyInvoiceCreated(invoiceId, invoiceNumber, companyId, amount) {
    const data = {
      invoiceId,
      invoiceNumber,
      amount,
      timestamp: new Date().toISOString()
    };

    this.broadcastToCompany(companyId, 'invoice_created', data);
  }

  notifyPaymentReceived(paymentId, invoiceNumber, companyId, amount) {
    const data = {
      paymentId,
      invoiceNumber,
      amount,
      timestamp: new Date().toISOString()
    };

    this.broadcastToCompany(companyId, 'payment_received', data);
  }

  notifySystemAnnouncement(message, targetType = 'all', targetId = null) {
    const data = {
      message,
      timestamp: new Date().toISOString()
    };

    switch (targetType) {
      case 'company':
        this.broadcastToCompany(targetId, 'system_announcement', data);
        break;
      case 'role':
        this.broadcastToRole(targetId, 'system_announcement', data);
        break;
      case 'user':
        this.sendToUser(targetId, 'system_announcement', data);
        break;
      default:
        this.broadcastToAll('system_announcement', data);
    }
  }

  notifyMaintenanceNotice(message, scheduledTime = null) {
    const data = {
      message,
      scheduledTime,
      timestamp: new Date().toISOString()
    };

    this.broadcastToAll('maintenance_notice', data);
  }

  // Generic notification method
  sendNotification(userId, message, type = 'info', data = {}) {
    const notificationData = {
      message,
      type,
      timestamp: new Date().toISOString(),
      ...data
    };

    this.sendToUser(userId, 'notification', notificationData);
  }
}

// Create singleton instance
const socketService = new SocketService();

module.exports = socketService;