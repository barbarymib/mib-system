const express = require('express');
const { body, query: queryValidator, param, validationResult } = require('express-validator');
const { query, queryOne, transaction } = require('../config/database');
const { requirePermission, requireCompanyAccess } = require('../middleware/auth');
const { generateInvoiceNumber, generateInvoicePDF } = require('../utils/helpers');
const { sendNotification } = require('../utils/notifications');

const router = express.Router();

/**
 * @route GET /api/v1/billing/invoices
 * @desc Get invoices with filtering and pagination
 * @access Private
 */
router.get('/invoices', [
  queryValidator('page').optional().isInt({ min: 1 }),
  queryValidator('limit').optional().isInt({ min: 1, max: 100 }),
  queryValidator('status').optional().isIn(['paid', 'partially_paid', 'unpaid', 'overdue']),
  queryValidator('client_id').optional().isInt(),
  queryValidator('date_from').optional().isISO8601(),
  queryValidator('date_to').optional().isISO8601(),
  queryValidator('search').optional().isLength({ min: 1 })
], requirePermission('billing.read'), requireCompanyAccess, async (req, res) => {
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
      status,
      client_id,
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
      whereConditions.push('i.company_id = ?');
      queryParams.push(company_id);
    } else if (req.user.companyId) {
      whereConditions.push('i.company_id = ?');
      queryParams.push(req.user.companyId);
    }

    // Role-based filtering
    if (req.user.roleName === 'Client') {
      whereConditions.push('i.client_id = ?');
      queryParams.push(req.user.id);
    }

    // Additional filters
    if (status) {
      whereConditions.push('i.status = ?');
      queryParams.push(status);
    }

    if (client_id) {
      whereConditions.push('i.client_id = ?');
      queryParams.push(client_id);
    }

    if (date_from) {
      whereConditions.push('i.invoice_date >= ?');
      queryParams.push(date_from);
    }

    if (date_to) {
      whereConditions.push('i.invoice_date <= ?');
      queryParams.push(date_to);
    }

    if (search) {
      whereConditions.push('(i.invoice_number LIKE ? OR i.description LIKE ? OR c.first_name LIKE ? OR c.last_name LIKE ?)');
      const searchTerm = `%${search}%`;
      queryParams.push(searchTerm, searchTerm, searchTerm, searchTerm);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM invoices i
      JOIN users c ON i.client_id = c.id
      ${whereClause}
    `;
    const countResult = await queryOne(countQuery, queryParams);
    const total = countResult.total;

    // Get invoices
    const invoicesQuery = `
      SELECT 
        i.*,
        c.first_name as client_first_name,
        c.last_name as client_last_name,
        c.first_name_ar as client_first_name_ar,
        c.last_name_ar as client_last_name_ar,
        c.email as client_email,
        t.ticket_number,
        t.title as ticket_title,
        comp.name as company_name,
        comp.name_ar as company_name_ar,
        COALESCE(SUM(cp.amount), 0) as paid_amount
      FROM invoices i
      JOIN users c ON i.client_id = c.id
      LEFT JOIN tickets t ON i.ticket_id = t.id
      JOIN companies comp ON i.company_id = comp.id
      LEFT JOIN client_payments cp ON i.id = cp.invoice_id
      ${whereClause}
      GROUP BY i.id
      ORDER BY i.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const invoices = await query(invoicesQuery, [...queryParams, parseInt(limit), offset]);

    // Calculate remaining amounts
    const invoicesWithBalance = invoices.rows.map(invoice => ({
      ...invoice,
      remaining_amount: invoice.total_amount - invoice.paid_amount
    }));

    res.json({
      invoices: invoicesWithBalance,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Get invoices error:', error);
    res.status(500).json({
      error: 'Failed to get invoices',
      error_ar: 'فشل في الحصول على الفواتير'
    });
  }
});

/**
 * @route GET /api/v1/billing/invoices/:id
 * @desc Get single invoice with details
 * @access Private
 */
router.get('/invoices/:id', [
  param('id').isInt()
], requirePermission('billing.read'), requireCompanyAccess, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Invalid invoice ID',
        error_ar: 'معرف الفاتورة غير صالح'
      });
    }

    const invoiceId = req.params.id;
    let whereConditions = ['i.id = ?'];
    let queryParams = [invoiceId];

    // Company access control
    if (req.user.roleName === 'Super Admin') {
      // Super admin can access all invoices
    } else if (req.user.companyId) {
      whereConditions.push('i.company_id = ?');
      queryParams.push(req.user.companyId);
    }

    // Role-based access control
    if (req.user.roleName === 'Client') {
      whereConditions.push('i.client_id = ?');
      queryParams.push(req.user.id);
    }

    const invoice = await queryOne(`
      SELECT 
        i.*,
        c.first_name as client_first_name,
        c.last_name as client_last_name,
        c.first_name_ar as client_first_name_ar,
        c.last_name_ar as client_last_name_ar,
        c.email as client_email,
        c.phone as client_phone,
        c.address as client_address,
        t.ticket_number,
        t.title as ticket_title,
        t.description as ticket_description,
        comp.name as company_name,
        comp.name_ar as company_name_ar,
        comp.address as company_address,
        comp.phone as company_phone,
        comp.email as company_email,
        COALESCE(SUM(cp.amount), 0) as paid_amount
      FROM invoices i
      JOIN users c ON i.client_id = c.id
      LEFT JOIN tickets t ON i.ticket_id = t.id
      JOIN companies comp ON i.company_id = comp.id
      LEFT JOIN client_payments cp ON i.id = cp.invoice_id
      WHERE ${whereConditions.join(' AND ')}
      GROUP BY i.id
    `, queryParams);

    if (!invoice) {
      return res.status(404).json({
        error: 'Invoice not found',
        error_ar: 'الفاتورة غير موجودة'
      });
    }

    // Get invoice items if any
    const items = await query(`
      SELECT * FROM invoice_items 
      WHERE invoice_id = ?
      ORDER BY id
    `, [invoiceId]);

    // Get payment history
    const payments = await query(`
      SELECT 
        cp.*,
        u.first_name as recorded_by_first_name,
        u.last_name as recorded_by_last_name
      FROM client_payments cp
      LEFT JOIN users u ON cp.recorded_by = u.id
      WHERE cp.invoice_id = ?
      ORDER BY cp.payment_date DESC
    `, [invoiceId]);

    res.json({
      invoice: {
        ...invoice,
        remaining_amount: invoice.total_amount - invoice.paid_amount
      },
      items: items.rows,
      payments: payments.rows
    });

  } catch (error) {
    console.error('Get invoice error:', error);
    res.status(500).json({
      error: 'Failed to get invoice',
      error_ar: 'فشل في الحصول على الفاتورة'
    });
  }
});

