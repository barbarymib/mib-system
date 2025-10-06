const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const { query, queryOne, transaction } = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { sendEmail } = require('../utils/email');
const { generateRandomString } = require('../utils/helpers');

const router = express.Router();

/**
 * @route POST /api/v1/auth/login
 * @desc User login
 * @access Public
 */
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('company_slug').optional().isSlug()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من البيانات',
        details: errors.array()
      });
    }

    const { email, password, company_slug, fcm_token } = req.body;

    // Build query based on whether company_slug is provided
    let userQuery = `
      SELECT 
        u.id,
        u.company_id,
        u.role_id,
        u.email,
        u.password,
        u.first_name,
        u.last_name,
        u.first_name_ar,
        u.last_name_ar,
        u.language,
        u.status,
        u.email_verified_at,
        r.name as role_name,
        r.permissions,
        c.name as company_name,
        c.name as company_slug,
        c.status as company_status,
        c.logo_url as company_logo,
        c.primary_color,
        c.secondary_color
      FROM users u
      JOIN roles r ON u.role_id = r.id
      LEFT JOIN companies c ON u.company_id = c.id
      WHERE u.email = ? AND u.status = 'active'
    `;
    
    const queryParams = [email];
    
    if (company_slug) {
      userQuery += ' AND c.name = ? AND c.status = \'active\'';
      queryParams.push(company_slug);
    }

    const user = await queryOne(userQuery, queryParams);

    if (!user) {
      return res.status(401).json({
        error: 'Invalid credentials',
        error_ar: 'بيانات اعتماد غير صحيحة'
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({
        error: 'Invalid credentials',
        error_ar: 'بيانات اعتماد غير صحيحة'
      });
    }

    // Check if email is verified
    if (!user.email_verified_at) {
      return res.status(401).json({
        error: 'Email not verified',
        error_ar: 'البريد الإلكتروني غير مؤكد',
        requires_verification: true
      });
    }

    // Parse permissions
    let permissions = [];
    try {
      permissions = JSON.parse(user.permissions || '[]');
    } catch (e) {
      permissions = [];
    }

    // Generate JWT tokens
    const tokenPayload = {
      userId: user.id,
      companyId: user.company_id,
      roleId: user.role_id,
      email: user.email
    };

    const accessToken = jwt.sign(tokenPayload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    });

    const refreshToken = jwt.sign(tokenPayload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d'
    });

    // Update last login and FCM token
    const updateData = ['last_login_at = NOW()'];
    const updateParams = [];
    
    if (fcm_token) {
      updateData.push('fcm_token = ?');
      updateParams.push(fcm_token);
    }
    
    updateParams.push(user.id);
    
    await query(`
      UPDATE users 
      SET ${updateData.join(', ')}
      WHERE id = ?
    `, updateParams);

    // Prepare user data for response
    const userData = {
      id: user.id,
      company_id: user.company_id,
      role_id: user.role_id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      first_name_ar: user.first_name_ar,
      last_name_ar: user.last_name_ar,
      language: user.language,
      role_name: user.role_name,
      permissions: permissions,
      company: user.company_id ? {
        id: user.company_id,
        name: user.company_name,
        slug: user.company_slug,
        logo_url: user.company_logo,
        primary_color: user.primary_color,
        secondary_color: user.secondary_color
      } : null
    };

    res.json({
      message: 'Login successful',
      message_ar: 'تم تسجيل الدخول بنجاح',
      user: userData,
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: process.env.JWT_EXPIRES_IN || '7d'
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: 'Login failed',
      error_ar: 'فشل في تسجيل الدخول'
    });
  }
});

/**
 * @route POST /api/v1/auth/register
 * @desc User registration (for clients)
 * @access Public
 */
router.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('first_name').isLength({ min: 2 }),
  body('last_name').isLength({ min: 2 }),
  body('company_slug').isSlug(),
  body('phone').optional().isMobilePhone()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من البيانات',
        details: errors.array()
      });
    }

    const {
      email,
      password,
      first_name,
      last_name,
      first_name_ar,
      last_name_ar,
      phone,
      company_slug,
      language = 'en'
    } = req.body;

    // Check if company exists and is active
    const company = await queryOne(
      'SELECT id, name, status FROM companies WHERE name = ? AND status = \'active\'',
      [company_slug]
    );

    if (!company) {
      return res.status(400).json({
        error: 'Company not found or inactive',
        error_ar: 'الشركة غير موجودة أو غير نشطة'
      });
    }

    // Check if user already exists
    const existingUser = await queryOne(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if (existingUser) {
      return res.status(400).json({
        error: 'User already exists',
        error_ar: 'المستخدم موجود بالفعل'
      });
    }

    // Get client role
    const clientRole = await queryOne(
      'SELECT id FROM roles WHERE name = "Client"'
    );

    if (!clientRole) {
      return res.status(500).json({
        error: 'Client role not found',
        error_ar: 'دور العميل غير موجود'
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, parseInt(process.env.BCRYPT_ROUNDS) || 12);

    // Create user
    const result = await query(`
      INSERT INTO users (
        company_id, role_id, email, password, first_name, last_name,
        first_name_ar, last_name_ar, phone, language, email_verified_at, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), 'active', NOW(), NOW())
    `, [
      company.id,
      clientRole.id,
      email,
      passwordHash,
      first_name,
      last_name,
      first_name_ar || null,
      last_name_ar || null,
      phone || null,
      language
    ]);

    // Create client balance record
    await query(`
      INSERT INTO client_balances (company_id, client_id, balance)
      VALUES (?, ?, 0.00)
    `, [company.id, result.rows.insertId]);

    res.status(201).json({
      message: 'Registration successful',
      message_ar: 'تم التسجيل بنجاح',
      user_id: result.rows.insertId
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      error: 'Registration failed',
      error_ar: 'فشل في التسجيل'
    });
  }
});

