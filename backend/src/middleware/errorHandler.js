const fs = require('fs').promises;
const path = require('path');

/**
 * Log error to file
 */
const logError = async (error, req) => {
  try {
    const logDir = path.join(process.cwd(), 'logs');
    await fs.mkdir(logDir, { recursive: true });
    
    const logFile = path.join(logDir, `error-${new Date().toISOString().split('T')[0]}.log`);
    
    const logEntry = {
      timestamp: new Date().toISOString(),
      method: req.method,
      url: req.originalUrl,
      ip: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent'),
      userId: req.user?.id,
      companyId: req.user?.company_id,
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack,
        code: error.code,
        errno: error.errno,
        sqlState: error.sqlState,
        sqlMessage: error.sqlMessage
      },
      body: req.body,
      params: req.params,
      query: req.query
    };
    
    await fs.appendFile(logFile, JSON.stringify(logEntry) + '\n');
  } catch (logError) {
    console.error('Failed to log error:', logError);
  }
};

/**
 * Get error details based on error type
 */
const getErrorDetails = (error) => {
  // Database errors
  if (error.code === 'ER_DUP_ENTRY') {
    return {
      status: 409,
      message: 'Duplicate entry - record already exists',
      message_ar: 'مدخل مكرر - السجل موجود بالفعل',
      type: 'DUPLICATE_ENTRY'
    };
  }
  
  if (error.code === 'ER_NO_REFERENCED_ROW_2') {
    return {
      status: 400,
      message: 'Referenced record does not exist',
      message_ar: 'السجل المرجعي غير موجود',
      type: 'FOREIGN_KEY_CONSTRAINT'
    };
  }
  
  if (error.code === 'ER_ROW_IS_REFERENCED_2') {
    return {
      status: 400,
      message: 'Cannot delete record - it is referenced by other records',
      message_ar: 'لا يمكن حذف السجل - مرجع من سجلات أخرى',
      type: 'FOREIGN_KEY_CONSTRAINT'
    };
  }
  
  if (error.code === 'ER_DATA_TOO_LONG') {
    return {
      status: 400,
      message: 'Data too long for column',
      message_ar: 'البيانات طويلة جداً للعمود',
      type: 'DATA_TOO_LONG'
    };
  }
  
  if (error.code === 'ER_BAD_NULL_ERROR') {
    return {
      status: 400,
      message: 'Required field cannot be null',
      message_ar: 'الحقل المطلوب لا يمكن أن يكون فارغاً',
      type: 'NULL_CONSTRAINT'
    };
  }
  
  if (error.code === 'ECONNREFUSED') {
    return {
      status: 503,
      message: 'Database connection refused',
      message_ar: 'رفض الاتصال بقاعدة البيانات',
      type: 'DATABASE_CONNECTION_ERROR'
    };
  }
  
  if (error.code === 'PROTOCOL_CONNECTION_LOST') {
    return {
      status: 503,
      message: 'Database connection lost',
      message_ar: 'فقدان الاتصال بقاعدة البيانات',
      type: 'DATABASE_CONNECTION_ERROR'
    };
  }
  
  // JWT errors
  if (error.name === 'JsonWebTokenError') {
    return {
      status: 401,
      message: 'Invalid token',
      message_ar: 'رمز غير صالح',
      type: 'INVALID_TOKEN'
    };
  }
  
  if (error.name === 'TokenExpiredError') {
    return {
      status: 401,
      message: 'Token expired',
      message_ar: 'انتهت صلاحية الرمز',
      type: 'TOKEN_EXPIRED'
    };
  }
  
  // Validation errors
  if (error.name === 'ValidationError') {
    return {
      status: 400,
      message: 'Validation failed',
      message_ar: 'فشل في التحقق من صحة البيانات',
      type: 'VALIDATION_ERROR'
    };
  }
  
  // File upload errors
  if (error.code === 'LIMIT_FILE_SIZE') {
    return {
      status: 413,
      message: 'File too large',
      message_ar: 'الملف كبير جداً',
      type: 'FILE_TOO_LARGE'
    };
  }
  
  if (error.code === 'LIMIT_FILE_COUNT') {
    return {
      status: 413,
      message: 'Too many files',
      message_ar: 'عدد كبير جداً من الملفات',
      type: 'TOO_MANY_FILES'
    };
  }
  
  if (error.code === 'LIMIT_UNEXPECTED_FILE') {
    return {
      status: 400,
      message: 'Unexpected file field',
      message_ar: 'حقل ملف غير متوقع',
      type: 'UNEXPECTED_FILE'
    };
  }
  
  // Permission errors
  if (error.message && error.message.includes('permission')) {
    return {
      status: 403,
      message: 'Insufficient permissions',
      message_ar: 'صلاحيات غير كافية',
      type: 'INSUFFICIENT_PERMISSIONS'
    };
  }
  
  // Rate limiting errors
  if (error.message && error.message.includes('Too many requests')) {
    return {
      status: 429,
      message: 'Too many requests',
      message_ar: 'عدد كبير جداً من الطلبات',
      type: 'RATE_LIMIT_EXCEEDED'
    };
  }
  
  // Default server error
  return {
    status: 500,
    message: 'Internal server error',
    message_ar: 'خطأ داخلي في الخادم',
    type: 'INTERNAL_SERVER_ERROR'
  };
};

