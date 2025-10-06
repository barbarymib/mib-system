const express = require('express');
const { body, query: queryValidator, param, validationResult } = require('express-validator');
const { query, queryOne, transaction } = require('../config/database');
const { authenticateToken, requirePermission, requireCompanyAccess, requireOwnResource } = require('../middleware/auth');
const { generateTicketNumber } = require('../utils/helpers');
const { sendNotification } = require('../utils/notifications');

const router = express.Router();

/**
 * @route GET /api/v1/tickets
 * @desc Get tickets with filtering and pagination
 * @access Private
 */
router.get('/', [
  queryValidator('page').optional().isInt({ min: 1 }),
  queryValidator('limit').optional().isInt({ min: 1, max: 100 }),
  queryValidator('status').optional().isIn(['open', 'in_progress', 'on_hold', 'resolved', 'closed']),
  queryValidator('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  queryValidator('client_id').optional().isInt(),
  queryValidator('technician_id').optional().isInt(),
  queryValidator('search').optional().isLength({ min: 1 })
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
      priority,
      client_id,
      technician_id,
      search,
      company_id
    } = req.query;

    const offset = (page - 1) * limit;
    let whereConditions = [];
    let queryParams = [];

    // Company filter
    if (req.user.roleName === 'Super Admin' && company_id) {
      whereConditions.push('t.company_id = ?');
      queryParams.push(company_id);
    } else if (req.user.companyId) {
      whereConditions.push('t.company_id = ?');
      queryParams.push(req.user.companyId);
    }

    // Role-based filtering
    if (req.user.roleName === 'Client') {
      whereConditions.push('t.client_id = ?');
      queryParams.push(req.user.id);
    } else if (req.user.roleName === 'Technician') {
      whereConditions.push('t.technician_id = ?');
      queryParams.push(req.user.id);
    }

    // Additional filters
    if (status) {
      whereConditions.push('t.status = ?');
      queryParams.push(status);
    }

    if (priority) {
      whereConditions.push('t.priority = ?');
      queryParams.push(priority);
    }

    if (client_id) {
      whereConditions.push('t.client_id = ?');
      queryParams.push(client_id);
    }

    if (technician_id) {
      whereConditions.push('t.technician_id = ?');
      queryParams.push(technician_id);
    }

    if (search) {
      whereConditions.push('(t.title LIKE ? OR t.description LIKE ? OR t.ticket_number LIKE ?)');
      const searchTerm = `%${search}%`;
      queryParams.push(searchTerm, searchTerm, searchTerm);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM tickets t
      ${whereClause}
    `;
    const countResult = await queryOne(countQuery, queryParams);
    const total = countResult.total;

    // Get tickets
    const ticketsQuery = `
      SELECT 
        t.*,
        c.first_name as client_first_name,
        c.last_name as client_last_name,
        c.first_name_ar as client_first_name_ar,
        c.last_name_ar as client_last_name_ar,
        c.email as client_email,
        tech.first_name as technician_first_name,
        tech.last_name as technician_last_name,
        tech.first_name_ar as technician_first_name_ar,
        tech.last_name_ar as technician_last_name_ar,
        tech.email as technician_email,
        comp.name as company_name,
        comp.name_ar as company_name_ar
      FROM tickets t
      JOIN users c ON t.client_id = c.id
      LEFT JOIN users tech ON t.technician_id = tech.id
      JOIN companies comp ON t.company_id = comp.id
      ${whereClause}
      ORDER BY t.created_at DESC
      LIMIT ? OFFSET ?
    `;

    const tickets = await query(ticketsQuery, [...queryParams, parseInt(limit), offset]);

    res.json({
      tickets: tickets.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Get tickets error:', error);
    res.status(500).json({
      error: 'Failed to get tickets',
      error_ar: 'فشل في الحصول على التذاكر'
    });
  }
});

/**
 * @route GET /api/v1/tickets/:id
 * @desc Get single ticket with details
 * @access Private
 */
router.get('/:id', [
  param('id').isInt()
], requireCompanyAccess, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Invalid ticket ID',
        error_ar: 'معرف التذكرة غير صالح'
      });
    }

    const ticketId = req.params.id;
    let whereConditions = ['t.id = ?'];
    let queryParams = [ticketId];

    // Company access control
    if (req.user.roleName === 'Super Admin') {
      // Super admin can access all tickets
    } else if (req.user.companyId) {
      whereConditions.push('t.company_id = ?');
      queryParams.push(req.user.companyId);
    }

    // Role-based access control
    if (req.user.roleName === 'Client') {
      whereConditions.push('t.client_id = ?');
      queryParams.push(req.user.id);
    } else if (req.user.roleName === 'Technician') {
      whereConditions.push('t.technician_id = ?');
      queryParams.push(req.user.id);
    }

    const ticket = await queryOne(`
      SELECT 
        t.*,
        c.first_name as client_first_name,
        c.last_name as client_last_name,
        c.first_name_ar as client_first_name_ar,
        c.last_name_ar as client_last_name_ar,
        c.email as client_email,
        c.phone as client_phone,
        tech.first_name as technician_first_name,
        tech.last_name as technician_last_name,
        tech.first_name_ar as technician_first_name_ar,
        tech.last_name_ar as technician_last_name_ar,
        tech.email as technician_email,
        assigned.first_name as assigned_by_first_name,
        assigned.last_name as assigned_by_last_name,
        comp.name as company_name,
        comp.name_ar as company_name_ar
      FROM tickets t
      JOIN users c ON t.client_id = c.id
      LEFT JOIN users tech ON t.technician_id = tech.id
      LEFT JOIN users assigned ON t.assigned_by = assigned.id
      JOIN companies comp ON t.company_id = comp.id
      WHERE ${whereConditions.join(' AND ')}
    `, queryParams);

    if (!ticket) {
      return res.status(404).json({
        error: 'Ticket not found',
        error_ar: 'التذكرة غير موجودة'
      });
    }

    // Get ticket updates
    const updates = await query(`
      SELECT 
        tu.*,
        u.first_name,
        u.last_name,
        u.first_name_ar,
        u.last_name_ar,
        u.email
      FROM ticket_updates tu
      JOIN users u ON tu.user_id = u.id
      WHERE tu.ticket_id = ?
      ORDER BY tu.created_at ASC
    `, [ticketId]);

    // Get attachments
    const attachments = await query(`
      SELECT 
        a.*,
        u.first_name as uploaded_by_first_name,
        u.last_name as uploaded_by_last_name
      FROM attachments a
      JOIN users u ON a.uploaded_by = u.id
      WHERE a.ticket_id = ?
      ORDER BY a.created_at ASC
    `, [ticketId]);

    res.json({
      ticket: ticket,
      updates: updates.rows,
      attachments: attachments.rows
    });

  } catch (error) {
    console.error('Get ticket error:', error);
    res.status(500).json({
      error: 'Failed to get ticket',
      error_ar: 'فشل في الحصول على التذكرة'
    });
  }
});

/**
 * @route POST /api/v1/tickets
 * @desc Create new ticket
 * @access Private
 */
router.post('/', [
  body('title').isLength({ min: 5, max: 255 }),
  body('description').isLength({ min: 10 }),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('category').optional().isLength({ max: 100 }),
  body('due_date').optional().isISO8601()
], requirePermission('tickets.create'), requireCompanyAccess, async (req, res) => {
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
      title,
      title_ar,
      description,
      description_ar,
      priority = 'medium',
      category,
      due_date
    } = req.body;

    const companyId = req.user.companyId;
    const clientId = req.user.id;

    // Generate ticket number
    const ticketNumber = await generateTicketNumber(companyId);

    // Create ticket
    const result = await query(`
      INSERT INTO tickets (
        company_id, client_id, ticket_number, title, title_ar, 
        description, description_ar, priority, category, due_date
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      companyId,
      clientId,
      ticketNumber,
      title,
      title_ar || null,
      description,
      description_ar || null,
      priority,
      category || null,
      due_date || null
    ]);

    const ticketId = result.rows.insertId;

    // Create initial update
    await query(`
      INSERT INTO ticket_updates (
        ticket_id, user_id, update_type, comment
      ) VALUES (?, ?, 'comment', 'Ticket created')
    `, [ticketId, clientId]);

    // Send notification to admins
    await sendNotification({
      companyId: companyId,
      type: 'ticket_created',
      title: 'New Ticket Created',
      title_ar: 'تذكرة جديدة تم إنشاؤها',
      message: `New ticket #${ticketNumber}: ${title}`,
      message_ar: `تذكرة جديدة #${ticketNumber}: ${title}`,
      data: { ticket_id: ticketId, ticket_number: ticketNumber },
      recipients: ['Company Admin']
    });

    res.status(201).json({
      message: 'Ticket created successfully',
      message_ar: 'تم إنشاء التذكرة بنجاح',
      ticket_id: ticketId,
      ticket_number: ticketNumber
    });

  } catch (error) {
    console.error('Create ticket error:', error);
    res.status(500).json({
      error: 'Failed to create ticket',
      error_ar: 'فشل في إنشاء التذكرة'
    });
  }
});

