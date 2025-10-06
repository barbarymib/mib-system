const express = require('express');
const { body, query: queryValidator, param, validationResult } = require('express-validator');
const { query, queryOne, transaction } = require('../config/database');
const { authenticateToken, requirePermission, requireCompanyAccess } = require('../middleware/auth');
const { formatCurrency } = require('../utils/helpers');
const { sendNotification } = require('../utils/notifications');
const { sendEmail } = require('../utils/email');

const router = express.Router();

/**
 * @route GET /api/v1/payments/client
 * @desc Get client payments with filtering and pagination
 * @access Private
 */
router.get('/client', [
  queryValidator('page').optional().isInt({ min: 1 }),
  queryValidator('limit').optional().isInt({ min: 1, max: 100 }),
  queryValidator('client_id').optional().isInt(),
  queryValidator('invoice_id').optional().isInt(),
  queryValidator('payment_method').optional().isIn(['cash', 'bank_transfer', 'credit_card', 'check', 'other']),
  queryValidator('date_from').optional().isISO8601(),
  queryValidator('date_to').optional().isISO8601(),
  queryValidator('search').optional().isLength({ min: 1 }),
  queryValidator('company_id').optional().isInt()
], requireCompanyAccess, async (req, res) => {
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
      client_id,
      invoice_id,
      payment_method,
      date_from,
      date_to,
      search,
      company_id
    } = req.query;

    const offset = (page - 1) * limit;
    let whereConditions = [];
    let queryParams = [];

    // Company filter
    if (req.user.roleName === 'Super Admin' && company_id) {
      whereConditions.push('p.company_id = ?');
      queryParams.push(company_id);
    } else if (req.user.companyId) {
      whereConditions.push('p.company_id = ?');
      queryParams.push(req.user.companyId);
    }

    // Role-based filtering
    if (req.user.roleName === 'Client') {
      whereConditions.push('p.client_id = ?');
      queryParams.push(req.user.id);
    }

    // Additional filters
    if (client_id && req.user.roleName !== 'Client') {
      whereConditions.push('p.client_id = ?');
      queryParams.push(client_id);
    }

    if (invoice_id) {
      whereConditions.push('p.invoice_id = ?');
      queryParams.push(invoice_id);
    }

    if (payment_method) {
      whereConditions.push('p.payment_method = ?');
      queryParams.push(payment_method);
    }

    if (date_from) {
      whereConditions.push('p.payment_date >= ?');
      queryParams.push(date_from);
    }

    if (date_to) {
      whereConditions.push('p.payment_date <= ?');
      queryParams.push(date_to);
    }

    if (search) {
      whereConditions.push('(p.reference_number LIKE ? OR p.notes LIKE ? OR i.invoice_number LIKE ?)');
      const searchTerm = `%${search}%`;
      queryParams.push(searchTerm, searchTerm, searchTerm);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM client_payments p
      LEFT JOIN invoices i ON p.invoice_id = i.id
      ${whereClause}
    `;
    const countResult = await queryOne(countQuery, queryParams);
    const total = countResult.total;

    // Get payments with pagination
    const paymentsQuery = `
      SELECT 
        p.id,
        p.company_id,
        p.client_id,
        p.invoice_id,
        p.amount,
        p.payment_method,
        p.reference_number,
        p.payment_date,
        p.notes,
        p.recorded_by,
        p.created_at,
        p.updated_at,
        CONCAT(c.first_name, ' ', c.last_name) as client_name,
        CONCAT(c.first_name_ar, ' ', c.last_name_ar) as client_name_ar,
        c.email as client_email,
        c.phone as client_phone,
        i.invoice_number,
        i.total_amount as invoice_total,
        i.paid_amount as invoice_paid,
        CONCAT(rb.first_name, ' ', rb.last_name) as recorded_by_name
      FROM client_payments p
      LEFT JOIN users c ON p.client_id = c.id
      LEFT JOIN invoices i ON p.invoice_id = i.id
      LEFT JOIN users rb ON p.recorded_by = rb.id
      ${whereClause}
      ORDER BY p.payment_date DESC, p.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const payments = await query(paymentsQuery, [...queryParams, parseInt(limit), offset]);

    // Calculate pagination info
    const totalPages = Math.ceil(total / limit);
    const hasNext = page < totalPages;
    const hasPrev = page > 1;

    res.json({
      payments: payments.rows,
      pagination: {
        current_page: parseInt(page),
        total_pages: totalPages,
        total_items: total,
        items_per_page: parseInt(limit),
        has_next: hasNext,
        has_previous: hasPrev
      }
    });

  } catch (error) {
    console.error('Get client payments error:', error);
    res.status(500).json({
      error: 'Failed to retrieve client payments',
      error_ar: 'فشل في استرجاع مدفوعات العملاء'
    });
  }
});