/**
 * Main error handler middleware
 */
const errorHandler = async (error, req, res, next) => {
  // Log the error
  console.error('❌ Error occurred:', {
    message: error.message,
    stack: error.stack,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    userId: req.user?.id
  });
  
  // Log to file in production
  if (process.env.NODE_ENV === 'production') {
    await logError(error, req);
  }
  
  // Get error details
  const errorDetails = getErrorDetails(error);
  
  // Prepare response
  const response = {
    success: false,
    error: errorDetails.message,
    error_ar: errorDetails.message_ar,
    type: errorDetails.type,
    timestamp: new Date().toISOString()
  };
  
  // Add additional details in development
  if (process.env.NODE_ENV === 'development') {
    response.details = {
      message: error.message,
      stack: error.stack,
      code: error.code,
      errno: error.errno
    };
  }
  
  // Add request ID if available
  if (req.requestId) {
    response.requestId = req.requestId;
  }
  
  // Send error response
  res.status(errorDetails.status).json(response);
};

/**
 * Handle 404 errors
 */
const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Resource not found',
    error_ar: 'المورد غير موجود',
    type: 'NOT_FOUND',
    path: req.originalUrl,
    timestamp: new Date().toISOString()
  });
};

/**
 * Async error wrapper
 */
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * Custom error class
 */
class AppError extends Error {
  constructor(message, statusCode = 500, type = 'GENERIC_ERROR', messageAr = null) {
    super(message);
    this.statusCode = statusCode;
    this.type = type;
    this.messageAr = messageAr;
    this.isOperational = true;
    
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Create validation error
 */
const createValidationError = (message, messageAr = null) => {
  return new AppError(message, 400, 'VALIDATION_ERROR', messageAr);
};

/**
 * Create authorization error
 */
const createAuthError = (message = 'Unauthorized', messageAr = 'غير مخول') => {
  return new AppError(message, 401, 'UNAUTHORIZED', messageAr);
};

/**
 * Create forbidden error
 */
const createForbiddenError = (message = 'Forbidden', messageAr = 'محظور') => {
  return new AppError(message, 403, 'FORBIDDEN', messageAr);
};

/**
 * Create not found error
 */
const createNotFoundError = (message = 'Not found', messageAr = 'غير موجود') => {
  return new AppError(message, 404, 'NOT_FOUND', messageAr);
};

/**
 * Create conflict error
 */
const createConflictError = (message, messageAr = null) => {
  return new AppError(message, 409, 'CONFLICT', messageAr);
};

/**
 * Create server error
 */
const createServerError = (message = 'Internal server error', messageAr = 'خطأ داخلي في الخادم') => {
  return new AppError(message, 500, 'INTERNAL_SERVER_ERROR', messageAr);
};

module.exports = {
  errorHandler,
  notFoundHandler,
  asyncHandler,
  AppError,
  createValidationError,
  createAuthError,
  createForbiddenError,
  createNotFoundError,
  createConflictError,
  createServerError
};