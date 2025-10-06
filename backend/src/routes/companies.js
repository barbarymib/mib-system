const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const { query: dbQuery, queryOne, buildWhereClause, buildPagination } = require('../config/database');
const { requireRole, requirePermission } = require('../middleware/auth');
const { generateSecurePassword } = require('../utils/helpers');
const { sendWelcomeEmail } = require('../utils/email');
const bcrypt = require('bcryptjs');

const router = express.Router();

/**
 * Get companies list (Super Admin only)
 * GET /api/v1/companies
 */
router.get('/', [
  requireRole('Super Admin'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('search').optional().isLength({ min: 1, max: 100 }).withMessage('Search must be 1-100 characters'),
  query('status').optional().isIn(['active', 'inactive']).withMessage('Status must be active or inactive')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من صحة البيانات',
        details: errors.array()
      });
    }

    const { page = 1, limit = 20, search, status } = req.query;
    const offset = (page - 1) * limit;

    // Build where clause
    const conditions = [];
    const params = [];

    if (search) {
      conditions.push('(name LIKE ? OR name_ar LIKE ? OR email LIKE ?)');
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Get total count
    const countResult = await queryOne(`
      SELECT COUNT(*) as total
      FROM companies
      ${whereClause}
    `, params);

    // Get companies
    const companies = await dbQuery(`
      SELECT 
        id, name, name_ar, email, phone, address, address_ar,
        logo_url, primary_color, secondary_color, status,
        created_at, updated_at,
        (SELECT COUNT(*) FROM users WHERE company_id = companies.id AND status = 'active') as active_users,
        (SELECT COUNT(*) FROM tickets WHERE company_id = companies.id) as total_tickets,
        (SELECT COALESCE(SUM(total_amount), 0) FROM invoices WHERE company_id = companies.id AND status = 'paid') as total_revenue
      FROM companies
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `, [...params, parseInt(limit), offset]);

    res.json({
      success: true,
      data: companies.rows,
      pagination: buildPagination(page, limit, countResult.total)
    });

  } catch (error) {
    console.error('Get companies error:', error);
    res.status(500).json({
      error: 'Failed to fetch companies',
      error_ar: 'فشل في جلب الشركات'
    });
  }
});

/**
 * Get company details (Super Admin only)
 * GET /api/v1/companies/:id
 */
router.get('/:id', [
  requireRole('Super Admin'),
  param('id').isInt().withMessage('Company ID must be an integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من صحة البيانات',
        details: errors.array()
      });
    }

    const companyId = parseInt(req.params.id);

    // Get company details with statistics
    const company = await queryOne(`
      SELECT 
        c.*,
        (SELECT COUNT(*) FROM users WHERE company_id = c.id AND status = 'active') as active_users,
        (SELECT COUNT(*) FROM users WHERE company_id = c.id AND status = 'inactive') as inactive_users,
        (SELECT COUNT(*) FROM tickets WHERE company_id = c.id) as total_tickets,
        (SELECT COUNT(*) FROM tickets WHERE company_id = c.id AND status = 'open') as open_tickets,
        (SELECT COUNT(*) FROM invoices WHERE company_id = c.id) as total_invoices,
        (SELECT COALESCE(SUM(total_amount), 0) FROM invoices WHERE company_id = c.id AND status = 'paid') as total_revenue,
        (SELECT COALESCE(SUM(total_amount), 0) FROM invoices WHERE company_id = c.id AND status IN ('pending', 'partially_paid')) as pending_revenue
      FROM companies c
      WHERE c.id = ?
    `, [companyId]);

    if (!company) {
      return res.status(404).json({
        error: 'Company not found',
        error_ar: 'الشركة غير موجودة'
      });
    }

    // Get recent activity
    const recentTickets = await dbQuery(`
      SELECT id, ticket_number, title, status, created_at
      FROM tickets
      WHERE company_id = ?
      ORDER BY created_at DESC
      LIMIT 5
    `, [companyId]);

    const recentInvoices = await dbQuery(`
      SELECT id, invoice_number, total_amount, status, created_at
      FROM invoices
      WHERE company_id = ?
      ORDER BY created_at DESC
      LIMIT 5
    `, [companyId]);

    res.json({
      success: true,
      data: {
        ...company,
        recent_tickets: recentTickets.rows,
        recent_invoices: recentInvoices.rows
      }
    });

  } catch (error) {
    console.error('Get company details error:', error);
    res.status(500).json({
      error: 'Failed to fetch company details',
      error_ar: 'فشل في جلب تفاصيل الشركة'
    });
  }
});