/**
 * @route PUT /api/v1/tickets/:id
 * @desc Update ticket
 * @access Private
 */
router.put('/:id', [
  param('id').isInt(),
  body('title').optional().isLength({ min: 5, max: 255 }),
  body('description').optional().isLength({ min: 10 }),
  body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
  body('status').optional().isIn(['open', 'in_progress', 'on_hold', 'resolved', 'closed']),
  body('technician_id').optional().isInt(),
  body('category').optional().isLength({ max: 100 }),
  body('due_date').optional().isISO8601()
], requirePermission('tickets.update'), requireCompanyAccess, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من البيانات',
        details: errors.array()
      });
    }

    const ticketId = req.params.id;
    const updates = req.body;

    // Get current ticket
    const currentTicket = await queryOne(`
      SELECT * FROM tickets 
      WHERE id = ? AND company_id = ?
    `, [ticketId, req.user.companyId]);

    if (!currentTicket) {
      return res.status(404).json({
        error: 'Ticket not found',
        error_ar: 'التذكرة غير موجودة'
      });
    }

    // Check permissions for specific updates
    if (req.user.roleName === 'Client') {
      // Clients can only update their own tickets and limited fields
      if (currentTicket.client_id !== req.user.id) {
        return res.status(403).json({
          error: 'Access denied',
          error_ar: 'الوصول مرفوض'
        });
      }
      
      // Clients can only update title, description, and priority
      const allowedFields = ['title', 'title_ar', 'description', 'description_ar', 'priority'];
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

    if (req.user.roleName === 'Technician') {
      // Technicians can only update assigned tickets
      if (currentTicket.technician_id !== req.user.id) {
        return res.status(403).json({
          error: 'Access denied',
          error_ar: 'الوصول مرفوض'
        });
      }
    }

    // Build update query
    const updateFields = [];
    const updateParams = [];
    const changes = [];

    Object.entries(updates).forEach(([key, value]) => {
      if (value !== undefined && value !== currentTicket[key]) {
        updateFields.push(`${key} = ?`);
        updateParams.push(value);
        changes.push({
          field: key,
          old_value: currentTicket[key],
          new_value: value
        });
      }
    });

    if (updateFields.length === 0) {
      return res.status(400).json({
        error: 'No changes detected',
        error_ar: 'لم يتم اكتشاف تغييرات'
      });
    }

    // Add updated_at
    updateFields.push('updated_at = NOW()');
    updateParams.push(ticketId);

    // Update ticket
    await query(`
      UPDATE tickets 
      SET ${updateFields.join(', ')}
      WHERE id = ?
    `, updateParams);

    // Log changes
    for (const change of changes) {
      await query(`
        INSERT INTO ticket_updates (
          ticket_id, user_id, update_type, old_value, new_value
        ) VALUES (?, ?, ?, ?, ?)
      `, [
        ticketId,
        req.user.id,
        change.field === 'status' ? 'status_change' : 'comment',
        change.old_value,
        change.new_value
      ]);
    }

    // Send notifications for important changes
    if (changes.some(c => ['status', 'technician_id', 'priority'].includes(c.field))) {
      const recipients = [];
      
      // Notify client
      recipients.push(currentTicket.client_id);
      
      // Notify technician if assigned
      if (currentTicket.technician_id) {
        recipients.push(currentTicket.technician_id);
      }
      
      // Notify new technician if reassigned
      if (updates.technician_id && updates.technician_id !== currentTicket.technician_id) {
        recipients.push(updates.technician_id);
      }

      await sendNotification({
        companyId: req.user.companyId,
        type: 'ticket_updated',
        title: 'Ticket Updated',
        title_ar: 'تم تحديث التذكرة',
        message: `Ticket #${currentTicket.ticket_number} has been updated`,
        message_ar: `تم تحديث التذكرة #${currentTicket.ticket_number}`,
        data: { ticket_id: ticketId, ticket_number: currentTicket.ticket_number },
        userIds: recipients
      });
    }

    res.json({
      message: 'Ticket updated successfully',
      message_ar: 'تم تحديث التذكرة بنجاح',
      changes: changes.length
    });

  } catch (error) {
    console.error('Update ticket error:', error);
    res.status(500).json({
      error: 'Failed to update ticket',
      error_ar: 'فشل في تحديث التذكرة'
    });
  }
});