/**
 * @route GET /api/v1/payments/technician
 * @desc Get technician payments with filtering and pagination
 * @access Private
 */
router.get('/technician', [
  queryValidator('page').optional().isInt({ min: 1 }),
  queryValidator('limit').optional().isInt({ min: 1, max: 100 }),
  queryValidator('technician_id').optional().isInt(),
  queryValidator('ticket_id').optional().isInt(),
  queryValidator('payment_method').optional().isIn(['cash', 'bank_transfer', 'check', 'other']),
  queryValidator('date_from').optional().isISO8601(),
  queryValidator('date_to').optional().isISO8601(),
  queryValidator('search').optional().isLength({ min: 1 }),
  queryValidator('company_id').optional().isInt()
], requirePermission('payments.view'), requireCompanyAccess, async (req, res) => {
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
      technician_id,
      ticket_id,
      payment_method,
      date_from,
      date_to,
      search,
      company_id
    } = req.query;

    const offset = (page - 1) * limit;
    let whereConditions = [];
    let queryParams = [];

    // Company filter
    if (req.user.roleName === 'Super Admin' && company_id) {
      whereConditions.push('p.company_id = ?');
      queryParams.push(company_id);
    } else if (req.user.companyId) {
      whereConditions.push('p.company_id = ?');
      queryParams.push(req.user.companyId);
    }

    // Role-based filtering
    if (req.user.roleName === 'Technician') {
      whereConditions.push('p.technician_id = ?');
      queryParams.push(req.user.id);
    }

    // Additional filters
    if (technician_id && req.user.roleName !== 'Technician') {
      whereConditions.push('p.technician_id = ?');
      queryParams.push(technician_id);
    }

    if (ticket_id) {
      whereConditions.push('p.ticket_id = ?');
      queryParams.push(ticket_id);
    }

    if (payment_method) {
      whereConditions.push('p.payment_method = ?');
      queryParams.push(payment_method);
    }

    if (date_from) {
      whereConditions.push('p.payment_date >= ?');
      queryParams.push(date_from);
    }

    if (date_to) {
      whereConditions.push('p.payment_date <= ?');
      queryParams.push(date_to);
    }

    if (search) {
      whereConditions.push('(p.reference_number LIKE ? OR p.description LIKE ? OR t.ticket_number LIKE ?)');
      const searchTerm = `%${search}%`;
      queryParams.push(searchTerm, searchTerm, searchTerm);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM technician_payments p
      LEFT JOIN tickets t ON p.ticket_id = t.id
      ${whereClause}
    `;
    const countResult = await queryOne(countQuery, queryParams);
    const total = countResult.total;

    // Get payments with pagination
    const paymentsQuery = `
      SELECT 
        p.id,
        p.company_id,
        p.technician_id,
        p.ticket_id,
        p.amount,
        p.payment_method,
        p.reference_number,
        p.description,
        p.payment_date,
        p.recorded_by,
        p.created_at,
        p.updated_at,
        CONCAT(tech.first_name, ' ', tech.last_name) as technician_name,
        CONCAT(tech.first_name_ar, ' ', tech.last_name_ar) as technician_name_ar,
        tech.email as technician_email,
        tech.phone as technician_phone,
        t.ticket_number,
        t.title as ticket_title,
        CONCAT(rb.first_name, ' ', rb.last_name) as recorded_by_name
      FROM technician_payments p
      LEFT JOIN users tech ON p.technician_id = tech.id
      LEFT JOIN tickets t ON p.ticket_id = t.id
      LEFT JOIN users rb ON p.recorded_by = rb.id
      ${whereClause}
      ORDER BY p.payment_date DESC, p.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const payments = await query(paymentsQuery, [...queryParams, parseInt(limit), offset]);

    // Calculate pagination info
    const totalPages = Math.ceil(total / limit);
    const hasNext = page < totalPages;
    const hasPrev = page > 1;

    res.json({
      payments: payments.rows,
      pagination: {
        current_page: parseInt(page),
        total_pages: totalPages,
        total_items: total,
        items_per_page: parseInt(limit),
        has_next: hasNext,
        has_previous: hasPrev
      }
    });

  } catch (error) {
    console.error('Get technician payments error:', error);
    res.status(500).json({
      error: 'Failed to retrieve technician payments',
      error_ar: 'فشل في استرجاع مدفوعات الفنيين'
    });
  }
});