/**
 * Create new company (Super Admin only)
 * POST /api/v1/companies
 */
router.post('/', [
  requireRole('Super Admin'),
  body('name').notEmpty().isLength({ min: 2, max: 100 })
    .withMessage('Company name is required and must be 2-100 characters'),
  body('name_ar').optional().isLength({ min: 2, max: 100 })
    .withMessage('Arabic name must be 2-100 characters'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('phone').optional().isLength({ min: 8, max: 20 })
    .withMessage('Phone must be 8-20 characters'),
  body('address').optional().isLength({ max: 500 })
    .withMessage('Address must not exceed 500 characters'),
  body('address_ar').optional().isLength({ max: 500 })
    .withMessage('Arabic address must not exceed 500 characters'),
  body('primary_color').optional().matches(/^#[0-9A-F]{6}$/i)
    .withMessage('Primary color must be a valid hex color'),
  body('secondary_color').optional().matches(/^#[0-9A-F]{6}$/i)
    .withMessage('Secondary color must be a valid hex color'),
  body('admin_email').isEmail().withMessage('Admin email is required'),
  body('admin_first_name').notEmpty().isLength({ min: 2, max: 50 })
    .withMessage('Admin first name is required and must be 2-50 characters'),
  body('admin_last_name').notEmpty().isLength({ min: 2, max: 50 })
    .withMessage('Admin last name is required and must be 2-50 characters'),
  body('admin_first_name_ar').optional().isLength({ min: 2, max: 50 })
    .withMessage('Admin Arabic first name must be 2-50 characters'),
  body('admin_last_name_ar').optional().isLength({ min: 2, max: 50 })
    .withMessage('Admin Arabic last name must be 2-50 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من صحة البيانات',
        details: errors.array()
      });
    }

    const {
      name, name_ar, email, phone, address, address_ar,
      primary_color = '#2196F3', secondary_color = '#FFC107',
      admin_email, admin_first_name, admin_last_name,
      admin_first_name_ar, admin_last_name_ar
    } = req.body;

    // Check if company email already exists
    const existingCompany = await queryOne(`
      SELECT id FROM companies WHERE email = ?
    `, [email]);

    if (existingCompany) {
      return res.status(409).json({
        error: 'Company email already exists',
        error_ar: 'بريد الشركة الإلكتروني موجود بالفعل'
      });
    }

    // Check if admin email already exists
    const existingUser = await queryOne(`
      SELECT id FROM users WHERE email = ?
    `, [admin_email]);

    if (existingUser) {
      return res.status(409).json({
        error: 'Admin email already exists',
        error_ar: 'بريد المدير الإلكتروني موجود بالفعل'
      });
    }

    // Start transaction
    await dbQuery('START TRANSACTION');

    try {
      // Create company
      const companyResult = await dbQuery(`
        INSERT INTO companies (
          name, name_ar, email, phone, address, address_ar,
          primary_color, secondary_color, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW(), NOW())
      `, [name, name_ar, email, phone, address, address_ar, primary_color, secondary_color]);

      const companyId = companyResult.rows.insertId;

      // Get Company Admin role
      const adminRole = await queryOne(`
        SELECT id FROM roles WHERE name = 'Company Admin'
      `);

      if (!adminRole) {
        throw new Error('Company Admin role not found');
      }

      // Generate password for admin
      const adminPassword = generateSecurePassword();
      const hashedPassword = await bcrypt.hash(adminPassword, parseInt(process.env.BCRYPT_ROUNDS) || 12);

      // Create company admin user
      const adminResult = await dbQuery(`
        INSERT INTO users (
          company_id, role_id, email, password, first_name, last_name,
          first_name_ar, last_name_ar, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', NOW(), NOW())
      `, [
        companyId, adminRole.id, admin_email, hashedPassword,
        admin_first_name, admin_last_name, admin_first_name_ar, admin_last_name_ar
      ]);

      // Commit transaction
      await dbQuery('COMMIT');

      // Get created company
      const newCompany = await queryOne(`
        SELECT * FROM companies WHERE id = ?
      `, [companyId]);

      // Send welcome email to admin
      try {
        await sendWelcomeEmail({
          id: adminResult.rows.insertId,
          email: admin_email,
          first_name: admin_first_name,
          last_name: admin_last_name,
          first_name_ar: admin_first_name_ar,
          last_name_ar: admin_last_name_ar,
          language: 'en'
        }, adminPassword, newCompany);
      } catch (emailError) {
        console.error('Failed to send welcome email:', emailError);
        // Don't fail the request if email fails
      }

      res.status(201).json({
        success: true,
        message: 'Company created successfully',
        message_ar: 'تم إنشاء الشركة بنجاح',
        data: {
          company: newCompany,
          admin_credentials: {
            email: admin_email,
            password: adminPassword
          }
        }
      });

    } catch (error) {
      await dbQuery('ROLLBACK');
      throw error;
    }

  } catch (error) {
    console.error('Create company error:', error);
    res.status(500).json({
      error: 'Failed to create company',
      error_ar: 'فشل في إنشاء الشركة'
    });
  }
});