/**
 * @route POST /api/v1/tickets/:id/comments
 * @desc Add comment to ticket
 * @access Private
 */
router.post('/:id/comments', [
  param('id').isInt(),
  body('comment').isLength({ min: 1 }),
  body('is_internal').optional().isBoolean(),
  body('time_spent').optional().isFloat({ min: 0 })
], requirePermission('tickets.update'), requireCompanyAccess, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        error: 'Validation failed',
        error_ar: 'فشل في التحقق من البيانات',
        details: errors.array()
      });
    }

    const ticketId = req.params.id;
    const { comment, comment_ar, is_internal = false, time_spent } = req.body;

    // Verify ticket exists and user has access
    let whereConditions = ['id = ?'];
    let queryParams = [ticketId];

    if (req.user.companyId) {
      whereConditions.push('company_id = ?');
      queryParams.push(req.user.companyId);
    }

    if (req.user.roleName === 'Client') {
      whereConditions.push('client_id = ?');
      queryParams.push(req.user.id);
    } else if (req.user.roleName === 'Technician') {
      whereConditions.push('technician_id = ?');
      queryParams.push(req.user.id);
    }

    const ticket = await queryOne(`
      SELECT id, ticket_number, client_id, technician_id
      FROM tickets 
      WHERE ${whereConditions.join(' AND ')}
    `, queryParams);

    if (!ticket) {
      return res.status(404).json({
        error: 'Ticket not found or access denied',
        error_ar: 'التذكرة غير موجودة أو الوصول مرفوض'
      });
    }

    // Clients cannot add internal comments
    if (req.user.roleName === 'Client' && is_internal) {
      return res.status(403).json({
        error: 'Clients cannot add internal comments',
        error_ar: 'العملاء لا يمكنهم إضافة تعليقات داخلية'
      });
    }

    // Add comment
    await query(`
      INSERT INTO ticket_updates (
        ticket_id, user_id, update_type, comment, comment_ar, 
        is_internal, time_spent
      ) VALUES (?, ?, 'comment', ?, ?, ?, ?)
    `, [
      ticketId,
      req.user.id,
      comment,
      comment_ar || null,
      is_internal,
      time_spent || null
    ]);

    // Update ticket's updated_at
    await query('UPDATE tickets SET updated_at = NOW() WHERE id = ?', [ticketId]);

    // Send notification (only for non-internal comments or to admins/technicians)
    if (!is_internal || req.user.roleName !== 'Client') {
      const recipients = [];
      
      // Notify client (if not internal comment)
      if (!is_internal) {
        recipients.push(ticket.client_id);
      }
      
      // Notify technician
      if (ticket.technician_id && ticket.technician_id !== req.user.id) {
        recipients.push(ticket.technician_id);
      }
      
      // Notify admins for internal comments
      if (is_internal) {
        // Get company admins
        const admins = await query(`
          SELECT id FROM users 
          WHERE company_id = ? AND role_id IN (
            SELECT id FROM roles WHERE name IN ('Company Admin', 'Super Admin')
          )
        `, [req.user.companyId]);
        
        recipients.push(...admins.rows.map(admin => admin.id));
      }

      if (recipients.length > 0) {
        await sendNotification({
          companyId: req.user.companyId,
          type: 'ticket_comment',
          title: 'New Comment Added',
          title_ar: 'تم إضافة تعليق جديد',
          message: `New comment on ticket #${ticket.ticket_number}`,
          message_ar: `تعليق جديد على التذكرة #${ticket.ticket_number}`,
          data: { ticket_id: ticketId, ticket_number: ticket.ticket_number },
          userIds: recipients.filter(id => id !== req.user.id)
        });
      }
    }

    res.status(201).json({
      message: 'Comment added successfully',
      message_ar: 'تم إضافة التعليق بنجاح'
    });

  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({
      error: 'Failed to add comment',
      error_ar: 'فشل في إضافة التعليق'
    });
  }
});

