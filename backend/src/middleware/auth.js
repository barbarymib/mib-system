const jwt = require('jsonwebtoken');
const { queryOne } = require('../config/database');

/**
 * Authenticate JWT token middleware
 */
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
    
    if (!token) {
      return res.status(401).json({
        error: 'Access token required',
        error_ar: 'رمز الوصول مطلوب'
      });
    }
    
    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user details from database
    const user = await queryOne(`
      SELECT 
        u.id,
        u.company_id,
        u.role_id,
        u.email,
        u.first_name,
        u.last_name,
        u.first_name_ar,
        u.last_name_ar,
        u.language,
        u.is_active,
        r.name as role_name,
        r.permissions,
        c.name as company_name,
        c.slug as company_slug,
        c.is_active as company_active
      FROM users u
      JOIN roles r ON u.role_id = r.id
      LEFT JOIN companies c ON u.company_id = c.id
      WHERE u.id = ? AND u.is_active = TRUE
    `, [decoded.userId]);
    
    if (!user) {
      return res.status(401).json({
        error: 'Invalid or expired token',
        error_ar: 'رمز غير صالح أو منتهي الصلاحية'
      });
    }
    
    // Check if company is active (except for super admin)
    if (user.company_id && !user.company_active) {
      return res.status(403).json({
        error: 'Company account is inactive',
        error_ar: 'حساب الشركة غير نشط'
      });
    }
    
    // Parse permissions
    let permissions = [];
    try {
      permissions = JSON.parse(user.permissions || '[]');
    } catch (e) {
      permissions = [];
    }
    
    // Attach user info to request
    req.user = {
      id: user.id,
      companyId: user.company_id,
      roleId: user.role_id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      firstNameAr: user.first_name_ar,
      lastNameAr: user.last_name_ar,
      language: user.language,
      roleName: user.role_name,
      permissions: permissions,
      companyName: user.company_name,
      companySlug: user.company_slug
    };
    
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        error: 'Invalid token',
        error_ar: 'رمز غير صالح'
      });
    } else if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Token expired',
        error_ar: 'انتهت صلاحية الرمز'
      });
    } else {
      console.error('Authentication error:', error);
      return res.status(500).json({
        error: 'Authentication failed',
        error_ar: 'فشل في المصادقة'
      });
    }
  }
};

/**
 * Check if user has specific permission
 */
const hasPermission = (userPermissions, requiredPermission) => {
  if (!userPermissions || !Array.isArray(userPermissions)) {
    return false;
  }
  
  // Super admin has all permissions
  if (userPermissions.includes('*')) {
    return true;
  }
  
  // Check exact permission
  if (userPermissions.includes(requiredPermission)) {
    return true;
  }
  
  // Check wildcard permissions
  const permissionParts = requiredPermission.split('.');
  for (let i = permissionParts.length - 1; i > 0; i--) {
    const wildcardPermission = permissionParts.slice(0, i).join('.') + '.*';
    if (userPermissions.includes(wildcardPermission)) {
      return true;
    }
  }
  
  return false;
};

/**
 * Require specific permission middleware
 */
const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required',
        error_ar: 'المصادقة مطلوبة'
      });
    }
    
    if (!hasPermission(req.user.permissions, permission)) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        error_ar: 'صلاحيات غير كافية',
        required_permission: permission
      });
    }
    
    next();
  };
};

/**
 * Require specific role middleware
 */
const requireRole = (roles) => {
  const roleArray = Array.isArray(roles) ? roles : [roles];
  
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required',
        error_ar: 'المصادقة مطلوبة'
      });
    }
    
    if (!roleArray.includes(req.user.roleName)) {
      return res.status(403).json({
        error: 'Insufficient role privileges',
        error_ar: 'صلاحيات الدور غير كافية',
        required_roles: roleArray,
        user_role: req.user.roleName
      });
    }
    
    next();
  };
};

/**
 * Require company access middleware
 */
const requireCompanyAccess = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      error: 'Authentication required',
      error_ar: 'المصادقة مطلوبة'
    });
  }
  
  // Super admin can access all companies
  if (req.user.roleName === 'Super Admin') {
    return next();
  }
  
  // Get company ID from request (params, body, or query)
  const requestedCompanyId = req.params.companyId || req.body.company_id || req.query.company_id;
  
  if (requestedCompanyId && parseInt(requestedCompanyId) !== req.user.companyId) {
    return res.status(403).json({
      error: 'Access denied to this company',
      error_ar: 'الوصول مرفوض لهذه الشركة'
    });
  }
  
  next();
};

/**
 * Require own resource access middleware
 */
const requireOwnResource = (userIdField = 'user_id') => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Authentication required',
        error_ar: 'المصادقة مطلوبة'
      });
    }
    
    // Super admin and company admin can access all resources in their company
    if (['Super Admin', 'Company Admin'].includes(req.user.roleName)) {
      return next();
    }
    
    // Get user ID from request
    const requestedUserId = req.params.userId || req.body[userIdField] || req.query[userIdField];
    
    if (requestedUserId && parseInt(requestedUserId) !== req.user.id) {
      return res.status(403).json({
        error: 'Access denied to this resource',
        error_ar: 'الوصول مرفوض لهذا المورد'
      });
    }
    
    next();
  };
};

/**
 * Optional authentication middleware (doesn't fail if no token)
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
      return next();
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await queryOne(`
      SELECT 
        u.id,
        u.company_id,
        u.role_id,
        u.email,
        u.first_name,
        u.last_name,
        u.language,
        r.name as role_name,
        r.permissions
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE u.id = ? AND u.is_active = TRUE
    `, [decoded.userId]);
    
    if (user) {
      let permissions = [];
      try {
        permissions = JSON.parse(user.permissions || '[]');
      } catch (e) {
        permissions = [];
      }
      
      req.user = {
        id: user.id,
        companyId: user.company_id,
        roleId: user.role_id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        language: user.language,
        roleName: user.role_name,
        permissions: permissions
      };
    }
    
    next();
  } catch (error) {
    // Ignore authentication errors for optional auth
    next();
  }
};

module.exports = {
  authenticateToken,
  hasPermission,
  requirePermission,
  requireRole,
  requireCompanyAccess,
  requireOwnResource,
  optionalAuth
};