const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

// Import configurations and utilities
const { connectDB } = require('./config/database');
const { initializeFirebase } = require('./config/firebase');
const { errorHandler } = require('./middleware/errorHandler');
const { authenticateToken } = require('./middleware/auth');
const socketService = require('./services/socketService');

// Import routes
const authRoutes = require('./routes/auth');
const billingRoutes = require('./routes/billing');
const companyRoutes = require('./routes/companies');
const userRoutes = require('./routes/users');
const ticketRoutes = require('./routes/tickets');
const invoiceRoutes = require('./routes/invoices');
const paymentRoutes = require('./routes/payments');
const notificationRoutes = require('./routes/notifications');
const reportRoutes = require('./routes/reports');
const settingRoutes = require('./routes/settings');
const uploadRoutes = require('./routes/uploads');

const app = express();
const PORT = process.env.PORT || 3001;

// Create necessary directories
const createDirectories = () => {
  const dirs = ['./uploads', './logs', './backups'];
  dirs.forEach(dir => {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  });
};

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: {
    error: 'Too many requests from this IP, please try again later.',
    error_ar: 'عدد كبير جداً من الطلبات من هذا العنوان، يرجى المحاولة لاحقاً.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api', limiter);

// CORS configuration
const corsOptions = {
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:3000'],
  credentials: process.env.CORS_CREDENTIALS === 'true',
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compression middleware
app.use(compression());

// Logging middleware
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined'));
}

// Static files
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  });
});

// API routes
const apiRouter = express.Router();

// Public routes (no authentication required)
apiRouter.use('/auth', authRoutes);

// Protected routes (authentication required)
apiRouter.use('/billing', authenticateToken, billingRoutes);
apiRouter.use('/companies', authenticateToken, companyRoutes);
apiRouter.use('/users', authenticateToken, userRoutes);
apiRouter.use('/tickets', authenticateToken, ticketRoutes);
apiRouter.use('/invoices', authenticateToken, invoiceRoutes);
apiRouter.use('/payments', authenticateToken, paymentRoutes);
apiRouter.use('/notifications', authenticateToken, notificationRoutes);
apiRouter.use('/reports', authenticateToken, reportRoutes);
apiRouter.use('/settings', authenticateToken, settingRoutes);
apiRouter.use('/uploads', authenticateToken, uploadRoutes);

// Mount API routes
app.use(`/api/${process.env.API_VERSION || 'v1'}`, apiRouter);

// 404 handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    error: 'API endpoint not found',
    error_ar: 'نقطة النهاية غير موجودة',
    path: req.originalUrl
  });
});

// Global error handler
app.use(errorHandler);

// Graceful shutdown
const gracefulShutdown = (signal) => {
  console.log(`Received ${signal}. Starting graceful shutdown...`);
  
  server.close(() => {
    console.log('HTTP server closed.');
    
    // Close database connections
    if (global.db) {
      global.db.end(() => {
        console.log('Database connections closed.');
        process.exit(0);
      });
    } else {
      process.exit(0);
    }
  });
  
  // Force close after 30 seconds
  setTimeout(() => {
    console.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 30000);
};

// Initialize server
const startServer = async () => {
  try {
    // Create necessary directories
    createDirectories();
    
    // Connect to database
    await connectDB();
    console.log('✅ Database connected successfully');
    
    // Initialize Firebase for push notifications
    if (process.env.FIREBASE_PROJECT_ID) {
      await initializeFirebase();
      console.log('✅ Firebase initialized successfully');
    }
    
    // Start server
    const server = app.listen(PORT, () => {
      console.log(`🚀 MiB Technology System API Server running on port ${PORT}`);
      console.log(`📱 Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`🌐 API Base URL: http://localhost:${PORT}/api/${process.env.API_VERSION || 'v1'}`);
      console.log(`💚 Health Check: http://localhost:${PORT}/health`);
    });

    // Initialize Socket.IO
    socketService.initialize(server);
    
    // Make socketService globally available
    global.socketService = socketService;
    
    // Handle graceful shutdown
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    
    return server;
    
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Start the server
if (require.main === module) {
  startServer();
}

module.exports = app;