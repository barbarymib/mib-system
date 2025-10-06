const express = require('express');
const { body, query: queryValidator, param, validationResult } = require('express-validator');
const { query, queryOne, transaction } = require('../config/database');
const { authenticateToken, requirePermission, requireCompanyAccess } = require('../middleware/auth');
const { generateInvoiceNumber, generateInvoicePDF, formatCurrency } = require('../utils/helpers');
const { sendNotification } = require('../utils/notifications');
const { sendEmail } = require('../utils/email');

const router = express.Router();

/**
 * @route GET /api/v1/invoices
 * @desc Get invoices with filtering and pagination
 * @access Private
 */
router.get('/', [
  queryValidator('page').optional().isInt({ min: 1 }),
  queryValidator('limit').optional().isInt({ min: 1, max: 100 }),
  queryValidator('status').optional().isIn(['draft', 'sent', 'paid', 'partially_paid', 'overdue', 'cancelled']),
  queryValidator('client_id').optional().isInt(),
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

    if (client_id && req.user.roleName !== 'Client') {
      whereConditions.push('i.client_id = ?');
      queryParams.push(client_id);
    }

    if (date_from) {
      whereConditions.push('i.issued_at >= ?');
      queryParams.push(date_from);
    }

    if (date_to) {
      whereConditions.push('i.issued_at <= ?');
      queryParams.push(date_to);
    }

    if (search) {
      whereConditions.push('(i.invoice_number LIKE ? OR i.title LIKE ? OR i.description LIKE ?)');
      const searchTerm = `%${search}%`;
      queryParams.push(searchTerm, searchTerm, searchTerm);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM invoices i
      ${whereClause}
    `;
    const countResult = await queryOne(countQuery, queryParams);
    const total = countResult.total;

    // Get invoices with pagination
    const invoicesQuery = `
      SELECT 
        i.id,
        i.company_id,
        i.client_id,
        i.ticket_id,
        i.created_by,
        i.invoice_number,
        i.title,
        i.title_ar,
        i.description,
        i.description_ar,
        i.subtotal,
        i.tax_amount,
        i.discount_amount,
        i.total_amount,
        i.paid_amount,
        i.status,
        i.due_date,
        i.issued_at,
        i.paid_at,
        i.created_at,
        i.updated_at,
        CONCAT(c.first_name, ' ', c.last_name) as client_name,
        CONCAT(c.first_name_ar, ' ', c.last_name_ar) as client_name_ar,
        c.email as client_email,
        c.phone as client_phone,
        CONCAT(cb.first_name, ' ', cb.last_name) as created_by_name,
        t.ticket_number,
        t.title as ticket_title
      FROM invoices i
      LEFT JOIN users c ON i.client_id = c.id
      LEFT JOIN users cb ON i.created_by = cb.id
      LEFT JOIN tickets t ON i.ticket_id = t.id
      ${whereClause}
      ORDER BY i.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const invoices = await query(invoicesQuery, [...queryParams, parseInt(limit), offset]);

    // Calculate pagination info
    const totalPages = Math.ceil(total / limit);
    const hasNext = page < totalPages;
    const hasPrev = page > 1;

    res.json({
      invoices: invoices.rows,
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
    console.error('Get invoices error:', error);
    res.status(500).json({
      error: 'Failed to retrieve invoices',
      error_ar: 'فشل في استرجاع الفواتير'
    });
  }
});

/**
 * @route GET /api/v1/invoices/:id
 * @desc Get single invoice by ID
 * @access Private
 */
router.get('/:id', [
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

    const invoiceId = req.params.id;

    // Build query based on user role
    let whereClause = 'WHERE i.id = ? AND i.company_id = ?';
    let queryParams = [invoiceId, req.user.companyId];

    if (req.user.roleName === 'Client') {
      whereClause += ' AND i.client_id = ?';
      queryParams.push(req.user.id);
    }

    const invoiceQuery = `
      SELECT 
        i.*,
        CONCAT(c.first_name, ' ', c.last_name) as client_name,
        CONCAT(c.first_name_ar, ' ', c.last_name_ar) as client_name_ar,
        c.email as client_email,
        c.phone as client_phone,
        c.address as client_address,
        CONCAT(cb.first_name, ' ', cb.last_name) as created_by_name,
        t.ticket_number,
        t.title as ticket_title,
        comp.name as company_name,
        comp.name_ar as company_name_ar,
        comp.address as company_address,
        comp.phone as company_phone,
        comp.email as company_email,
        comp.tax_number as company_tax_number
      FROM invoices i
      LEFT JOIN users c ON i.client_id = c.id
      LEFT JOIN users cb ON i.created_by = cb.id
      LEFT JOIN tickets t ON i.ticket_id = t.id
      LEFT JOIN companies comp ON i.company_id = comp.id
      ${whereClause}
    `;

    const invoice = await queryOne(invoiceQuery, queryParams);

    if (!invoice) {
      return res.status(404).json({
        error: 'Invoice not found',
        error_ar: 'الفاتورة غير موجودة'
      });
    }

    // Get invoice items
    const itemsQuery = `
      SELECT 
        id,
        description,
        description_ar,
        quantity,
        unit_price,
        total_price,
        sort_order
      FROM invoice_items
      WHERE invoice_id = ?
      ORDER BY sort_order ASC, id ASC
    `;

    const items = await query(itemsQuery, [invoiceId]);

    // Get payment history
    const paymentsQuery = `
      SELECT 
        p.id,
        p.amount,
        p.payment_method,
        p.reference_number,
        p.payment_date,
        p.notes,
        p.created_at,
        CONCAT(u.first_name, ' ', u.last_name) as recorded_by_name
      FROM client_payments p
      LEFT JOIN users u ON p.recorded_by = u.id
      WHERE p.invoice_id = ?
      ORDER BY p.payment_date DESC
    `;

    const payments = await query(paymentsQuery, [invoiceId]);

    res.json({
      invoice,
      items: items.rows,
      payments: payments.rows
    });

  } catch (error) {
    console.error('Get invoice error:', error);
    res.status(500).json({
      error: 'Failed to retrieve invoice',
      error_ar: 'فشل في استرجاع الفاتورة'
    });
  }
});

/**
 * @route POST /api/v1/invoices
 * @desc Create new invoice
 * @access Private (Company Admin, Technician with permission)
 */
router.post('/', [
  body('client_id').isInt(),
  body('ticket_id').optional().isInt(),
  body('title').isLength({ min: 5, max: 255 }),
  body('title_ar').optional().isLength({ min: 5, max: 255 }),
  body('description').optional().isLength({ max: 1000 }),
  body('description_ar').optional().isLength({ max: 1000 }),
  body('due_date').optional().isISO8601(),
  body('tax_amount').optional().isFloat({ min: 0 }),
  body('discount_amount').optional().isFloat({ min: 0 }),
  body('notes').optional().isLength({ max: 1000 }),
  body('terms_conditions').optional().isLength({ max: 2000 }),
  body('items').isArray({ min: 1 }),
  body('items.*.description').isLength({ min: 1, max: 255 }),
  body('items.*.description_ar').optional().isLength({ min: 1, max: 255 }),
  body('items.*.quantity').isFloat({ min: 0.01 }),
  body('items.*.unit_price').isFloat({ min: 0 }),
  body('send_email').optional().isBoolean()
], requirePermission('invoices.create'), requireCompanyAccess, async (req, res) => {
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
      title,
      title_ar,
      description,
      description_ar,
      due_date,
      tax_amount = 0,
      discount_amount = 0,
      notes,
      terms_conditions,
      items,
      send_email = true
    } = req.body;

    // Verify client exists and belongs to company
    const client = await queryOne(
      'SELECT id, first_name, last_name, email FROM users WHERE id = ? AND company_id = ?',
      [client_id, req.user.companyId]
    );

    if (!client) {
      return res.status(400).json({
        error: 'Invalid client',
        error_ar: 'عميل غير صالح'
      });
    }

    // Verify ticket if provided
    if (ticket_id) {
      const ticket = await queryOne(
        'SELECT id FROM tickets WHERE id = ? AND company_id = ? AND client_id = ?',
        [ticket_id, req.user.companyId, client_id]
      );

      if (!ticket) {
        return res.status(400).json({
          error: 'Invalid ticket',
          error_ar: 'تذكرة غير صالحة'
        });
      }
    }

    // Calculate totals
    let subtotal = 0;
    const processedItems = items.map((item, index) => {
      const itemTotal = parseFloat(item.quantity) * parseFloat(item.unit_price);
      subtotal += itemTotal;
      return {
        ...item,
        total_price: itemTotal,
        sort_order: index + 1
      };
    });

    const totalAmount = subtotal + parseFloat(tax_amount) - parseFloat(discount_amount);

    await transaction(async (connection) => {
      // Generate invoice number
      const invoiceNumber = await generateInvoiceNumber(req.user.companyId);

      // Create invoice
      const invoiceResult = await connection.query(`
        INSERT INTO invoices (
          company_id, client_id, ticket_id, created_by, invoice_number,
          title, title_ar, description, description_ar, subtotal,
          tax_amount, discount_amount, total_amount, due_date,
          notes, terms_conditions, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')
      `, [
        req.user.companyId,
        client_id,
        ticket_id || null,
        req.user.id,
        invoiceNumber,
        title,
        title_ar || null,
        description || null,
        description_ar || null,
        subtotal,
        tax_amount,
        discount_amount,
        totalAmount,
        due_date || null,
        notes || null,
        terms_conditions || null
      ]);

      const invoiceId = invoiceResult.insertId;

      // Create invoice items
      for (const item of processedItems) {
        await connection.query(`
          INSERT INTO invoice_items (
            invoice_id, description, description_ar, quantity,
            unit_price, total_price, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
          invoiceId,
          item.description,
          item.description_ar || null,
          item.quantity,
          item.unit_price,
          item.total_price,
          item.sort_order
        ]);
      }

      // Send notification to client
      await sendNotification({
        companyId: req.user.companyId,
        type: 'invoice_created',
        title: 'New Invoice Created',
        title_ar: 'تم إنشاء فاتورة جديدة',
        message: `Invoice ${invoiceNumber} has been created for ${formatCurrency(totalAmount)}`,
        message_ar: `تم إنشاء الفاتورة ${invoiceNumber} بقيمة ${formatCurrency(totalAmount)}`,
        data: { invoice_id: invoiceId, invoice_number: invoiceNumber, amount: totalAmount },
        userIds: [client_id]
      });

      // Send email if requested
      if (send_email) {
        try {
          await sendEmail({
            to: client.email,
            subject: `New Invoice ${invoiceNumber}`,
            template: 'invoice_created',
            data: {
              client_name: `${client.first_name} ${client.last_name}`,
              invoice_number: invoiceNumber,
              total_amount: formatCurrency(totalAmount),
              due_date: due_date,
              view_url: `${process.env.FRONTEND_URL}/invoices/${invoiceId}`
            }
          });
        } catch (emailError) {
          console.error('Invoice email error:', emailError);
        }
      }

      res.status(201).json({
        message: 'Invoice created successfully',
        message_ar: 'تم إنشاء الفاتورة بنجاح',
        invoice_id: invoiceId,
        invoice_number: invoiceNumber
      });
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
 * @route PUT /api/v1/invoices/:id
 * @desc Update invoice
 * @access Private (Company Admin, Creator)
 */
router.put('/:id', [
  param('id').isInt(),
  body('title').optional().isLength({ min: 5, max: 255 }),
  body('title_ar').optional().isLength({ min: 5, max: 255 }),
  body('description').optional().isLength({ max: 1000 }),
  body('description_ar').optional().isLength({ max: 1000 }),
  body('due_date').optional().isISO8601(),
  body('tax_amount').optional().isFloat({ min: 0 }),
  body('discount_amount').optional().isFloat({ min: 0 }),
  body('notes').optional().isLength({ max: 1000 }),
  body('terms_conditions').optional().isLength({ max: 2000 }),
  body('status').optional().isIn(['draft', 'sent', 'cancelled']),
  body('items').optional().isArray({ min: 1 }),
  body('items.*.description').optional().isLength({ min: 1, max: 255 }),
  body('items.*.description_ar').optional().isLength({ min: 1, max: 255 }),
  body('items.*.quantity').optional().isFloat({ min: 0.01 }),
  body('items.*.unit_price').optional().isFloat({ min: 0 })
], requirePermission('invoices.update'), requireCompanyAccess, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من البيانات',
        details: errors.array()
      });
    }

    const invoiceId = req.params.id;
    const {
      title,
      title_ar,
      description,
      description_ar,
      due_date,
      tax_amount,
      discount_amount,
      notes,
      terms_conditions,
      status,
      items
    } = req.body;

    // Check if invoice exists and can be updated
    const invoice = await queryOne(`
      SELECT id, status, created_by, subtotal, client_id
      FROM invoices 
      WHERE id = ? AND company_id = ?
    `, [invoiceId, req.user.companyId]);

    if (!invoice) {
      return res.status(404).json({
        error: 'Invoice not found',
        error_ar: 'الفاتورة غير موجودة'
      });
    }

    // Check permissions
    const canUpdate = req.user.roleName === 'Company Admin' || 
                     req.user.roleName === 'Super Admin' || 
                     invoice.created_by === req.user.id;

    if (!canUpdate) {
      return res.status(403).json({
        error: 'Access denied',
        error_ar: 'تم رفض الوصول'
      });
    }

    // Can't update paid or partially paid invoices
    if (['paid', 'partially_paid'].includes(invoice.status)) {
      return res.status(400).json({
        error: 'Cannot update paid invoice',
        error_ar: 'لا يمكن تحديث فاتورة مدفوعة'
      });
    }

    await transaction(async (connection) => {
      let newSubtotal = invoice.subtotal;

      // Update items if provided
      if (items && items.length > 0) {
        // Delete existing items
        await connection.query('DELETE FROM invoice_items WHERE invoice_id = ?', [invoiceId]);

        // Calculate new subtotal and add new items
        newSubtotal = 0;
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          const itemTotal = parseFloat(item.quantity) * parseFloat(item.unit_price);
          newSubtotal += itemTotal;

          await connection.query(`
            INSERT INTO invoice_items (
              invoice_id, description, description_ar, quantity,
              unit_price, total_price, sort_order
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
          `, [
            invoiceId,
            item.description,
            item.description_ar || null,
            item.quantity,
            item.unit_price,
            itemTotal,
            i + 1
          ]);
        }
      }

      // Build update query for invoice
      const updateFields = [];
      const updateValues = [];

      if (title !== undefined) {
        updateFields.push('title = ?');
        updateValues.push(title);
      }
      if (title_ar !== undefined) {
        updateFields.push('title_ar = ?');
        updateValues.push(title_ar);
      }
      if (description !== undefined) {
        updateFields.push('description = ?');
        updateValues.push(description);
      }
      if (description_ar !== undefined) {
        updateFields.push('description_ar = ?');
        updateValues.push(description_ar);
      }
      if (due_date !== undefined) {
        updateFields.push('due_date = ?');
        updateValues.push(due_date);
      }
      if (notes !== undefined) {
        updateFields.push('notes = ?');
        updateValues.push(notes);
      }
      if (terms_conditions !== undefined) {
        updateFields.push('terms_conditions = ?');
        updateValues.push(terms_conditions);
      }
      if (status !== undefined) {
        updateFields.push('status = ?');
        updateValues.push(status);
      }

      // Update subtotal if items were changed
      if (items && items.length > 0) {
        updateFields.push('subtotal = ?');
        updateValues.push(newSubtotal);
      }

      // Calculate new total
      const finalTaxAmount = tax_amount !== undefined ? tax_amount : 0;
      const finalDiscountAmount = discount_amount !== undefined ? discount_amount : 0;
      const newTotal = newSubtotal + finalTaxAmount - finalDiscountAmount;

      if (tax_amount !== undefined) {
        updateFields.push('tax_amount = ?');
        updateValues.push(tax_amount);
      }
      if (discount_amount !== undefined) {
        updateFields.push('discount_amount = ?');
        updateValues.push(discount_amount);
      }

      updateFields.push('total_amount = ?', 'updated_at = CURRENT_TIMESTAMP');
      updateValues.push(newTotal, invoiceId, req.user.companyId);

      if (updateFields.length > 2) { // More than just total_amount and updated_at
        const updateQuery = `
          UPDATE invoices 
          SET ${updateFields.join(', ')}
          WHERE id = ? AND company_id = ?
        `;

        await connection.query(updateQuery, updateValues);
      }

      res.json({
        message: 'Invoice updated successfully',
        message_ar: 'تم تحديث الفاتورة بنجاح'
      });
    });

  } catch (error) {
    console.error('Update invoice error:', error);
    res.status(500).json({
      error: 'Failed to update invoice',
      error_ar: 'فشل في تحديث الفاتورة'
    });
  }
});

/**
 * @route DELETE /api/v1/invoices/:id
 * @desc Delete invoice (only drafts)
 * @access Private (Company Admin, Creator)
 */
router.delete('/:id', [
  param('id').isInt()
], requirePermission('invoices.delete'), requireCompanyAccess, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من البيانات',
        details: errors.array()
      });
    }

    const invoiceId = req.params.id;

    // Check if invoice exists and can be deleted
    const invoice = await queryOne(`
      SELECT id, status, created_by, invoice_number
      FROM invoices 
      WHERE id = ? AND company_id = ?
    `, [invoiceId, req.user.companyId]);

    if (!invoice) {
      return res.status(404).json({
        error: 'Invoice not found',
        error_ar: 'الفاتورة غير موجودة'
      });
    }

    // Check permissions
    const canDelete = req.user.roleName === 'Company Admin' || 
                     req.user.roleName === 'Super Admin' || 
                     invoice.created_by === req.user.id;

    if (!canDelete) {
      return res.status(403).json({
        error: 'Access denied',
        error_ar: 'تم رفض الوصول'
      });
    }

    // Can only delete draft invoices
    if (invoice.status !== 'draft') {
      return res.status(400).json({
        error: 'Can only delete draft invoices',
        error_ar: 'يمكن حذف المسودات فقط'
      });
    }

    await transaction(async (connection) => {
      // Delete invoice items first
      await connection.query('DELETE FROM invoice_items WHERE invoice_id = ?', [invoiceId]);

      // Delete invoice
      await connection.query('DELETE FROM invoices WHERE id = ?', [invoiceId]);

      res.json({
        message: 'Invoice deleted successfully',
        message_ar: 'تم حذف الفاتورة بنجاح'
      });
    });

  } catch (error) {
    console.error('Delete invoice error:', error);
    res.status(500).json({
      error: 'Failed to delete invoice',
      error_ar: 'فشل في حذف الفاتورة'
    });
  }
});

/**
 * @route POST /api/v1/invoices/:id/send
 * @desc Send invoice to client
 * @access Private (Company Admin, Creator)
 */
router.post('/:id/send', [
  param('id').isInt(),
  body('send_email').optional().isBoolean()
], requirePermission('invoices.update'), requireCompanyAccess, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من البيانات',
        details: errors.array()
      });
    }

    const invoiceId = req.params.id;
    const { send_email = true } = req.body;

    // Get invoice details
    const invoice = await queryOne(`
      SELECT 
        i.id, i.status, i.created_by, i.invoice_number, i.total_amount,
        i.client_id, i.due_date,
        CONCAT(c.first_name, ' ', c.last_name) as client_name,
        c.email as client_email
      FROM invoices i
      LEFT JOIN users c ON i.client_id = c.id
      WHERE i.id = ? AND i.company_id = ?
    `, [invoiceId, req.user.companyId]);

    if (!invoice) {
      return res.status(404).json({
        error: 'Invoice not found',
        error_ar: 'الفاتورة غير موجودة'
      });
    }

    // Check permissions
    const canSend = req.user.roleName === 'Company Admin' || 
                   req.user.roleName === 'Super Admin' || 
                   invoice.created_by === req.user.id;

    if (!canSend) {
      return res.status(403).json({
        error: 'Access denied',
        error_ar: 'تم رفض الوصول'
      });
    }

    // Can only send draft invoices
    if (invoice.status !== 'draft') {
      return res.status(400).json({
        error: 'Invoice already sent',
        error_ar: 'تم إرسال الفاتورة بالفعل'
      });
    }

    // Update invoice status
    await query(
      'UPDATE invoices SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      ['sent', invoiceId]
    );

    // Send email if requested
    if (send_email && invoice.client_email) {
      try {
        await sendEmail({
          to: invoice.client_email,
          subject: `Invoice ${invoice.invoice_number}`,
          template: 'invoice_sent',
          data: {
            client_name: invoice.client_name,
            invoice_number: invoice.invoice_number,
            total_amount: formatCurrency(invoice.total_amount),
            due_date: invoice.due_date,
            view_url: `${process.env.FRONTEND_URL}/invoices/${invoiceId}`
          }
        });
      } catch (emailError) {
        console.error('Invoice send email error:', emailError);
      }
    }

    // Send notification
    await sendNotification({
      companyId: req.user.companyId,
      type: 'invoice_sent',
      title: 'Invoice Sent',
      title_ar: 'تم إرسال الفاتورة',
      message: `Invoice ${invoice.invoice_number} has been sent`,
      message_ar: `تم إرسال الفاتورة ${invoice.invoice_number}`,
      data: { invoice_id: invoiceId, invoice_number: invoice.invoice_number },
      userIds: [invoice.client_id]
    });

    res.json({
      message: 'Invoice sent successfully',
      message_ar: 'تم إرسال الفاتورة بنجاح'
    });

  } catch (error) {
    console.error('Send invoice error:', error);
    res.status(500).json({
      error: 'Failed to send invoice',
      error_ar: 'فشل في إرسال الفاتورة'
    });
  }
});

/**
 * @route GET /api/v1/invoices/:id/pdf
 * @desc Generate and download invoice PDF
 * @access Private
 */
router.get('/:id/pdf', [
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

    const invoiceId = req.params.id;

    // Get invoice with all details
    const invoice = await queryOne(`
      SELECT 
        i.*,
        CONCAT(c.first_name, ' ', c.last_name) as client_name,
        c.email as client_email,
        c.phone as client_phone,
        comp.name as company_name,
        comp.address as company_address,
        comp.phone as company_phone,
        comp.email as company_email,
        comp.tax_number as company_tax_number
      FROM invoices i
      LEFT JOIN users c ON i.client_id = c.id
      LEFT JOIN companies comp ON i.company_id = comp.id
      WHERE i.id = ? AND i.company_id = ?
      ${req.user.roleName === 'Client' ? 'AND i.client_id = ?' : ''}
    `, req.user.roleName === 'Client' 
       ? [invoiceId, req.user.companyId, req.user.id]
       : [invoiceId, req.user.companyId]);

    if (!invoice) {
      return res.status(404).json({
        error: 'Invoice not found',
        error_ar: 'الفاتورة غير موجودة'
      });
    }

    // Get invoice items
    const items = await query(`
      SELECT description, quantity, unit_price, total_price
      FROM invoice_items
      WHERE invoice_id = ?
      ORDER BY sort_order ASC
    `, [invoiceId]);

    // Generate PDF
    const pdfBuffer = await generateInvoicePDF({
      invoice,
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

module.exports = router;