/**
 * @route DELETE /api/v1/tickets/:id
 * @desc Delete ticket (soft delete)
 * @access Private
 */
router.delete('/:id', [
  param('id').isInt()
], requirePermission('tickets.delete'), requireCompanyAccess, async (req, res) => {
  try {
    const ticketId = req.params.id;

    // Check if ticket exists and user has permission
    const ticket = await queryOne(`
      SELECT id, status, client_id 
      FROM tickets 
      WHERE id = ? AND company_id = ?
    `, [ticketId, req.user.companyId]);

    if (!ticket) {
      return res.status(404).json({
        error: 'Ticket not found',
        error_ar: 'التذكرة غير موجودة'
      });
    }

    // Only allow deletion of open tickets or by admins
    if (ticket.status !== 'open' && !['Super Admin', 'Company Admin'].includes(req.user.roleName)) {
      return res.status(403).json({
        error: 'Cannot delete ticket in current status',
        error_ar: 'لا يمكن حذف التذكرة في الحالة الحالية'
      });
    }

    // Clients can only delete their own tickets
    if (req.user.roleName === 'Client' && ticket.client_id !== req.user.id) {
      return res.status(403).json({
        error: 'Access denied',
        error_ar: 'الوصول مرفوض'
      });
    }

    // Soft delete by updating status to closed
    await query(`
      UPDATE tickets 
      SET status = 'closed', updated_at = NOW()
      WHERE id = ?
    `, [ticketId]);

    // Log deletion
    await query(`
      INSERT INTO ticket_updates (
        ticket_id, user_id, update_type, comment
      ) VALUES (?, ?, 'comment', 'Ticket deleted')
    `, [ticketId, req.user.id]);

    res.json({
      message: 'Ticket deleted successfully',
      message_ar: 'تم حذف التذكرة بنجاح'
    });

  } catch (error) {
    console.error('Delete ticket error:', error);
    res.status(500).json({
      error: 'Failed to delete ticket',
      error_ar: 'فشل في حذف التذكرة'
    });
  }
});

module.exports = router;