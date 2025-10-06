const express = require('express');
const bcrypt = require('bcryptjs');
const { body, query: queryValidator, param, validationResult } = require('express-validator');
const { query, queryOne, transaction } = require('../config/database');
const { requirePermission, requireCompanyAccess } = require('../middleware/auth');
const { sendEmail } = require('../utils/email');
const { generatePassword } = require('../utils/helpers');

const router = express.Router();

/**
 * @route GET /api/v1/users
 * @desc Get users with filtering and pagination
 * @access Private
 */
router.get('/', [
  queryValidator('page').optional().isInt({ min: 1 }),
  queryValidator('limit').optional().isInt({ min: 1, max: 100 }),
  queryValidator('role').optional().isLength({ min: 1 }),
  queryValidator('status').optional().isIn(['active', 'inactive']),
  queryValidator('search').optional().isLength({ min: 1 })
], requirePermission('users.read'), requireCompanyAccess, async (req, res) => {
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
      page = 1,
      limit = 10,
      role,
      status,
      search,
      company_id
    } = req.query;

    const offset = (page - 1) * limit;
    let whereConditions = [];
    let queryParams = [];

    // Company filter
    if (req.user.roleName === 'Super Admin' && company_id) {
      whereConditions.push('u.company_id = ?');
      queryParams.push(company_id);
    } else if (req.user.companyId) {
      whereConditions.push('u.company_id = ?');
      queryParams.push(req.user.companyId);
    }

    // Role filter
    if (role) {
      whereConditions.push('r.name = ?');
      queryParams.push(role);
    }

    // Status filter
    if (status) {
      whereConditions.push('u.status = ?');
      queryParams.push(status);
    }

    // Search filter
    if (search) {
      whereConditions.push(`(
        u.first_name LIKE ? OR 
        u.last_name LIKE ? OR 
        u.first_name_ar LIKE ? OR 
        u.last_name_ar LIKE ? OR 
        u.email LIKE ? OR 
        u.phone LIKE ?
      )`);
      const searchTerm = `%${search}%`;
      queryParams.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM users u
      JOIN roles r ON u.role_id = r.id
      ${whereClause}
    `;
    const countResult = await queryOne(countQuery, queryParams);
    const total = countResult.total;

    // Get users
    const usersQuery = `
      SELECT 
        u.id,
        u.first_name,
        u.last_name,
        u.first_name_ar,
        u.last_name_ar,
        u.email,
        u.phone,
        u.status,
        u.last_login,
        u.created_at,
        u.updated_at,
        r.name as role_name,
        r.name_ar as role_name_ar,
        c.name as company_name,
        c.name_ar as company_name_ar
      FROM users u
      JOIN roles r ON u.role_id = r.id
      JOIN companies c ON u.company_id = c.id
      ${whereClause}
      ORDER BY u.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const users = await query(usersQuery, [...queryParams, parseInt(limit), offset]);

    res.json({
      users: users.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      error: 'Failed to get users',
      error_ar: 'فشل في الحصول على المستخدمين'
    });
  }
});

/**
 * @route GET /api/v1/users/:id
 * @desc Get single user
 * @access Private
 */