/**
 * @route POST /api/v1/payments/client
 * @desc Record new client payment
 * @access Private (Company Admin, Technician with permission)
 */
router.post('/client', [
  body('client_id').isInt(),
  body('invoice_id').optional().isInt(),
  body('amount').isFloat({ min: 0.01 }),
  body('payment_method').isIn(['cash', 'bank_transfer', 'credit_card', 'check', 'other']),
  body('reference_number').optional().isLength({ min: 1, max: 100 }),
  body('payment_date').isISO8601(),
  body('notes').optional().isLength({ max: 500 }),
  body('send_notification').optional().isBoolean()
], requirePermission('payments.create'), requireCompanyAccess, async (req, res) => {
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
      client_id,
      invoice_id,
      amount,
      payment_method,
      reference_number,
      payment_date,
      notes,
      send_notification = true
    } = req.body;

    // Verify client exists and belongs to company
    const client = await queryOne(
      'SELECT id, first_name, last_name, email FROM users WHERE id = ? AND company_id = ? AND role_id IN (SELECT id FROM roles WHERE name = "Client")',
      [client_id, req.user.companyId]
    );

    if (!client) {
      return res.status(400).json({
        error: 'Invalid client',
        error_ar: 'عميل غير صالح'
      });
    }

    let invoice = null;
    if (invoice_id) {
      // Verify invoice exists and belongs to client
      invoice = await queryOne(
        'SELECT id, invoice_number, total_amount, paid_amount, status FROM invoices WHERE id = ? AND company_id = ? AND client_id = ?',
        [invoice_id, req.user.companyId, client_id]
      );

      if (!invoice) {
        return res.status(400).json({
          error: 'Invalid invoice',
          error_ar: 'فاتورة غير صالحة'
        });
      }

      // Check if payment amount doesn't exceed remaining balance
      const remainingBalance = invoice.total_amount - invoice.paid_amount;
      if (parseFloat(amount) > remainingBalance) {
        return res.status(400).json({
          error: 'Payment amount exceeds remaining balance',
          error_ar: 'مبلغ الدفع يتجاوز الرصيد المتبقي'
        });
      }
    }

    await transaction(async (connection) => {
      // Record payment
      const paymentResult = await connection.query(`
        INSERT INTO client_payments (
          company_id, client_id, invoice_id, amount, payment_method,
          reference_number, payment_date, notes, recorded_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        req.user.companyId,
        client_id,
        invoice_id || null,
        amount,
        payment_method,
        reference_number || null,
        payment_date,
        notes || null,
        req.user.id
      ]);

      const paymentId = paymentResult.insertId;

      // Update invoice if applicable
      if (invoice) {
        const newPaidAmount = parseFloat(invoice.paid_amount) + parseFloat(amount);
        let newStatus = invoice.status;

        if (newPaidAmount >= invoice.total_amount) {
          newStatus = 'paid';
        } else if (newPaidAmount > 0) {
          newStatus = 'partially_paid';
        }

        await connection.query(
          'UPDATE invoices SET paid_amount = ?, status = ?, paid_at = ? WHERE id = ?',
          [newPaidAmount, newStatus, newStatus === 'paid' ? new Date() : null, invoice_id]
        );

        // Update client balance
        await connection.query(`
          INSERT INTO client_balances (company_id, client_id, amount, type, description, reference_id, reference_type)
          VALUES (?, ?, ?, 'payment', ?, ?, 'payment')
          ON DUPLICATE KEY UPDATE
          balance = balance + VALUES(amount),
          updated_at = CURRENT_TIMESTAMP
        `, [
          req.user.companyId,
          client_id,
          amount,
          `Payment for invoice ${invoice.invoice_number}`,
          paymentId
        ]);
      } else {
        // Update client balance for general payment
        await connection.query(`
          INSERT INTO client_balances (company_id, client_id, amount, type, description, reference_id, reference_type)
          VALUES (?, ?, ?, 'payment', 'General payment', ?, 'payment')
          ON DUPLICATE KEY UPDATE
          balance = balance + VALUES(amount),
          updated_at = CURRENT_TIMESTAMP
        `, [req.user.companyId, client_id, amount, paymentId]);
      }

      // Send notification
      if (send_notification) {
        const notificationMessage = invoice 
          ? `Payment of ${formatCurrency(amount)} received for invoice ${invoice.invoice_number}`
          : `Payment of ${formatCurrency(amount)} received`;

        const notificationMessageAr = invoice
          ? `تم استلام دفعة بقيمة ${formatCurrency(amount)} للفاتورة ${invoice.invoice_number}`
          : `تم استلام دفعة بقيمة ${formatCurrency(amount)}`;

        await sendNotification({
          companyId: req.user.companyId,
          type: 'payment_received',
          title: 'Payment Received',
          title_ar: 'تم استلام الدفعة',
          message: notificationMessage,
          message_ar: notificationMessageAr,
          data: { 
            payment_id: paymentId, 
            amount: amount,
            invoice_id: invoice_id || null,
            invoice_number: invoice?.invoice_number || null
          },
          userIds: [client_id]
        });

        // Send email notification
        if (client.email) {
          try {
            await sendEmail({
              to: client.email,
              subject: 'Payment Confirmation',
              template: 'payment_received',
              data: {
                client_name: `${client.first_name} ${client.last_name}`,
                amount: formatCurrency(amount),
                payment_method: payment_method,
                payment_date: payment_date,
                invoice_number: invoice?.invoice_number || null,
                reference_number: reference_number || null
              }
            });
          } catch (emailError) {
            console.error('Payment email error:', emailError);
          }
        }
      }

      res.status(201).json({
        message: 'Payment recorded successfully',
        message_ar: 'تم تسجيل الدفعة بنجاح',
        payment_id: paymentId
      });
    });

  } catch (error) {
    console.error('Record client payment error:', error);
    res.status(500).json({
      error: 'Failed to record payment',
      error_ar: 'فشل في تسجيل الدفعة'
    });
  }
});

/**
 * @route POST /api/v1/payments/technician
 * @desc Record new technician payment
 * @access Private (Company Admin only)
 */
router.post('/technician', [
  body('technician_id').isInt(),
  body('ticket_id').optional().isInt(),
  body('amount').isFloat({ min: 0.01 }),
  body('payment_method').isIn(['cash', 'bank_transfer', 'check', 'other']),
  body('reference_number').optional().isLength({ min: 1, max: 100 }),
  body('description').isLength({ min: 5, max: 255 }),
  body('payment_date').isISO8601(),
  body('send_notification').optional().isBoolean()
], requirePermission('payments.create'), requireCompanyAccess, async (req, res) => {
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
      technician_id,
      ticket_id,
      amount,
      payment_method,
      reference_number,
      description,
      payment_date,
      send_notification = true
    } = req.body;

    // Verify technician exists and belongs to company
    const technician = await queryOne(
      'SELECT id, first_name, last_name, email FROM users WHERE id = ? AND company_id = ? AND role_id IN (SELECT id FROM roles WHERE name = "Technician")',
      [technician_id, req.user.companyId]
    );

    if (!technician) {
      return res.status(400).json({
        error: 'Invalid technician',
        error_ar: 'فني غير صالح'
      });
    }

    let ticket = null;
    if (ticket_id) {
      // Verify ticket exists and belongs to company
      ticket = await queryOne(
        'SELECT id, ticket_number, title FROM tickets WHERE id = ? AND company_id = ?',
        [ticket_id, req.user.companyId]
      );

      if (!ticket) {
        return res.status(400).json({
          error: 'Invalid ticket',
          error_ar: 'تذكرة غير صالحة'
        });
      }
    }

    await transaction(async (connection) => {
      // Record payment
      const paymentResult = await connection.query(`
        INSERT INTO technician_payments (
          company_id, technician_id, ticket_id, amount, payment_method,
          reference_number, description, payment_date, recorded_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        req.user.companyId,
        technician_id,
        ticket_id || null,
        amount,
        payment_method,
        reference_number || null,
        description,
        payment_date,
        req.user.id
      ]);

      const paymentId = paymentResult.insertId;

      // Send notification
      if (send_notification) {
        const notificationMessage = ticket 
          ? `Payment of ${formatCurrency(amount)} for ticket ${ticket.ticket_number}`
          : `Payment of ${formatCurrency(amount)} - ${description}`;

        const notificationMessageAr = ticket
          ? `دفعة بقيمة ${formatCurrency(amount)} للتذكرة ${ticket.ticket_number}`
          : `دفعة بقيمة ${formatCurrency(amount)} - ${description}`;

        await sendNotification({
          companyId: req.user.companyId,
          type: 'technician_payment',
          title: 'Payment Made',
          title_ar: 'تم الدفع',
          message: notificationMessage,
          message_ar: notificationMessageAr,
          data: { 
            payment_id: paymentId, 
            amount: amount,
            ticket_id: ticket_id || null,
            ticket_number: ticket?.ticket_number || null
          },
          userIds: [technician_id]
        });

        // Send email notification
        if (technician.email) {
          try {
            await sendEmail({
              to: technician.email,
              subject: 'Payment Notification',
              template: 'technician_payment',
              data: {
                technician_name: `${technician.first_name} ${technician.last_name}`,
                amount: formatCurrency(amount),
                payment_method: payment_method,
                payment_date: payment_date,
                description: description,
                ticket_number: ticket?.ticket_number || null,
                reference_number: reference_number || null
              }
            });
          } catch (emailError) {
            console.error('Technician payment email error:', emailError);
          }
        }
      }

      res.status(201).json({
        message: 'Payment recorded successfully',
        message_ar: 'تم تسجيل الدفعة بنجاح',
        payment_id: paymentId
      });
    });

  } catch (error) {
    console.error('Record technician payment error:', error);
    res.status(500).json({
      error: 'Failed to record payment',
      error_ar: 'فشل في تسجيل الدفعة'
    });
  }
});

