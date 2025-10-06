const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const { query: dbQuery, queryOne } = require('../config/database');
const { requireRole, requirePermission, requireCompanyAccess } = require('../middleware/auth');
const bcrypt = require('bcryptjs');

const router = express.Router();

/**
 * Get user settings
 * GET /api/v1/settings
 */
router.get('/', async (req, res) => {
  try {
    const userId = req.user.id;

    const settings = await queryOne(`
      SELECT 
        language, theme, timezone, email_notifications, push_notifications,
        notification_types, date_format, time_format, currency_preference
      FROM settings 
      WHERE user_id = ?
    `, [userId]);

    // Return default settings if none exist
    const defaultSettings = {
      language: 'en',
      theme: 'light',
      timezone: 'UTC',
      email_notifications: true,
      push_notifications: true,
      notification_types: JSON.stringify([
        'ticket_created', 'ticket_updated', 'ticket_assigned',
        'invoice_created', 'payment_received'
      ]),
      date_format: 'YYYY-MM-DD',
      time_format: '24h',
      currency_preference: 'USD'
    };

    res.json({
      success: true,
      data: settings || defaultSettings
    });

  } catch (error) {
    console.error('Get user settings error:', error);
    res.status(500).json({
      error: 'Failed to fetch settings',
      error_ar: 'فشل في جلب الإعدادات'
    });
  }
});

/**
 * Update user settings
 * PUT /api/v1/settings
 */
router.put('/', [
  body('language').optional().isIn(['en', 'ar']).withMessage('Language must be en or ar'),
  body('theme').optional().isIn(['light', 'dark']).withMessage('Theme must be light or dark'),
  body('timezone').optional().isLength({ min: 1, max: 50 }).withMessage('Timezone is required'),
  body('email_notifications').optional().isBoolean().withMessage('Email notifications must be boolean'),
  body('push_notifications').optional().isBoolean().withMessage('Push notifications must be boolean'),
  body('notification_types').optional().isArray().withMessage('Notification types must be an array'),
  body('date_format').optional().isIn(['YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY']).withMessage('Invalid date format'),
  body('time_format').optional().isIn(['12h', '24h']).withMessage('Time format must be 12h or 24h'),
  body('currency_preference').optional().isLength({ min: 3, max: 3 }).withMessage('Currency must be 3 characters')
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

    const userId = req.user.id;
    const updateData = req.body;

    // Convert notification_types array to JSON string
    if (updateData.notification_types) {
      updateData.notification_types = JSON.stringify(updateData.notification_types);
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
    updateValues.push(userId);

    // Insert or update settings
    await dbQuery(`
      INSERT INTO settings (user_id, ${Object.keys(updateData).join(', ')}, created_at, updated_at)
      VALUES (?, ${Object.keys(updateData).map(() => '?').join(', ')}, NOW(), NOW())
      ON DUPLICATE KEY UPDATE
      ${updateFields.join(', ')}
    `, [userId, ...Object.values(updateData).map(val => 
      Array.isArray(val) ? JSON.stringify(val) : val
    ), ...updateValues]);

    // Get updated settings
    const updatedSettings = await queryOne(`
      SELECT 
        language, theme, timezone, email_notifications, push_notifications,
        notification_types, date_format, time_format, currency_preference
      FROM settings 
      WHERE user_id = ?
    `, [userId]);

    res.json({
      success: true,
      message: 'Settings updated successfully',
      message_ar: 'تم تحديث الإعدادات بنجاح',
      data: updatedSettings
    });

  } catch (error) {
    console.error('Update user settings error:', error);
    res.status(500).json({
      error: 'Failed to update settings',
      error_ar: 'فشل في تحديث الإعدادات'
    });
  }
});

/**
 * Change password
 * PUT /api/v1/settings/password
 */
router.put('/password', [
  body('current_password').notEmpty().withMessage('Current password is required'),
  body('new_password').isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('Password must contain uppercase, lowercase, and number'),
  body('confirm_password').custom((value, { req }) => {
    if (value !== req.body.new_password) {
      throw new Error('Password confirmation does not match');
    }
    return true;
  })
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

    const userId = req.user.id;
    const { current_password, new_password } = req.body;

    // Get current user password
    const user = await queryOne(`
      SELECT password FROM users WHERE id = ?
    `, [userId]);

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        error_ar: 'المستخدم غير موجود'
      });
    }

    // Verify current password
    const isCurrentPasswordValid = await bcrypt.compare(current_password, user.password);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        error: 'Current password is incorrect',
        error_ar: 'كلمة المرور الحالية غير صحيحة'
      });
    }

    // Hash new password
    const hashedNewPassword = await bcrypt.hash(new_password, parseInt(process.env.BCRYPT_ROUNDS) || 12);

    // Update password
    await dbQuery(`
      UPDATE users 
      SET password = ?, updated_at = NOW()
      WHERE id = ?
    `, [hashedNewPassword, userId]);

    res.json({
      success: true,
      message: 'Password changed successfully',
      message_ar: 'تم تغيير كلمة المرور بنجاح'
    });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      error: 'Failed to change password',
      error_ar: 'فشل في تغيير كلمة المرور'
    });
  }
});