/**
 * @route POST /api/v1/auth/refresh
 * @desc Refresh access token
 * @access Public
 */
router.post('/refresh', [
  body('refresh_token').notEmpty()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Refresh token required',
        error_ar: 'رمز التحديث مطلوب'
      });
    }

    const { refresh_token } = req.body;

    // Verify refresh token
    const decoded = jwt.verify(refresh_token, process.env.JWT_SECRET);

    // Check if user still exists and is active
    const user = await queryOne(`
      SELECT id, company_id, role_id, email, status
      FROM users
      WHERE id = ? AND status = 'active'
    `, [decoded.userId]);

    if (!user) {
      return res.status(401).json({
        error: 'Invalid refresh token',
        error_ar: 'رمز التحديث غير صالح'
      });
    }

    // Generate new access token
    const tokenPayload = {
      userId: user.id,
      companyId: user.company_id,
      roleId: user.role_id,
      email: user.email
    };

    const accessToken = jwt.sign(tokenPayload, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    });

    res.json({
      access_token: accessToken,
      expires_in: process.env.JWT_EXPIRES_IN || '7d'
    });

  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'Invalid or expired refresh token',
        error_ar: 'رمز التحديث غير صالح أو منتهي الصلاحية'
      });
    }

    console.error('Token refresh error:', error);
    res.status(500).json({
      error: 'Token refresh failed',
      error_ar: 'فشل في تحديث الرمز'
    });
  }
});

/**
 * @route POST /api/v1/auth/logout
 * @desc User logout
 * @access Private
 */
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    // Clear FCM token
    await query(
      'UPDATE users SET fcm_token = NULL WHERE id = ?',
      [req.user.id]
    );

    res.json({
      message: 'Logout successful',
      message_ar: 'تم تسجيل الخروج بنجاح'
    });

  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      error: 'Logout failed',
      error_ar: 'فشل في تسجيل الخروج'
    });
  }
});

/**
 * @route GET /api/v1/auth/me
 * @desc Get current user info
 * @access Private
 */
router.get('/me', authenticateToken, async (req, res) => {
  try {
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
        u.phone,
        u.avatar_url,
        u.language,
        u.timezone,
        u.preferences,
        u.created_at,
        r.name as role_name,
        r.permissions,
        c.name as company_name,
        c.name as company_slug,
        c.logo_url as company_logo,
        c.primary_color,
        c.secondary_color
      FROM users u
      JOIN roles r ON u.role_id = r.id
      LEFT JOIN companies c ON u.company_id = c.id
      WHERE u.id = ?
    `, [req.user.id]);

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        error_ar: 'المستخدم غير موجود'
      });
    }

    // Parse permissions and preferences
    let permissions = [];
    let preferences = {};
    
    try {
      permissions = JSON.parse(user.permissions || '[]');
      preferences = JSON.parse(user.preferences || '{}');
    } catch (e) {
      permissions = [];
      preferences = {};
    }

    const userData = {
      id: user.id,
      company_id: user.company_id,
      role_id: user.role_id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      first_name_ar: user.first_name_ar,
      last_name_ar: user.last_name_ar,
      phone: user.phone,
      avatar_url: user.avatar_url,
      language: user.language,
      timezone: user.timezone,
      preferences: preferences,
      created_at: user.created_at,
      role_name: user.role_name,
      permissions: permissions,
      company: user.company_id ? {
        id: user.company_id,
        name: user.company_name,
        slug: user.company_slug,
        logo_url: user.company_logo,
        primary_color: user.primary_color,
        secondary_color: user.secondary_color
      } : null
    };

    res.json({
      user: userData
    });

  } catch (error) {
    console.error('Get user info error:', error);
    res.status(500).json({
      error: 'Failed to get user info',
      error_ar: 'فشل في الحصول على معلومات المستخدم'
    });
  }
});

/**
 * @route GET /api/v1/auth/companies
 * @desc Get available companies for login
 * @access Public
 */
router.get('/companies', async (req, res) => {
  try {
    const companies = await query(`
      SELECT id, name, name_ar, logo_url, primary_color, secondary_color
      FROM companies
      WHERE status = 'active'
      ORDER BY name
    `);

    res.json({
      companies: companies.rows
    });

  } catch (error) {
    console.error('Get companies error:', error);
    res.status(500).json({
      error: 'Failed to get companies',
      error_ar: 'فشل في الحصول على الشركات'
    });
  }
});

module.exports = router;