/**
 * @route GET /api/v1/payments/client/:id
 * @desc Get single client payment by ID
 * @access Private
 */
router.get('/client/:id', [
  param('id').isInt()
], requireCompanyAccess, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من البيانات',
        details: errors.array()
      });
    }

    const paymentId = req.params.id;

    // Build query based on user role
    let whereClause = 'WHERE p.id = ? AND p.company_id = ?';
    let queryParams = [paymentId, req.user.companyId];

    if (req.user.roleName === 'Client') {
      whereClause += ' AND p.client_id = ?';
      queryParams.push(req.user.id);
    }

    const paymentQuery = `
      SELECT 
        p.*,
        CONCAT(c.first_name, ' ', c.last_name) as client_name,
        c.email as client_email,
        c.phone as client_phone,
        i.invoice_number,
        i.total_amount as invoice_total,
        i.paid_amount as invoice_paid,
        CONCAT(rb.first_name, ' ', rb.last_name) as recorded_by_name
      FROM client_payments p
      LEFT JOIN users c ON p.client_id = c.id
      LEFT JOIN invoices i ON p.invoice_id = i.id
      LEFT JOIN users rb ON p.recorded_by = rb.id
      ${whereClause}
    `;

    const payment = await queryOne(paymentQuery, queryParams);

    if (!payment) {
      return res.status(404).json({
        error: 'Payment not found',
        error_ar: 'الدفعة غير موجودة'
      });
    }

    res.json({ payment });

  } catch (error) {
    console.error('Get client payment error:', error);
    res.status(500).json({
      error: 'Failed to retrieve payment',
      error_ar: 'فشل في استرجاع الدفعة'
    });
  }
});