/**
 * @route POST /api/v1/billing/invoices
 * @desc Create new invoice
 * @access Private
 */
router.post('/invoices', [
  body('client_id').isInt(),
  body('description').isLength({ min: 5 }),
  body('total_amount').isFloat({ min: 0.01 }),
  body('ticket_id').optional().isInt(),
  body('due_date').optional().isISO8601(),
  body('items').optional().isArray(),
  body('items.*.description').optional().isLength({ min: 1 }),
  body('items.*.quantity').optional().isFloat({ min: 0.01 }),
  body('items.*.unit_price').optional().isFloat({ min: 0.01 })
], requirePermission('billing.create'), requireCompanyAccess, async (req, res) => {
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
      ticket_id,
      description,
      description_ar,
      total_amount,
      due_date,
      items = []
    } = req.body;

    const companyId = req.user.companyId;

    // Verify client exists and belongs to company
    const client = await queryOne(`
      SELECT id, first_name, last_name, email
      FROM users 
      WHERE id = ? AND company_id = ? AND role_id IN (
        SELECT id FROM roles WHERE name = 'Client'
      )
    `, [client_id, companyId]);

    if (!client) {
      return res.status(400).json({
        error: 'Invalid client',
        error_ar: 'عميل غير صالح'
      });
    }

    // Verify ticket if provided
    if (ticket_id) {
      const ticket = await queryOne(`
        SELECT id FROM tickets 
        WHERE id = ? AND company_id = ? AND client_id = ?
      `, [ticket_id, companyId, client_id]);

      if (!ticket) {
        return res.status(400).json({
          error: 'Invalid ticket',
          error_ar: 'تذكرة غير صالحة'
        });
      }
    }

    // Generate invoice number
    const invoiceNumber = await generateInvoiceNumber(companyId);

    // Start transaction
    await transaction(async (connection) => {
      // Create invoice
      const invoiceResult = await connection.query(`
        INSERT INTO invoices (
          company_id, client_id, ticket_id, invoice_number, 
          description, description_ar, total_amount, due_date
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        companyId,
        client_id,
        ticket_id || null,
        invoiceNumber,
        description,
        description_ar || null,
        total_amount,
        due_date || null
      ]);

      const invoiceId = invoiceResult.insertId;

      // Create invoice items if provided
      if (items.length > 0) {
        for (const item of items) {
          await connection.query(`
            INSERT INTO invoice_items (
              invoice_id, description, description_ar, 
              quantity, unit_price, total_price
            ) VALUES (?, ?, ?, ?, ?, ?)
          `, [
            invoiceId,
            item.description,
            item.description_ar || null,
            item.quantity || 1,
            item.unit_price,
            (item.quantity || 1) * item.unit_price
          ]);
        }
      }

      // Update client balance
      await connection.query(`
        INSERT INTO client_balances (client_id, balance)
        VALUES (?, ?)
        ON DUPLICATE KEY UPDATE balance = balance + ?
      `, [client_id, total_amount, total_amount]);

      return invoiceId;
    });

    // Send notification to client
    await sendNotification({
      companyId: companyId,
      type: 'invoice_created',
      title: 'New Invoice',
      title_ar: 'فاتورة جديدة',
      message: `New invoice #${invoiceNumber} for ${total_amount}`,
      message_ar: `فاتورة جديدة #${invoiceNumber} بقيمة ${total_amount}`,
      data: { invoice_id: invoiceId, invoice_number: invoiceNumber },
      userIds: [client_id]
    });

    res.status(201).json({
      message: 'Invoice created successfully',
      message_ar: 'تم إنشاء الفاتورة بنجاح',
      invoice_id: invoiceId,
      invoice_number: invoiceNumber
    });

  } catch (error) {
    console.error('Create invoice error:', error);
    res.status(500).json({
      error: 'Failed to create invoice',
      error_ar: 'فشل في إنشاء الفاتورة'
    });
  }
});