router.get('/:id', [
  param('id').isInt()
], requirePermission('users.read'), requireCompanyAccess, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Invalid user ID',
        error_ar: 'معرف المستخدم غير صالح'
      });
    }

    const userId = req.params.id;
    let whereConditions = ['u.id = ?'];
    let queryParams = [userId];

    // Company access control
    if (req.user.roleName !== 'Super Admin') {
      whereConditions.push('u.company_id = ?');
      queryParams.push(req.user.companyId);
    }

    const user = await queryOne(`
      SELECT 
        u.id,
        u.first_name,
        u.last_name,
        u.first_name_ar,
        u.last_name_ar,
        u.email,
        u.phone,
        u.status,
        u.last_login,
        u.created_at,
        u.updated_at,
        r.name as role_name,
        r.name_ar as role_name_ar,
        r.permissions,
        c.name as company_name,
        c.name_ar as company_name_ar
      FROM users u
      JOIN roles r ON u.role_id = r.id
      JOIN companies c ON u.company_id = c.id
      WHERE ${whereConditions.join(' AND ')}
    `, queryParams);

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        error_ar: 'المستخدم غير موجود'
      });
    }

    // Get user statistics if it's a technician or client
    let stats = {};
    
    if (user.role_name === 'Technician') {
      const techStats = await queryOne(`
        SELECT 
          COUNT(*) as total_tickets,
          COUNT(CASE WHEN status = 'open' THEN 1 END) as open_tickets,
          COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress_tickets,
          COUNT(CASE WHEN status = 'resolved' THEN 1 END) as resolved_tickets,
          COUNT(CASE WHEN status = 'closed' THEN 1 END) as closed_tickets
        FROM tickets 
        WHERE technician_id = ?
      `, [userId]);
      
      const paymentStats = await queryOne(`
        SELECT 
          COUNT(*) as total_payments,
          COALESCE(SUM(amount), 0) as total_amount
        FROM technician_payments 
        WHERE technician_id = ?
      `, [userId]);
      
      stats = {
        tickets: techStats,
        payments: paymentStats
      };
    } else if (user.role_name === 'Client') {
      const clientStats = await queryOne(`
        SELECT 
          COUNT(*) as total_tickets,
          COUNT(CASE WHEN status = 'open' THEN 1 END) as open_tickets,
          COUNT(CASE WHEN status = 'closed' THEN 1 END) as closed_tickets
        FROM tickets 
        WHERE client_id = ?
      `, [userId]);
      
      const balanceStats = await queryOne(`
        SELECT 
          COALESCE(balance, 0) as current_balance
        FROM client_balances 
        WHERE client_id = ?
      `, [userId]);
      
      stats = {
        tickets: clientStats,
        balance: balanceStats || { current_balance: 0 }
      };
    }

    res.json({
      user: user,
      stats: stats
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      error: 'Failed to get user',
      error_ar: 'فشل في الحصول على المستخدم'
    });
  }
});

/**
 * @route POST /api/v1/users
 * @desc Create new user
 * @access Private
 */
router.post('/', [
  body('first_name').isLength({ min: 2, max: 50 }),
  body('last_name').isLength({ min: 2, max: 50 }),
  body('email').isEmail().normalizeEmail(),
  body('phone').optional().isMobilePhone(),
  body('role_id').isInt(),
  body('company_id').optional().isInt(),
  body('password').optional().isLength({ min: 8 }),
  body('send_welcome_email').optional().isBoolean()
], requirePermission('users.create'), requireCompanyAccess, async (req, res) => {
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
      first_name,
      last_name,
      first_name_ar,
      last_name_ar,
      email,
      phone,
      role_id,
      company_id,
      password,
      send_welcome_email = true
    } = req.body;

    // Determine company ID
    let targetCompanyId = company_id;
    if (req.user.roleName !== 'Super Admin') {
      targetCompanyId = req.user.companyId;
    }

    // Check if email already exists
    const existingUser = await queryOne(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if (existingUser) {
      return res.status(400).json({
        error: 'Email already exists',
        error_ar: 'البريد الإلكتروني موجود بالفعل'
      });
    }

    // Validate role exists and user can assign it
    const role = await queryOne(
      'SELECT id, name FROM roles WHERE id = ?',
      [role_id]
    );

    if (!role) {
      return res.status(400).json({
        error: 'Invalid role',
        error_ar: 'دور غير صالح'
      });
    }

    // Check role assignment permissions
    if (req.user.roleName === 'Company Admin' && role.name === 'Super Admin') {
      return res.status(403).json({
        error: 'Cannot assign Super Admin role',
        error_ar: 'لا يمكن تعيين دور المدير العام'
      });
    }

    // Generate password if not provided
    const userPassword = password || generatePassword();
    const hashedPassword = await bcrypt.hash(userPassword, 12);

    // Create user
    const result = await query(`
      INSERT INTO users (
        company_id, role_id, first_name, last_name, first_name_ar, 
        last_name_ar, email, phone, password, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW(), NOW())
    `, [
      targetCompanyId,
      role_id,
      first_name,
      last_name,
      first_name_ar || null,
      last_name_ar || null,
      email,
      phone || null,
      hashedPassword
    ]);

    const userId = result.rows.insertId;

    // Create client balance if user is a client
    if (role.name === 'Client') {
      await query(`
        INSERT INTO client_balances (client_id, balance)
        VALUES (?, 0)
      `, [userId]);
    }

    // Send welcome email
    if (send_welcome_email) {
      try {
        await sendEmail({
          to: email,
          subject: 'Welcome to MiB Technology System',
          template: 'welcome',
          data: {
            first_name: first_name,
            email: email,
            password: userPassword,
            login_url: process.env.WEB_APP_URL
          }
        });
      } catch (emailError) {
        console.error('Failed to send welcome email:', emailError);
        // Don't fail user creation if email fails
      }
    }

    res.status(201).json({
      message: 'User created successfully',
      message_ar: 'تم إنشاء المستخدم بنجاح',
      user_id: userId,
      temporary_password: !password ? userPassword : undefined
    });

  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({
      error: 'Failed to create user',
      error_ar: 'فشل في إنشاء المستخدم'
    });
  }
});