/**
 * Update company (Super Admin only)
 * PUT /api/v1/companies/:id
 */
router.put('/:id', [
  requireRole('Super Admin'),
  param('id').isInt().withMessage('Company ID must be an integer'),
  body('name').optional().isLength({ min: 2, max: 100 })
    .withMessage('Company name must be 2-100 characters'),
  body('name_ar').optional().isLength({ min: 2, max: 100 })
    .withMessage('Arabic name must be 2-100 characters'),
  body('email').optional().isEmail().withMessage('Valid email is required'),
  body('phone').optional().isLength({ min: 8, max: 20 })
    .withMessage('Phone must be 8-20 characters'),
  body('address').optional().isLength({ max: 500 })
    .withMessage('Address must not exceed 500 characters'),
  body('address_ar').optional().isLength({ max: 500 })
    .withMessage('Arabic address must not exceed 500 characters'),
  body('primary_color').optional().matches(/^#[0-9A-F]{6}$/i)
    .withMessage('Primary color must be a valid hex color'),
  body('secondary_color').optional().matches(/^#[0-9A-F]{6}$/i)
    .withMessage('Secondary color must be a valid hex color'),
  body('status').optional().isIn(['active', 'inactive'])
    .withMessage('Status must be active or inactive')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من صحة البيانات',
        details: errors.array()
      });
    }

    const companyId = parseInt(req.params.id);
    const updateData = req.body;

    // Check if company exists
    const existingCompany = await queryOne(`
      SELECT * FROM companies WHERE id = ?
    `, [companyId]);

    if (!existingCompany) {
      return res.status(404).json({
        error: 'Company not found',
        error_ar: 'الشركة غير موجودة'
      });
    }

    // Check if email is being changed and if it already exists
    if (updateData.email && updateData.email !== existingCompany.email) {
      const emailExists = await queryOne(`
        SELECT id FROM companies WHERE email = ? AND id != ?
      `, [updateData.email, companyId]);

      if (emailExists) {
        return res.status(409).json({
          error: 'Email already exists',
          error_ar: 'البريد الإلكتروني موجود بالفعل'
        });
      }
    }

    // Build update query
    const updateFields = [];
    const updateValues = [];

    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined) {
        updateFields.push(`${key} = ?`);
        updateValues.push(updateData[key]);
      }
    });

    if (updateFields.length === 0) {
      return res.status(400).json({
        error: 'No fields to update',
        error_ar: 'لا توجد حقول للتحديث'
      });
    }

    updateFields.push('updated_at = NOW()');
    updateValues.push(companyId);

    // Update company
    await dbQuery(`
      UPDATE companies 
      SET ${updateFields.join(', ')}
      WHERE id = ?
    `, updateValues);

    // Get updated company
    const updatedCompany = await queryOne(`
      SELECT * FROM companies WHERE id = ?
    `, [companyId]);

    res.json({
      success: true,
      message: 'Company updated successfully',
      message_ar: 'تم تحديث الشركة بنجاح',
      data: updatedCompany
    });

  } catch (error) {
    console.error('Update company error:', error);
    res.status(500).json({
      error: 'Failed to update company',
      error_ar: 'فشل في تحديث الشركة'
    });
  }
});

/**
 * Delete company (Super Admin only)
 * DELETE /api/v1/companies/:id
 */