/**
 * @route POST /api/v1/billing/payments
 * @desc Record client payment
 * @access Private
 */
router.post('/payments', [
  body('client_id').isInt(),
  body('amount').isFloat({ min: 0.01 }),
  body('payment_method').isIn(['cash', 'bank_transfer', 'credit_card', 'check', 'other']),
  body('invoice_id').optional().isInt(),
  body('reference_number').optional().isLength({ min: 1 }),
  body('notes').optional().isLength({ min: 1 })
], requirePermission('billing.create'), requireCompanyAccess, async (req, res) => {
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
      notes,
      notes_ar
    } = req.body;

    const companyId = req.user.companyId;

    // Verify client
    const client = await queryOne(`
      SELECT id, first_name, last_name, email
      FROM users 
      WHERE id = ? AND company_id = ?
    `, [client_id, companyId]);

    if (!client) {
      return res.status(400).json({
        error: 'Invalid client',
        error_ar: 'عميل غير صالح'
      });
    }

    // Verify invoice if provided
    let invoice = null;
    if (invoice_id) {
      invoice = await queryOne(`
        SELECT id, total_amount, status,
               COALESCE(SUM(cp.amount), 0) as paid_amount
        FROM invoices i
        LEFT JOIN client_payments cp ON i.id = cp.invoice_id
        WHERE i.id = ? AND i.company_id = ? AND i.client_id = ?
        GROUP BY i.id
      `, [invoice_id, companyId, client_id]);

      if (!invoice) {
        return res.status(400).json({
          error: 'Invalid invoice',
          error_ar: 'فاتورة غير صالحة'
        });
      }

      const remainingAmount = invoice.total_amount - invoice.paid_amount;
      if (amount > remainingAmount) {
        return res.status(400).json({
          error: 'Payment amount exceeds remaining balance',
          error_ar: 'مبلغ الدفع يتجاوز الرصيد المتبقي',
          remaining_amount: remainingAmount
        });
      }
    }

    // Start transaction
    await transaction(async (connection) => {
      // Record payment
      const paymentResult = await connection.query(`
        INSERT INTO client_payments (
          company_id, client_id, invoice_id, amount, payment_method,
          reference_number, notes, notes_ar, recorded_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        companyId,
        client_id,
        invoice_id || null,
        amount,
        payment_method,
        reference_number || null,
        notes || null,
        notes_ar || null,
        req.user.id
      ]);

      // Update client balance
      await connection.query(`
        UPDATE client_balances 
        SET balance = balance - ?
        WHERE client_id = ?
      `, [amount, client_id]);

      // Update invoice status if applicable
      if (invoice_id) {
        const newPaidAmount = invoice.paid_amount + amount;
        let newStatus = 'unpaid';
        
        if (newPaidAmount >= invoice.total_amount) {
          newStatus = 'paid';
        } else if (newPaidAmount > 0) {
          newStatus = 'partially_paid';
        }

        await connection.query(`
          UPDATE invoices 
          SET status = ?, updated_at = NOW()
          WHERE id = ?
        `, [newStatus, invoice_id]);
      }

      return paymentResult.insertId;
    });

    // Send notification to client
    await sendNotification({
      companyId: companyId,
      type: 'payment_received',
      title: 'Payment Received',
      title_ar: 'تم استلام الدفعة',
      message: `Payment of ${amount} received`,
      message_ar: `تم استلام دفعة بقيمة ${amount}`,
      data: { 
        amount: amount,
        invoice_id: invoice_id,
        payment_method: payment_method
      },
      userIds: [client_id]
    });

    res.status(201).json({
      message: 'Payment recorded successfully',
      message_ar: 'تم تسجيل الدفعة بنجاح'
    });

  } catch (error) {
    console.error('Record payment error:', error);
    res.status(500).json({
      error: 'Failed to record payment',
      error_ar: 'فشل في تسجيل الدفعة'
    });
  }
});

/**
 * @route GET /api/v1/billing/clients/:id/balance
 * @desc Get client balance and statement
 * @access Private
 */
router.get('/clients/:id/balance', [
  param('id').isInt()
], requirePermission('billing.read'), requireCompanyAccess, async (req, res) => {
  try {
    const clientId = req.params.id;

    // Verify client access
    let whereConditions = ['id = ?'];
    let queryParams = [clientId];

    if (req.user.roleName === 'Client') {
      if (parseInt(clientId) !== req.user.id) {
        return res.status(403).json({
          error: 'Access denied',
          error_ar: 'الوصول مرفوض'
        });
      }
    } else if (req.user.companyId) {
      whereConditions.push('company_id = ?');
      queryParams.push(req.user.companyId);
    }

    const client = await queryOne(`
      SELECT id, first_name, last_name, email
      FROM users 
      WHERE ${whereConditions.join(' AND ')}
    `, queryParams);

    if (!client) {
      return res.status(404).json({
        error: 'Client not found',
        error_ar: 'العميل غير موجود'
      });
    }

    // Get current balance
    const balance = await queryOne(`
      SELECT COALESCE(balance, 0) as current_balance
      FROM client_balances 
      WHERE client_id = ?
    `, [clientId]);

    // Get recent invoices
    const invoices = await query(`
      SELECT 
        i.*,
        COALESCE(SUM(cp.amount), 0) as paid_amount
      FROM invoices i
      LEFT JOIN client_payments cp ON i.id = cp.invoice_id
      WHERE i.client_id = ?
      GROUP BY i.id
      ORDER BY i.created_at DESC
      LIMIT 10
    `, [clientId]);

    // Get recent payments
    const payments = await query(`
      SELECT *
      FROM client_payments
      WHERE client_id = ?
      ORDER BY payment_date DESC
      LIMIT 10
    `, [clientId]);

    res.json({
      client: client,
      balance: balance ? balance.current_balance : 0,
      recent_invoices: invoices.rows.map(invoice => ({
        ...invoice,
        remaining_amount: invoice.total_amount - invoice.paid_amount
      })),
      recent_payments: payments.rows
    });

  } catch (error) {
    console.error('Get client balance error:', error);
    res.status(500).json({
      error: 'Failed to get client balance',
      error_ar: 'فشل في الحصول على رصيد العميل'
    });
  }
});

/**
 * @route GET /api/v1/billing/invoices/:id/pdf
 * @desc Generate and download invoice PDF
 * @access Private
 */
router.get('/invoices/:id/pdf', [
  param('id').isInt()
], requirePermission('billing.read'), requireCompanyAccess, async (req, res) => {
  try {
    const invoiceId = req.params.id;

    // Get invoice with full details (reuse the logic from GET /invoices/:id)
    let whereConditions = ['i.id = ?'];
    let queryParams = [invoiceId];

    if (req.user.roleName === 'Super Admin') {
      // Super admin can access all invoices
    } else if (req.user.companyId) {
      whereConditions.push('i.company_id = ?');
      queryParams.push(req.user.companyId);
    }

    if (req.user.roleName === 'Client') {
      whereConditions.push('i.client_id = ?');
      queryParams.push(req.user.id);
    }

    const invoice = await queryOne(`
      SELECT 
        i.*,
        c.first_name as client_first_name,
        c.last_name as client_last_name,
        c.email as client_email,
        c.phone as client_phone,
        c.address as client_address,
        comp.name as company_name,
        comp.address as company_address,
        comp.phone as company_phone,
        comp.email as company_email,
        comp.logo_url as company_logo
      FROM invoices i
      JOIN users c ON i.client_id = c.id
      JOIN companies comp ON i.company_id = comp.id
      WHERE ${whereConditions.join(' AND ')}
    `, queryParams);

    if (!invoice) {
      return res.status(404).json({
        error: 'Invoice not found',
        error_ar: 'الفاتورة غير موجودة'
      });
    }

    // Get invoice items
    const items = await query(`
      SELECT * FROM invoice_items 
      WHERE invoice_id = ?
      ORDER BY id
    `, [invoiceId]);

    // Generate PDF
    const pdfBuffer = await generateInvoicePDF({
      invoice: invoice,
      items: items.rows
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="invoice-${invoice.invoice_number}.pdf"`);
    res.send(pdfBuffer);

  } catch (error) {
    console.error('Generate invoice PDF error:', error);
    res.status(500).json({
      error: 'Failed to generate PDF',
      error_ar: 'فشل في إنشاء ملف PDF'
    });
  }
});