/**
 * @route PUT /api/v1/users/:id
 * @desc Update user
 * @access Private
 */
router.put('/:id', [
  param('id').isInt(),
  body('first_name').optional().isLength({ min: 2, max: 50 }),
  body('last_name').optional().isLength({ min: 2, max: 50 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('phone').optional().isMobilePhone(),
  body('role_id').optional().isInt(),
  body('status').optional().isIn(['active', 'inactive']),
  body('password').optional().isLength({ min: 8 })
], requirePermission('users.update'), requireCompanyAccess, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من البيانات',
        details: errors.array()
      });
    }

    const userId = req.params.id;
    const updates = req.body;

    // Get current user
    let whereConditions = ['u.id = ?'];
    let queryParams = [userId];

    if (req.user.roleName !== 'Super Admin') {
      whereConditions.push('u.company_id = ?');
      queryParams.push(req.user.companyId);
    }

    const currentUser = await queryOne(`
      SELECT u.*, r.name as role_name
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE ${whereConditions.join(' AND ')}
    `, queryParams);

    if (!currentUser) {
      return res.status(404).json({
        error: 'User not found',
        error_ar: 'المستخدم غير موجود'
      });
    }

    // Check permissions
    if (req.user.roleName === 'Company Admin' && currentUser.role_name === 'Super Admin') {
      return res.status(403).json({
        error: 'Cannot modify Super Admin',
        error_ar: 'لا يمكن تعديل المدير العام'
      });
    }

    // Users can only update their own profile (limited fields)
    if (req.user.id === parseInt(userId)) {
      const allowedFields = ['first_name', 'last_name', 'first_name_ar', 'last_name_ar', 'phone', 'password'];
      const updateFields = Object.keys(updates);
      const invalidFields = updateFields.filter(field => !allowedFields.includes(field));
      
      if (invalidFields.length > 0) {
        return res.status(403).json({
          error: 'Cannot update these fields',
          error_ar: 'لا يمكن تحديث هذه الحقول',
          invalid_fields: invalidFields
        });
      }
    }

    // Check email uniqueness if updating email
    if (updates.email && updates.email !== currentUser.email) {
      const existingUser = await queryOne(
        'SELECT id FROM users WHERE email = ? AND id != ?',
        [updates.email, userId]
      );

      if (existingUser) {
        return res.status(400).json({
          error: 'Email already exists',
          error_ar: 'البريد الإلكتروني موجود بالفعل'
        });
      }
    }

    // Validate role if updating
    if (updates.role_id) {
      const role = await queryOne(
        'SELECT id, name FROM roles WHERE id = ?',
        [updates.role_id]
      );

      if (!role) {
        return res.status(400).json({
          error: 'Invalid role',
          error_ar: 'دور غير صالح'
        });
      }

      if (req.user.roleName === 'Company Admin' && role.name === 'Super Admin') {
        return res.status(403).json({
          error: 'Cannot assign Super Admin role',
          error_ar: 'لا يمكن تعيين دور المدير العام'
        });
      }
    }

    // Build update query
    const updateFields = [];
    const updateParams = [];

    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined && key !== 'password') {
        updateFields.push(`${key} = ?`);
        updateParams.push(value);
      }
    });

    // Handle password update separately
    if (updates.password) {
      const hashedPassword = await bcrypt.hash(updates.password, 12);
      updateFields.push('password = ?');
      updateParams.push(hashedPassword);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        error: 'No changes detected',
        error_ar: 'لم يتم اكتشاف تغييرات'
      });
    }

    // Add updated_at
    updateFields.push('updated_at = NOW()');
    updateParams.push(userId);

    // Update user
    await query(`
      UPDATE users 
      SET ${updateFields.join(', ')}
      WHERE id = ?
    `, updateParams);

    res.json({
      message: 'User updated successfully',
      message_ar: 'تم تحديث المستخدم بنجاح'
    });

  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      error: 'Failed to update user',
      error_ar: 'فشل في تحديث المستخدم'
    });
  }
});