router.delete('/:id', [
  requireRole('Super Admin'),
  param('id').isInt().withMessage('Company ID must be an integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من صحة البيانات',
        details: errors.array()
      });
    }

    const companyId = parseInt(req.params.id);

    // Check if company exists
    const existingCompany = await queryOne(`
      SELECT * FROM companies WHERE id = ?
    `, [companyId]);

    if (!existingCompany) {
      return res.status(404).json({
        error: 'Company not found',
        error_ar: 'الشركة غير موجودة'
      });
    }

    // Check if company has active users
    const activeUsers = await queryOne(`
      SELECT COUNT(*) as count FROM users 
      WHERE company_id = ? AND status = 'active'
    `, [companyId]);

    if (activeUsers.count > 0) {
      return res.status(400).json({
        error: 'Cannot delete company with active users',
        error_ar: 'لا يمكن حذف شركة لديها مستخدمين نشطين'
      });
    }

    // Soft delete company
    await dbQuery(`
      UPDATE companies 
      SET status = 'inactive', updated_at = NOW()
      WHERE id = ?
    `, [companyId]);

    res.json({
      success: true,
      message: 'Company deleted successfully',
      message_ar: 'تم حذف الشركة بنجاح'
    });

  } catch (error) {
    console.error('Delete company error:', error);
    res.status(500).json({
      error: 'Failed to delete company',
      error_ar: 'فشل في حذف الشركة'
    });
  }
});

/**
 * Get company statistics (Super Admin only)
 * GET /api/v1/companies/:id/statistics
 */
router.get('/:id/statistics', [
  requireRole('Super Admin'),
  param('id').isInt().withMessage('Company ID must be an integer')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من صحة البيانات',
        details: errors.array()
      });
    }

    const companyId = parseInt(req.params.id);

    // Check if company exists
    const company = await queryOne(`
      SELECT name FROM companies WHERE id = ?
    `, [companyId]);

    if (!company) {
      return res.status(404).json({
        error: 'Company not found',
        error_ar: 'الشركة غير موجودة'
      });
    }

    // Get comprehensive statistics
    const stats = await queryOne(`
      SELECT 
        (SELECT COUNT(*) FROM users WHERE company_id = ? AND status = 'active') as active_users,
        (SELECT COUNT(*) FROM users WHERE company_id = ? AND role_id = (SELECT id FROM roles WHERE name = 'Client')) as total_clients,
        (SELECT COUNT(*) FROM users WHERE company_id = ? AND role_id = (SELECT id FROM roles WHERE name = 'Technician')) as total_technicians,
        (SELECT COUNT(*) FROM tickets WHERE company_id = ?) as total_tickets,
        (SELECT COUNT(*) FROM tickets WHERE company_id = ? AND status = 'open') as open_tickets,
        (SELECT COUNT(*) FROM tickets WHERE company_id = ? AND status = 'closed') as closed_tickets,
        (SELECT COUNT(*) FROM invoices WHERE company_id = ?) as total_invoices,
        (SELECT COALESCE(SUM(total_amount), 0) FROM invoices WHERE company_id = ? AND status = 'paid') as total_revenue,
        (SELECT COALESCE(SUM(total_amount), 0) FROM invoices WHERE company_id = ? AND status IN ('pending', 'partially_paid')) as pending_revenue,
        (SELECT COUNT(*) FROM client_payments WHERE company_id = ?) as total_payments
    `, [companyId, companyId, companyId, companyId, companyId, companyId, companyId, companyId, companyId, companyId]);

    // Get monthly statistics for the last 12 months
    const monthlyStats = await dbQuery(`
      SELECT 
        DATE_FORMAT(created_at, '%Y-%m') as month,
        COUNT(*) as tickets_count,
        (SELECT COUNT(*) FROM invoices WHERE company_id = ? AND DATE_FORMAT(created_at, '%Y-%m') = month) as invoices_count,
        (SELECT COALESCE(SUM(total_amount), 0) FROM invoices WHERE company_id = ? AND DATE_FORMAT(created_at, '%Y-%m') = month AND status = 'paid') as revenue
      FROM tickets 
      WHERE company_id = ? AND created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
      GROUP BY month
      ORDER BY month DESC
    `, [companyId, companyId, companyId]);

    res.json({
      success: true,
      data: {
        company_name: company.name,
        overview: stats,
        monthly_trends: monthlyStats.rows
      }
    });

  } catch (error) {
    console.error('Get company statistics error:', error);
    res.status(500).json({
      error: 'Failed to fetch company statistics',
      error_ar: 'فشل في جلب إحصائيات الشركة'
    });
  }
});

module.exports = router;