/**
 * @route GET /api/v1/billing/dashboard
 * @desc Get billing dashboard statistics
 * @access Private
 */
router.get('/dashboard', requirePermission('billing.read'), requireCompanyAccess, async (req, res) => {
  try {
    const { company_id } = req.query;
    let companyFilter = '';
    let queryParams = [];

    // Company filter
    if (req.user.roleName === 'Super Admin' && company_id) {
      companyFilter = 'WHERE i.company_id = ?';
      queryParams.push(company_id);
    } else if (req.user.companyId) {
      companyFilter = 'WHERE i.company_id = ?';
      queryParams.push(req.user.companyId);
    }

    // Get current month statistics
    const currentMonth = new Date();
    const firstDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const lastDayOfMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

    // Total revenue this month
    const revenueQuery = `
      SELECT 
        COALESCE(SUM(CASE WHEN i.status = 'paid' THEN i.total_amount ELSE 0 END), 0) as paid_revenue,
        COALESCE(SUM(CASE WHEN i.status = 'partially_paid' THEN i.paid_amount ELSE 0 END), 0) as partial_revenue,
        COALESCE(SUM(CASE WHEN i.status IN ('unpaid', 'overdue') THEN i.total_amount ELSE 0 END), 0) as outstanding_amount,
        COUNT(CASE WHEN i.status = 'paid' THEN 1 END) as paid_invoices,
        COUNT(CASE WHEN i.status = 'partially_paid' THEN 1 END) as partial_invoices,
        COUNT(CASE WHEN i.status IN ('unpaid', 'overdue') THEN 1 END) as outstanding_invoices
      FROM invoices i
      ${companyFilter}
      ${companyFilter ? 'AND' : 'WHERE'} i.invoice_date >= ? AND i.invoice_date <= ?
    `;
    
    const revenueParams = [...queryParams, firstDayOfMonth.toISOString().split('T')[0], lastDayOfMonth.toISOString().split('T')[0]];
    const revenueStats = await queryOne(revenueQuery, revenueParams);

    // Recent payments
    const recentPaymentsQuery = `
      SELECT 
        p.id,
        p.amount,
        p.payment_method,
        p.payment_date,
        p.reference_number,
        CONCAT(c.first_name, ' ', c.last_name) as client_name,
        i.invoice_number
      FROM payments p
      JOIN users c ON p.client_id = c.id
      LEFT JOIN invoices i ON p.invoice_id = i.id
      ${companyFilter ? companyFilter.replace('i.', 'p.') : ''}
      ORDER BY p.payment_date DESC
      LIMIT 5
    `;
    
    const recentPayments = await query(recentPaymentsQuery, queryParams);

    // Top clients by revenue
    const topClientsQuery = `
      SELECT 
        c.id,
        CONCAT(c.first_name, ' ', c.last_name) as client_name,
        c.email,
        COALESCE(SUM(CASE WHEN i.status = 'paid' THEN i.total_amount ELSE 0 END), 0) as total_paid,
        COALESCE(SUM(CASE WHEN i.status = 'partially_paid' THEN i.paid_amount ELSE 0 END), 0) as total_partial,
        COUNT(i.id) as total_invoices
      FROM users c
      LEFT JOIN invoices i ON c.id = i.client_id ${companyFilter ? 'AND i.company_id = ?' : ''}
      WHERE c.role_id = (SELECT id FROM roles WHERE name = 'Client')
      ${req.user.companyId ? 'AND c.company_id = ?' : ''}
      GROUP BY c.id, c.first_name, c.last_name, c.email
      HAVING total_paid > 0 OR total_partial > 0
      ORDER BY (total_paid + total_partial) DESC
      LIMIT 5
    `;
    
    let topClientsParams = [];
    if (req.user.roleName === 'Super Admin' && company_id) {
      topClientsParams.push(company_id);
    }
    if (req.user.companyId) {
      topClientsParams.push(req.user.companyId);
    }
    
    const topClients = await query(topClientsQuery, topClientsParams);

    // Monthly revenue trend (last 6 months)
    const monthlyTrendQuery = `
      SELECT 
        DATE_FORMAT(i.invoice_date, '%Y-%m') as month,
        COALESCE(SUM(CASE WHEN i.status = 'paid' THEN i.total_amount ELSE 0 END), 0) as revenue,
        COUNT(i.id) as invoice_count
      FROM invoices i
      ${companyFilter}
      ${companyFilter ? 'AND' : 'WHERE'} i.invoice_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
      GROUP BY DATE_FORMAT(i.invoice_date, '%Y-%m')
      ORDER BY month DESC
      LIMIT 6
    `;
    
    const monthlyTrend = await query(monthlyTrendQuery, queryParams);

    res.json({
      success: true,
      data: {
        current_month: {
          paid_revenue: parseFloat(revenueStats.paid_revenue || 0),
          partial_revenue: parseFloat(revenueStats.partial_revenue || 0),
          outstanding_amount: parseFloat(revenueStats.outstanding_amount || 0),
          total_revenue: parseFloat(revenueStats.paid_revenue || 0) + parseFloat(revenueStats.partial_revenue || 0),
          paid_invoices: parseInt(revenueStats.paid_invoices || 0),
          partial_invoices: parseInt(revenueStats.partial_invoices || 0),
          outstanding_invoices: parseInt(revenueStats.outstanding_invoices || 0)
        },
        recent_payments: recentPayments,
        top_clients: topClients,
        monthly_trend: monthlyTrend.reverse()
      }
    });

  } catch (error) {
    console.error('Error fetching billing dashboard:', error);
    res.status(500).json({
      error: 'Failed to fetch billing dashboard',
      error_ar: 'فشل في جلب لوحة تحكم الفواتير'
    });
  }
});

