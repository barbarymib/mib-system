const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');

const app = express();
const server = http.createServer(app);

// Configure CORS for Socket.IO
const io = socketIo(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Middleware
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// Store connected clients
const connectedClients = new Map();

// Socket.IO connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  connectedClients.set(socket.id, socket);

  // Handle test notifications from frontend
  socket.on('test-notification', (data) => {
    console.log('Received test notification:', data);
    
    // Create a notification object
    const notification = {
      id: Date.now().toString(),
      title: data.title || 'Test Notification',
      message: data.message || 'This is a test notification',
      type: data.type || 'info',
      timestamp: new Date().toISOString(),
      userId: data.userId || 'test-user'
    };

    // Broadcast to all connected clients
    io.emit('notification', notification);
    console.log('Broadcasted notification:', notification);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
    connectedClients.delete(socket.id);
  });
});

// REST API endpoints for testing
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Test notification server is running',
    connectedClients: connectedClients.size,
    timestamp: new Date().toISOString()
  });
});

// Send test notification via API
app.post('/api/v1/notifications/send-test', (req, res) => {
  try {
    const { title, message, type = 'info', target = 'all' } = req.body;

    const notification = {
      id: Date.now().toString(),
      title: title || 'API Test Notification',
      message: message || 'This notification was sent via API',
      type,
      timestamp: new Date().toISOString(),
      target
    };

    // Broadcast to all connected clients
    io.emit('notification', notification);
    
    console.log('API notification sent:', notification);
    
    res.json({
      success: true,
      message: 'Notification sent successfully',
      notification,
      clientsNotified: connectedClients.size
    });
  } catch (error) {
    console.error('Error sending notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send notification',
      error: error.message
    });
  }
});

// Send system announcement
app.post('/api/v1/notifications/send-system-announcement', (req, res) => {
  try {
    const { title, message, priority = 'normal' } = req.body;

    const notification = {
      id: Date.now().toString(),
      title: title || 'System Announcement',
      message: message || 'This is a system-wide announcement',
      type: priority === 'high' ? 'warning' : 'info',
      timestamp: new Date().toISOString(),
      isSystemAnnouncement: true
    };

    // Broadcast to all connected clients
    io.emit('notification', notification);
    
    console.log('System announcement sent:', notification);
    
    res.json({
      success: true,
      message: 'System announcement sent successfully',
      notification,
      clientsNotified: connectedClients.size
    });
  } catch (error) {
    console.error('Error sending system announcement:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send system announcement',
      error: error.message
    });
  }
});

// Quick test endpoints
app.post('/api/v1/notifications/quick-test/:type', (req, res) => {
  try {
    const { type } = req.params;
    const messages = {
      ticket: {
        title: 'New Ticket Created',
        message: 'A new support ticket #12345 has been created and assigned to you.',
        type: 'info'
      },
      invoice: {
        title: 'Invoice Generated',
        message: 'Invoice #INV-2024-001 has been generated for $1,250.00.',
        type: 'success'
      },
      payment: {
        title: 'Payment Received',
        message: 'Payment of $1,250.00 has been received for Invoice #INV-2024-001.',
        type: 'success'
      },
      system: {
        title: 'System Maintenance',
        message: 'Scheduled maintenance will begin in 30 minutes.',
        type: 'warning'
      },
      error: {
        title: 'System Error',
        message: 'An error occurred while processing your request. Please try again.',
        type: 'error'
      }
    };

    const template = messages[type] || messages.ticket;
    
    const notification = {
      id: Date.now().toString(),
      ...template,
      timestamp: new Date().toISOString(),
      quickTest: true
    };

    // Broadcast to all connected clients
    io.emit('notification', notification);
    
    console.log(`Quick test ${type} notification sent:`, notification);
    
    res.json({
      success: true,
      message: `${type} notification sent successfully`,
      notification,
      clientsNotified: connectedClients.size
    });
  } catch (error) {
    console.error('Error sending quick test notification:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send quick test notification',
      error: error.message
    });
  }
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`🚀 Test notification server running on port ${PORT}`);
  console.log(`📡 Socket.IO server ready for connections`);
  console.log(`🌐 Health check: http://localhost:${PORT}/health`);
  console.log(`📬 Test API: http://localhost:${PORT}/api/v1/notifications/send-test`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});