/**
 * @route GET /api/v1/payments/technician/:id
 * @desc Get single technician payment by ID
 * @access Private
 */
router.get('/technician/:id', [
  param('id').isInt()
], requireCompanyAccess, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من البيانات',
        details: errors.array()
      });
    }

    const paymentId = req.params.id;

    // Build query based on user role
    let whereClause = 'WHERE p.id = ? AND p.company_id = ?';
    let queryParams = [paymentId, req.user.companyId];

    if (req.user.roleName === 'Technician') {
      whereClause += ' AND p.technician_id = ?';
      queryParams.push(req.user.id);
    }

    const paymentQuery = `
      SELECT 
        p.*,
        CONCAT(tech.first_name, ' ', tech.last_name) as technician_name,
        tech.email as technician_email,
        tech.phone as technician_phone,
        t.ticket_number,
        t.title as ticket_title,
        CONCAT(rb.first_name, ' ', rb.last_name) as recorded_by_name
      FROM technician_payments p
      LEFT JOIN users tech ON p.technician_id = tech.id
      LEFT JOIN tickets t ON p.ticket_id = t.id
      LEFT JOIN users rb ON p.recorded_by = rb.id
      ${whereClause}
    `;

    const payment = await queryOne(paymentQuery, queryParams);

    if (!payment) {
      return res.status(404).json({
        error: 'Payment not found',
        error_ar: 'الدفعة غير موجودة'
      });
    }

    res.json({ payment });

  } catch (error) {
    console.error('Get technician payment error:', error);
    res.status(500).json({
      error: 'Failed to retrieve payment',
      error_ar: 'فشل في استرجاع الدفعة'
    });
  }
});