/**
 * Get company settings (Company Admin only)
 * GET /api/v1/settings/company
 */
router.get('/company', [
  requirePermission('manage_company_settings'),
  requireCompanyAccess
], async (req, res) => {
  try {
    const companyId = req.user.company_id;

    const companySettings = await queryOne(`
      SELECT 
        name, name_ar, email, phone, address, address_ar,
        logo_url, primary_color, secondary_color, website,
        default_currency, default_timezone, business_hours,
        invoice_terms, invoice_footer, auto_assign_tickets,
        require_approval_for_payments, max_file_size_mb
      FROM companies 
      WHERE id = ?
    `, [companyId]);

    if (!companySettings) {
      return res.status(404).json({
        error: 'Company not found',
        error_ar: 'الشركة غير موجودة'
      });
    }

    res.json({
      success: true,
      data: companySettings
    });

  } catch (error) {
    console.error('Get company settings error:', error);
    res.status(500).json({
      error: 'Failed to fetch company settings',
      error_ar: 'فشل في جلب إعدادات الشركة'
    });
  }
});

/**
 * Update company settings (Company Admin only)
 * PUT /api/v1/settings/company
 */
router.put('/company', [
  requirePermission('manage_company_settings'),
  requireCompanyAccess,
  body('name').optional().isLength({ min: 2, max: 100 }).withMessage('Company name must be 2-100 characters'),
  body('name_ar').optional().isLength({ min: 2, max: 100 }).withMessage('Arabic name must be 2-100 characters'),
  body('email').optional().isEmail().withMessage('Valid email is required'),
  body('phone').optional().isLength({ min: 8, max: 20 }).withMessage('Phone must be 8-20 characters'),
  body('address').optional().isLength({ max: 500 }).withMessage('Address must not exceed 500 characters'),
  body('address_ar').optional().isLength({ max: 500 }).withMessage('Arabic address must not exceed 500 characters'),
  body('primary_color').optional().matches(/^#[0-9A-F]{6}$/i).withMessage('Primary color must be a valid hex color'),
  body('secondary_color').optional().matches(/^#[0-9A-F]{6}$/i).withMessage('Secondary color must be a valid hex color'),
  body('website').optional().isURL().withMessage('Website must be a valid URL'),
  body('default_currency').optional().isLength({ min: 3, max: 3 }).withMessage('Currency must be 3 characters'),
  body('default_timezone').optional().isLength({ min: 1, max: 50 }).withMessage('Timezone is required'),
  body('auto_assign_tickets').optional().isBoolean().withMessage('Auto assign tickets must be boolean'),
  body('require_approval_for_payments').optional().isBoolean().withMessage('Require approval must be boolean'),
  body('max_file_size_mb').optional().isInt({ min: 1, max: 100 }).withMessage('Max file size must be 1-100 MB')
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

    const companyId = req.user.company_id;
    const updateData = req.body;

    // Check if email is being changed and if it already exists
    if (updateData.email) {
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

    // Get updated company settings
    const updatedSettings = await queryOne(`
      SELECT 
        name, name_ar, email, phone, address, address_ar,
        logo_url, primary_color, secondary_color, website,
        default_currency, default_timezone, business_hours,
        invoice_terms, invoice_footer, auto_assign_tickets,
        require_approval_for_payments, max_file_size_mb
      FROM companies 
      WHERE id = ?
    `, [companyId]);

    res.json({
      success: true,
      message: 'Company settings updated successfully',
      message_ar: 'تم تحديث إعدادات الشركة بنجاح',
      data: updatedSettings
    });

  } catch (error) {
    console.error('Update company settings error:', error);
    res.status(500).json({
      error: 'Failed to update company settings',
      error_ar: 'فشل في تحديث إعدادات الشركة'
    });
  }
});

/**
 * Get system settings (Super Admin only)
 * GET /api/v1/settings/system
 */
router.get('/system', [
  requireRole('Super Admin')
], async (req, res) => {
  try {
    const systemSettings = await dbQuery(`
      SELECT setting_key, setting_value, description
      FROM settings
      WHERE user_id IS NULL
      ORDER BY setting_key
    `);

    const settingsObject = {};
    systemSettings.rows.forEach(setting => {
      settingsObject[setting.setting_key] = {
        value: setting.setting_value,
        description: setting.description
      };
    });

    res.json({
      success: true,
      data: settingsObject
    });

  } catch (error) {
    console.error('Get system settings error:', error);
    res.status(500).json({
      error: 'Failed to fetch system settings',
      error_ar: 'فشل في جلب إعدادات النظام'
    });
  }
});

/**
 * Update system settings (Super Admin only)
 * PUT /api/v1/settings/system
 */
router.put('/system', [
  requireRole('Super Admin'),
  body('settings').isObject().withMessage('Settings must be an object')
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

    const { settings } = req.body;

    // Update each setting
    for (const [key, value] of Object.entries(settings)) {
      await dbQuery(`
        INSERT INTO settings (setting_key, setting_value, updated_at)
        VALUES (?, ?, NOW())
        ON DUPLICATE KEY UPDATE
        setting_value = VALUES(setting_value),
        updated_at = NOW()
      `, [key, value]);
    }

    res.json({
      success: true,
      message: 'System settings updated successfully',
      message_ar: 'تم تحديث إعدادات النظام بنجاح'
    });

  } catch (error) {
    console.error('Update system settings error:', error);
    res.status(500).json({
      error: 'Failed to update system settings',
      error_ar: 'فشل في تحديث إعدادات النظام'
    });
  }
});

/**
 * Get available timezones
 * GET /api/v1/settings/timezones
 */
router.get('/timezones', (req, res) => {
  const timezones = [
    { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
    { value: 'America/New_York', label: 'Eastern Time (US & Canada)' },
    { value: 'America/Chicago', label: 'Central Time (US & Canada)' },
    { value: 'America/Denver', label: 'Mountain Time (US & Canada)' },
    { value: 'America/Los_Angeles', label: 'Pacific Time (US & Canada)' },
    { value: 'Europe/London', label: 'London' },
    { value: 'Europe/Paris', label: 'Paris' },
    { value: 'Europe/Berlin', label: 'Berlin' },
    { value: 'Europe/Rome', label: 'Rome' },
    { value: 'Europe/Madrid', label: 'Madrid' },
    { value: 'Asia/Dubai', label: 'Dubai' },
    { value: 'Asia/Riyadh', label: 'Riyadh' },
    { value: 'Asia/Kuwait', label: 'Kuwait' },
    { value: 'Asia/Qatar', label: 'Qatar' },
    { value: 'Asia/Bahrain', label: 'Bahrain' },
    { value: 'Asia/Tokyo', label: 'Tokyo' },
    { value: 'Asia/Shanghai', label: 'Shanghai' },
    { value: 'Asia/Kolkata', label: 'Mumbai, Kolkata' },
    { value: 'Australia/Sydney', label: 'Sydney' },
    { value: 'Australia/Melbourne', label: 'Melbourne' }
  ];

  res.json({
    success: true,
    data: timezones
  });
});

/**
 * Get available currencies
 * GET /api/v1/settings/currencies
 */
router.get('/currencies', (req, res) => {
  const currencies = [
    { code: 'USD', name: 'US Dollar', symbol: '$' },
    { code: 'EUR', name: 'Euro', symbol: '€' },
    { code: 'GBP', name: 'British Pound', symbol: '£' },
    { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ' },
    { code: 'SAR', name: 'Saudi Riyal', symbol: 'ر.س' },
    { code: 'KWD', name: 'Kuwaiti Dinar', symbol: 'د.ك' },
    { code: 'QAR', name: 'Qatari Riyal', symbol: 'ر.ق' },
    { code: 'BHD', name: 'Bahraini Dinar', symbol: 'د.ب' },
    { code: 'OMR', name: 'Omani Rial', symbol: 'ر.ع' },
    { code: 'JOD', name: 'Jordanian Dinar', symbol: 'د.أ' },
    { code: 'EGP', name: 'Egyptian Pound', symbol: 'ج.م' },
    { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
    { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' },
    { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
    { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
    { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' }
  ];

  res.json({
    success: true,
    data: currencies
  });
});

module.exports = router;