/**
 * @route DELETE /api/v1/users/:id
 * @desc Delete user (soft delete)
 * @access Private
 */
router.delete('/:id', [
  param('id').isInt()
], requirePermission('users.delete'), requireCompanyAccess, async (req, res) => {
  try {
    const userId = req.params.id;

    // Check if user exists and permissions
    let whereConditions = ['u.id = ?'];
    let queryParams = [userId];

    if (req.user.roleName !== 'Super Admin') {
      whereConditions.push('u.company_id = ?');
      queryParams.push(req.user.companyId);
    }

    const user = await queryOne(`
      SELECT u.id, u.status, r.name as role_name
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE ${whereConditions.join(' AND ')}
    `, queryParams);

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        error_ar: 'المستخدم غير موجود'
      });
    }

    // Cannot delete Super Admin
    if (user.role_name === 'Super Admin') {
      return res.status(403).json({
        error: 'Cannot delete Super Admin',
        error_ar: 'لا يمكن حذف المدير العام'
      });
    }

    // Cannot delete self
    if (parseInt(userId) === req.user.id) {
      return res.status(403).json({
        error: 'Cannot delete yourself',
        error_ar: 'لا يمكن حذف نفسك'
      });
    }

    // Soft delete by setting status to inactive
    await query(`
      UPDATE users 
      SET status = 'inactive', updated_at = NOW()
      WHERE id = ?
    `, [userId]);

    res.json({
      message: 'User deleted successfully',
      message_ar: 'تم حذف المستخدم بنجاح'
    });

  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      error: 'Failed to delete user',
      error_ar: 'فشل في حذف المستخدم'
    });
  }
});

/**
 * @route GET /api/v1/users/roles
 * @desc Get available roles
 * @access Private
 */
router.get('/roles', requirePermission('users.read'), async (req, res) => {
  try {
    let rolesQuery = 'SELECT id, name, name_ar, description, description_ar FROM roles';
    let queryParams = [];

    // Company Admins cannot see Super Admin role
    if (req.user.roleName === 'Company Admin') {
      rolesQuery += ' WHERE name != ?';
      queryParams.push('Super Admin');
    }

    rolesQuery += ' ORDER BY name';

    const roles = await query(rolesQuery, queryParams);

    res.json({
      roles: roles.rows
    });

  } catch (error) {
    console.error('Get roles error:', error);
    res.status(500).json({
      error: 'Failed to get roles',
      error_ar: 'فشل في الحصول على الأدوار'
    });
  }
});

module.exports = router;