/**
 * @route DELETE /api/v1/payments/client/:id
 * @desc Delete client payment (Company Admin only)
 * @access Private
 */
router.delete('/client/:id', [
  param('id').isInt()
], requirePermission('payments.delete'), requireCompanyAccess, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من البيانات',
        details: errors.array()
      });
    }

    const paymentId = req.params.id;

    // Get payment details
    const payment = await queryOne(`
      SELECT p.*, i.invoice_number, i.total_amount, i.paid_amount
      FROM client_payments p
      LEFT JOIN invoices i ON p.invoice_id = i.id
      WHERE p.id = ? AND p.company_id = ?
    `, [paymentId, req.user.companyId]);

    if (!payment) {
      return res.status(404).json({
        error: 'Payment not found',
        error_ar: 'الدفعة غير موجودة'
      });
    }

    await transaction(async (connection) => {
      // Update invoice if applicable
      if (payment.invoice_id) {
        const newPaidAmount = parseFloat(payment.paid_amount) - parseFloat(payment.amount);
        let newStatus = 'sent';

        if (newPaidAmount >= payment.total_amount) {
          newStatus = 'paid';
        } else if (newPaidAmount > 0) {
          newStatus = 'partially_paid';
        }

        await connection.query(
          'UPDATE invoices SET paid_amount = ?, status = ?, paid_at = ? WHERE id = ?',
          [newPaidAmount, newStatus, newStatus === 'paid' ? new Date() : null, payment.invoice_id]
        );
      }

      // Update client balance
      await connection.query(`
        UPDATE client_balances 
        SET balance = balance - ?, updated_at = CURRENT_TIMESTAMP
        WHERE company_id = ? AND client_id = ?
      `, [payment.amount, req.user.companyId, payment.client_id]);

      // Delete payment
      await connection.query('DELETE FROM client_payments WHERE id = ?', [paymentId]);

      res.json({
        message: 'Payment deleted successfully',
        message_ar: 'تم حذف الدفعة بنجاح'
      });
    });

  } catch (error) {
    console.error('Delete client payment error:', error);
    res.status(500).json({
      error: 'Failed to delete payment',
      error_ar: 'فشل في حذف الدفعة'
    });
  }
});

/**
 * @route DELETE /api/v1/payments/technician/:id
 * @desc Delete technician payment (Company Admin only)
 * @access Private
 */