/**
 * @route GET /api/v1/billing/reports/revenue
 * @desc Generate revenue report with date range
 * @access Private
 */
router.get('/reports/revenue', [
  queryValidator('start_date').isISO8601(),
  queryValidator('end_date').isISO8601(),
  queryValidator('group_by').optional().isIn(['day', 'week', 'month']),
  queryValidator('client_id').optional().isInt(),
  queryValidator('company_id').optional().isInt()
], requirePermission('billing.read'), requireCompanyAccess, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من البيانات',
        details: errors.array()
      });
    }

    const { start_date, end_date, group_by = 'month', client_id, company_id } = req.query;
    
    let whereConditions = [];
    let queryParams = [];

    // Company filter
    if (req.user.roleName === 'Super Admin' && company_id) {
      whereConditions.push('i.company_id = ?');
      queryParams.push(company_id);
    } else if (req.user.companyId) {
      whereConditions.push('i.company_id = ?');
      queryParams.push(req.user.companyId);
    }

    // Date range filter
    whereConditions.push('i.invoice_date >= ? AND i.invoice_date <= ?');
    queryParams.push(start_date, end_date);

    // Client filter
    if (client_id) {
      whereConditions.push('i.client_id = ?');
      queryParams.push(client_id);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Determine date grouping format
    let dateFormat;
    switch (group_by) {
      case 'day':
        dateFormat = '%Y-%m-%d';
        break;
      case 'week':
        dateFormat = '%Y-%u';
        break;
      case 'month':
      default:
        dateFormat = '%Y-%m';
        break;
    }

    const revenueQuery = `
      SELECT 
        DATE_FORMAT(i.invoice_date, '${dateFormat}') as period,
        COALESCE(SUM(CASE WHEN i.status = 'paid' THEN i.total_amount ELSE 0 END), 0) as paid_revenue,
        COALESCE(SUM(CASE WHEN i.status = 'partially_paid' THEN i.paid_amount ELSE 0 END), 0) as partial_revenue,
        COALESCE(SUM(CASE WHEN i.status IN ('unpaid', 'overdue') THEN i.total_amount ELSE 0 END), 0) as outstanding_amount,
        COUNT(CASE WHEN i.status = 'paid' THEN 1 END) as paid_count,
        COUNT(CASE WHEN i.status = 'partially_paid' THEN 1 END) as partial_count,
        COUNT(CASE WHEN i.status IN ('unpaid', 'overdue') THEN 1 END) as outstanding_count,
        COUNT(i.id) as total_invoices
      FROM invoices i
      ${whereClause}
      GROUP BY DATE_FORMAT(i.invoice_date, '${dateFormat}')
      ORDER BY period ASC
    `;

    const revenueData = await query(revenueQuery, queryParams);

    // Calculate totals
    const totals = revenueData.reduce((acc, row) => ({
      paid_revenue: acc.paid_revenue + parseFloat(row.paid_revenue),
      partial_revenue: acc.partial_revenue + parseFloat(row.partial_revenue),
      outstanding_amount: acc.outstanding_amount + parseFloat(row.outstanding_amount),
      paid_count: acc.paid_count + parseInt(row.paid_count),
      partial_count: acc.partial_count + parseInt(row.partial_count),
      outstanding_count: acc.outstanding_count + parseInt(row.outstanding_count),
      total_invoices: acc.total_invoices + parseInt(row.total_invoices)
    }), {
      paid_revenue: 0,
      partial_revenue: 0,
      outstanding_amount: 0,
      paid_count: 0,
      partial_count: 0,
      outstanding_count: 0,
      total_invoices: 0
    });

    res.json({
      success: true,
      data: {
        period: {
          start_date,
          end_date,
          group_by
        },
        revenue_data: revenueData.map(row => ({
          period: row.period,
          paid_revenue: parseFloat(row.paid_revenue),
          partial_revenue: parseFloat(row.partial_revenue),
          outstanding_amount: parseFloat(row.outstanding_amount),
          total_revenue: parseFloat(row.paid_revenue) + parseFloat(row.partial_revenue),
          paid_count: parseInt(row.paid_count),
          partial_count: parseInt(row.partial_count),
          outstanding_count: parseInt(row.outstanding_count),
          total_invoices: parseInt(row.total_invoices)
        })),
        totals: {
          ...totals,
          total_revenue: totals.paid_revenue + totals.partial_revenue
        }
      }
    });

  } catch (error) {
    console.error('Error generating revenue report:', error);
    res.status(500).json({
      error: 'Failed to generate revenue report',
      error_ar: 'فشل في إنشاء تقرير الإيرادات'
    });
  }
});

/**
 * @route GET /api/v1/billing/clients/:id/statement
 * @desc Generate client account statement
 * @access Private
 */
router.get('/clients/:id/statement', [
  param('id').isInt(),
  queryValidator('start_date').optional().isISO8601(),
  queryValidator('end_date').optional().isISO8601()
], requirePermission('billing.read'), requireCompanyAccess, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من البيانات',
        details: errors.array()
      });
    }

    const { id } = req.params;
    const { start_date, end_date } = req.query;

    // Default to last 3 months if no date range provided
    const endDate = end_date ? new Date(end_date) : new Date();
    const startDate = start_date ? new Date(start_date) : new Date(endDate.getTime() - (90 * 24 * 60 * 60 * 1000));

    let whereConditions = ['(i.client_id = ? OR p.client_id = ?)'];
    let queryParams = [id, id];

    // Company filter
    if (req.user.companyId) {
      whereConditions.push('(i.company_id = ? OR p.company_id = ?)');
      queryParams.push(req.user.companyId, req.user.companyId);
    }

    // Date range filter
    whereConditions.push('(i.invoice_date >= ? OR p.payment_date >= ?)');
    whereConditions.push('(i.invoice_date <= ? OR p.payment_date <= ?)');
    queryParams.push(
      startDate.toISOString().split('T')[0],
      startDate.toISOString().split('T')[0],
      endDate.toISOString().split('T')[0],
      endDate.toISOString().split('T')[0]
    );

    // Get client information
    const clientQuery = `
      SELECT 
        u.id,
        CONCAT(u.first_name, ' ', u.last_name) as name,
        u.email,
        u.phone,
        u.address
      FROM users u
      WHERE u.id = ? AND u.role_id = (SELECT id FROM roles WHERE name = 'Client')
      ${req.user.companyId ? 'AND u.company_id = ?' : ''}
    `;
    
    const clientParams = [id];
    if (req.user.companyId) {
      clientParams.push(req.user.companyId);
    }
    
    const client = await queryOne(clientQuery, clientParams);
    
    if (!client) {
      return res.status(404).json({
        error: 'Client not found',
        error_ar: 'العميل غير موجود'
      });
    }

    // Get all transactions (invoices and payments)
    const transactionsQuery = `
      SELECT 
        'invoice' as type,
        i.id,
        i.invoice_number as reference,
        i.invoice_date as date,
        i.description,
        i.total_amount as amount,
        0 as payment_amount,
        i.status,
        NULL as payment_method
      FROM invoices i
      WHERE i.client_id = ?
        ${req.user.companyId ? 'AND i.company_id = ?' : ''}
        AND i.invoice_date >= ? AND i.invoice_date <= ?
      
      UNION ALL
      
      SELECT 
        'payment' as type,
        p.id,
        p.reference_number as reference,
        p.payment_date as date,
        CONCAT('Payment for Invoice #', COALESCE(i.invoice_number, 'N/A')) as description,
        0 as amount,
        p.amount as payment_amount,
        'paid' as status,
        p.payment_method
      FROM payments p
      LEFT JOIN invoices i ON p.invoice_id = i.id
      WHERE p.client_id = ?
        ${req.user.companyId ? 'AND p.company_id = ?' : ''}
        AND p.payment_date >= ? AND p.payment_date <= ?
      
      ORDER BY date DESC, type DESC
    `;

    let transactionParams = [id];
    if (req.user.companyId) {
      transactionParams.push(req.user.companyId);
    }
    transactionParams.push(
      startDate.toISOString().split('T')[0],
      endDate.toISOString().split('T')[0],
      id
    );
    if (req.user.companyId) {
      transactionParams.push(req.user.companyId);
    }
    transactionParams.push(
      startDate.toISOString().split('T')[0],
      endDate.toISOString().split('T')[0]
    );

    const transactions = await query(transactionsQuery, transactionParams);

    // Calculate running balance
    let runningBalance = 0;
    const transactionsWithBalance = transactions.reverse().map(transaction => {
      if (transaction.type === 'invoice') {
        runningBalance += parseFloat(transaction.amount);
      } else {
        runningBalance -= parseFloat(transaction.payment_amount);
      }
      
      return {
        ...transaction,
        running_balance: runningBalance
      };
    }).reverse();

    // Calculate summary
    const summary = transactions.reduce((acc, transaction) => {
      if (transaction.type === 'invoice') {
        acc.total_invoiced += parseFloat(transaction.amount);
        acc.invoice_count++;
      } else {
        acc.total_paid += parseFloat(transaction.payment_amount);
        acc.payment_count++;
      }
      return acc;
    }, {
      total_invoiced: 0,
      total_paid: 0,
      invoice_count: 0,
      payment_count: 0
    });

    summary.outstanding_balance = summary.total_invoiced - summary.total_paid;

    res.json({
      success: true,
      data: {
        client,
        period: {
          start_date: startDate.toISOString().split('T')[0],
          end_date: endDate.toISOString().split('T')[0]
        },
        summary,
        transactions: transactionsWithBalance
      }
    });

  } catch (error) {
    console.error('Error generating client statement:', error);
    res.status(500).json({
      error: 'Failed to generate client statement',
      error_ar: 'فشل في إنشاء كشف حساب العميل'
    });
  }
});

module.exports = router;