router.delete('/technician/:id', [
  param('id').isInt()
], requirePermission('payments.delete'), requireCompanyAccess, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من البيانات',
        details: errors.array()
      });
    }

    const paymentId = req.params.id;

    // Check if payment exists
    const payment = await queryOne(
      'SELECT id FROM technician_payments WHERE id = ? AND company_id = ?',
      [paymentId, req.user.companyId]
    );

    if (!payment) {
      return res.status(404).json({
        error: 'Payment not found',
        error_ar: 'الدفعة غير موجودة'
      });
    }

    // Delete payment
    await query('DELETE FROM technician_payments WHERE id = ?', [paymentId]);

    res.json({
      message: 'Payment deleted successfully',
      message_ar: 'تم حذف الدفعة بنجاح'
    });

  } catch (error) {
    console.error('Delete technician payment error:', error);
    res.status(500).json({
      error: 'Failed to delete payment',
      error_ar: 'فشل في حذف الدفعة'
    });
  }
});

/**
 * @route GET /api/v1/payments/stats
 * @desc Get payment statistics
 * @access Private
 */
router.get('/stats', [
  queryValidator('period').optional().isIn(['today', 'week', 'month', 'year']),
  queryValidator('company_id').optional().isInt()
], requireCompanyAccess, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من البيانات',
        details: errors.array()
      });
    }

    const { period = 'month', company_id } = req.query;

    // Determine date range
    let dateCondition = '';
    const now = new Date();
    let startDate;

    switch (period) {
      case 'today':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
      default:
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    dateCondition = 'AND payment_date >= ?';

    // Company filter
    let companyCondition = '';
    let queryParams = [startDate.toISOString().split('T')[0]];

    if (req.user.roleName === 'Super Admin' && company_id) {
      companyCondition = 'AND company_id = ?';
      queryParams.push(company_id);
    } else if (req.user.companyId) {
      companyCondition = 'AND company_id = ?';
      queryParams.push(req.user.companyId);
    }

    // Get client payment stats
    const clientStatsQuery = `
      SELECT 
        COUNT(*) as total_payments,
        COALESCE(SUM(amount), 0) as total_amount,
        payment_method,
        COUNT(*) as method_count
      FROM client_payments 
      WHERE 1=1 ${dateCondition} ${companyCondition}
      GROUP BY payment_method
    `;

    const clientStats = await query(clientStatsQuery, queryParams);

    // Get technician payment stats
    const techStatsQuery = `
      SELECT 
        COUNT(*) as total_payments,
        COALESCE(SUM(amount), 0) as total_amount,
        payment_method,
        COUNT(*) as method_count
      FROM technician_payments 
      WHERE 1=1 ${dateCondition} ${companyCondition}
      GROUP BY payment_method
    `;

    const techStats = await query(techStatsQuery, queryParams);

    // Get overall totals
    const clientTotalQuery = `
      SELECT 
        COUNT(*) as total_count,
        COALESCE(SUM(amount), 0) as total_amount
      FROM client_payments 
      WHERE 1=1 ${dateCondition} ${companyCondition}
    `;

    const techTotalQuery = `
      SELECT 
        COUNT(*) as total_count,
        COALESCE(SUM(amount), 0) as total_amount
      FROM technician_payments 
      WHERE 1=1 ${dateCondition} ${companyCondition}
    `;

    const clientTotal = await queryOne(clientTotalQuery, queryParams);
    const techTotal = await queryOne(techTotalQuery, queryParams);

    res.json({
      period,
      client_payments: {
        total_count: clientTotal.total_count,
        total_amount: clientTotal.total_amount,
        by_method: clientStats.rows
      },
      technician_payments: {
        total_count: techTotal.total_count,
        total_amount: techTotal.total_amount,
        by_method: techStats.rows
      },
      summary: {
        total_received: clientTotal.total_amount,
        total_paid: techTotal.total_amount,
        net_amount: clientTotal.total_amount - techTotal.total_amount
      }
    });

  } catch (error) {
    console.error('Get payment stats error:', error);
    res.status(500).json({
      error: 'Failed to retrieve payment statistics',
      error_ar: 'فشل في استرجاع إحصائيات المدفوعات'
    });
  }
});

module.exports = router;