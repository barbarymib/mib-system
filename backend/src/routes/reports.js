const express = require('express');
const { query, param, validationResult } = require('express-validator');
const { query: dbQuery, queryOne } = require('../config/database');
const { requirePermission, requireCompanyAccess } = require('../middleware/auth');
const { formatCurrency, calculatePagination } = require('../utils/helpers');

const router = express.Router();

/**
 * Get dashboard analytics
 * GET /api/v1/reports/dashboard
 */
router.get('/dashboard', [
  requirePermission('view_reports'),
  requireCompanyAccess
], async (req, res) => {
  try {
    const companyId = req.user.company_id;
    const userRole = req.user.role;

    // Base filters for company and role
    let ticketFilter = 'WHERE t.company_id = ?';
    let invoiceFilter = 'WHERE i.company_id = ?';
    let filterParams = [companyId];

    // Add role-based filters
    if (userRole === 'Client') {
      ticketFilter += ' AND t.client_id = ?';
      invoiceFilter += ' AND i.client_id = ?';
      filterParams.push(req.user.id);
    } else if (userRole === 'Technician') {
      ticketFilter += ' AND t.technician_id = ?';
      filterParams = [companyId, req.user.id];
    }

    // Get ticket statistics
    const ticketStats = await queryOne(`
      SELECT 
        COUNT(*) as total_tickets,
        SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) as open_tickets,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_tickets,
        SUM(CASE WHEN status = 'on_hold' THEN 1 ELSE 0 END) as on_hold_tickets,
        SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) as closed_tickets,
        SUM(CASE WHEN priority = 'high' AND status != 'closed' THEN 1 ELSE 0 END) as high_priority_open,
        SUM(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) as tickets_this_month
      FROM tickets t
      ${ticketFilter}
    `, filterParams);

    // Get invoice statistics (only for non-clients)
    let invoiceStats = null;
    if (userRole !== 'Client') {
      invoiceStats = await queryOne(`
        SELECT 
          COUNT(*) as total_invoices,
          SUM(total_amount) as total_revenue,
          SUM(CASE WHEN status = 'paid' THEN total_amount ELSE 0 END) as paid_amount,
          SUM(CASE WHEN status = 'unpaid' THEN total_amount ELSE 0 END) as unpaid_amount,
          SUM(CASE WHEN status = 'partially_paid' THEN total_amount ELSE 0 END) as partially_paid_amount,
          SUM(CASE WHEN created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN total_amount ELSE 0 END) as revenue_this_month
        FROM invoices i
        ${invoiceFilter}
      `, userRole === 'Technician' ? [companyId] : filterParams);
    }

    // Get recent activity
    const recentTickets = await dbQuery(`
      SELECT 
        t.id, t.ticket_number, t.title, t.status, t.priority, t.created_at,
        c.name as client_name,
        u.name as technician_name
      FROM tickets t
      LEFT JOIN users c ON t.client_id = c.id
      LEFT JOIN users u ON t.technician_id = u.id
      ${ticketFilter}
      ORDER BY t.updated_at DESC
      LIMIT 5
    `, filterParams);

    // Get monthly trends (last 6 months)
    const monthlyTrends = await dbQuery(`
      SELECT 
        DATE_FORMAT(created_at, '%Y-%m') as month,
        COUNT(*) as ticket_count,
        SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) as closed_count
      FROM tickets t
      ${ticketFilter}
      AND created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      ORDER BY month
    `, filterParams);

    // Get technician performance (for admins)
    let technicianPerformance = null;
    if (userRole === 'Company Admin') {
      technicianPerformance = await dbQuery(`
        SELECT 
          u.id, u.name,
          COUNT(t.id) as total_tickets,
          SUM(CASE WHEN t.status = 'closed' THEN 1 ELSE 0 END) as closed_tickets,
          AVG(CASE 
            WHEN t.status = 'closed' AND t.closed_at IS NOT NULL 
            THEN TIMESTAMPDIFF(HOUR, t.created_at, t.closed_at) 
            ELSE NULL 
          END) as avg_resolution_hours
        FROM users u
        LEFT JOIN tickets t ON u.id = t.technician_id AND t.company_id = ?
        WHERE u.company_id = ? AND u.role = 'Technician' AND u.status = 'active'
        GROUP BY u.id, u.name
        ORDER BY closed_tickets DESC
        LIMIT 10
      `, [companyId, companyId]);
    }

    res.json({
      success: true,
      data: {
        tickets: ticketStats,
        invoices: invoiceStats,
        recent_tickets: recentTickets.rows,
        monthly_trends: monthlyTrends.rows,
        technician_performance: technicianPerformance?.rows || null
      }
    });

  } catch (error) {
    console.error('Dashboard analytics error:', error);
    res.status(500).json({
      error: 'Failed to fetch dashboard analytics',
      error_ar: 'فشل في جلب تحليلات لوحة التحكم'
    });
  }
});

/**
 * Get ticket reports
 * GET /api/v1/reports/tickets
 */
router.get('/tickets', [
  requirePermission('view_reports'),
  requireCompanyAccess,
  query('start_date').optional().isISO8601().withMessage('Start date must be valid ISO date'),
  query('end_date').optional().isISO8601().withMessage('End date must be valid ISO date'),
  query('status').optional().isIn(['open', 'in_progress', 'on_hold', 'closed']).withMessage('Invalid status'),
  query('priority').optional().isIn(['low', 'medium', 'high', 'urgent']).withMessage('Invalid priority'),
  query('technician_id').optional().isInt().withMessage('Technician ID must be integer'),
  query('client_id').optional().isInt().withMessage('Client ID must be integer')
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
    const userRole = req.user.role;
    const { start_date, end_date, status, priority, technician_id, client_id } = req.query;

    // Build filters
    let whereConditions = ['t.company_id = ?'];
    let queryParams = [companyId];

    // Role-based access control
    if (userRole === 'Client') {
      whereConditions.push('t.client_id = ?');
      queryParams.push(req.user.id);
    } else if (userRole === 'Technician') {
      whereConditions.push('t.technician_id = ?');
      queryParams.push(req.user.id);
    }

    // Date filters
    if (start_date) {
      whereConditions.push('t.created_at >= ?');
      queryParams.push(start_date);
    }
    if (end_date) {
      whereConditions.push('t.created_at <= ?');
      queryParams.push(end_date + ' 23:59:59');
    }

    // Status filter
    if (status) {
      whereConditions.push('t.status = ?');
      queryParams.push(status);
    }

    // Priority filter
    if (priority) {
      whereConditions.push('t.priority = ?');
      queryParams.push(priority);
    }

    // Technician filter (only for admins)
    if (technician_id && userRole === 'Company Admin') {
      whereConditions.push('t.technician_id = ?');
      queryParams.push(technician_id);
    }

    // Client filter (only for admins)
    if (client_id && userRole === 'Company Admin') {
      whereConditions.push('t.client_id = ?');
      queryParams.push(client_id);
    }

    const whereClause = whereConditions.join(' AND ');

    // Get ticket summary
    const summary = await queryOne(`
      SELECT 
        COUNT(*) as total_tickets,
        SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) as open_tickets,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_tickets,
        SUM(CASE WHEN status = 'on_hold' THEN 1 ELSE 0 END) as on_hold_tickets,
        SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) as closed_tickets,
        AVG(CASE 
          WHEN status = 'closed' AND closed_at IS NOT NULL 
          THEN TIMESTAMPDIFF(HOUR, created_at, closed_at) 
          ELSE NULL 
        END) as avg_resolution_hours
      FROM tickets t
      WHERE ${whereClause}
    `, queryParams);

    // Get tickets by priority
    const priorityBreakdown = await dbQuery(`
      SELECT 
        priority,
        COUNT(*) as count,
        SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) as closed_count
      FROM tickets t
      WHERE ${whereClause}
      GROUP BY priority
      ORDER BY FIELD(priority, 'urgent', 'high', 'medium', 'low')
    `, queryParams);

    // Get tickets by status over time
    const statusTrends = await dbQuery(`
      SELECT 
        DATE(created_at) as date,
        status,
        COUNT(*) as count
      FROM tickets t
      WHERE ${whereClause}
      GROUP BY DATE(created_at), status
      ORDER BY date DESC
      LIMIT 30
    `, queryParams);

    // Get top clients by ticket count (for admins)
    let topClients = null;
    if (userRole === 'Company Admin') {
      topClients = await dbQuery(`
        SELECT 
          c.id, c.name, c.email,
          COUNT(t.id) as ticket_count,
          SUM(CASE WHEN t.status = 'closed' THEN 1 ELSE 0 END) as closed_tickets
        FROM users c
        LEFT JOIN tickets t ON c.id = t.client_id AND ${whereClause.replace('t.company_id', 't.company_id')}
        WHERE c.company_id = ? AND c.role = 'Client' AND c.status = 'active'
        GROUP BY c.id, c.name, c.email
        HAVING ticket_count > 0
        ORDER BY ticket_count DESC
        LIMIT 10
      `, [companyId, ...queryParams.slice(1)]);
    }

    res.json({
      success: true,
      data: {
        summary,
        priority_breakdown: priorityBreakdown.rows,
        status_trends: statusTrends.rows,
        top_clients: topClients?.rows || null
      }
    });

  } catch (error) {
    console.error('Ticket reports error:', error);
    res.status(500).json({
      error: 'Failed to generate ticket reports',
      error_ar: 'فشل في إنشاء تقارير التذاكر'
    });
  }
});

/**
 * Get billing reports
 * GET /api/v1/reports/billing
 */
router.get('/billing', [
  requirePermission('view_billing'),
  requireCompanyAccess,
  query('start_date').optional().isISO8601().withMessage('Start date must be valid ISO date'),
  query('end_date').optional().isISO8601().withMessage('End date must be valid ISO date'),
  query('client_id').optional().isInt().withMessage('Client ID must be integer')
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
    const userRole = req.user.role;
    const { start_date, end_date, client_id } = req.query;

    // Build filters
    let whereConditions = ['i.company_id = ?'];
    let queryParams = [companyId];

    // Role-based access control
    if (userRole === 'Client') {
      whereConditions.push('i.client_id = ?');
      queryParams.push(req.user.id);
    }

    // Date filters
    if (start_date) {
      whereConditions.push('i.created_at >= ?');
      queryParams.push(start_date);
    }
    if (end_date) {
      whereConditions.push('i.created_at <= ?');
      queryParams.push(end_date + ' 23:59:59');
    }

    // Client filter (only for admins)
    if (client_id && userRole === 'Company Admin') {
      whereConditions.push('i.client_id = ?');
      queryParams.push(client_id);
    }

    const whereClause = whereConditions.join(' AND ');

    // Get billing summary
    const summary = await queryOne(`
      SELECT 
        COUNT(*) as total_invoices,
        SUM(total_amount) as total_revenue,
        SUM(CASE WHEN status = 'paid' THEN total_amount ELSE 0 END) as paid_amount,
        SUM(CASE WHEN status = 'unpaid' THEN total_amount ELSE 0 END) as unpaid_amount,
        SUM(CASE WHEN status = 'partially_paid' THEN total_amount ELSE 0 END) as partially_paid_amount,
        AVG(total_amount) as avg_invoice_amount
      FROM invoices i
      WHERE ${whereClause}
    `, queryParams);

    // Get revenue trends (monthly)
    const revenueTrends = await dbQuery(`
      SELECT 
        DATE_FORMAT(created_at, '%Y-%m') as month,
        COUNT(*) as invoice_count,
        SUM(total_amount) as total_revenue,
        SUM(CASE WHEN status = 'paid' THEN total_amount ELSE 0 END) as paid_revenue
      FROM invoices i
      WHERE ${whereClause}
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      ORDER BY month DESC
      LIMIT 12
    `, queryParams);

    // Get payment method breakdown
    const paymentMethods = await dbQuery(`
      SELECT 
        payment_method,
        COUNT(*) as payment_count,
        SUM(amount) as total_amount
      FROM client_payments cp
      JOIN invoices i ON cp.invoice_id = i.id
      WHERE i.company_id = ? ${client_id && userRole === 'Company Admin' ? 'AND i.client_id = ?' : ''}
      ${start_date ? 'AND cp.created_at >= ?' : ''}
      ${end_date ? 'AND cp.created_at <= ?' : ''}
      GROUP BY payment_method
      ORDER BY total_amount DESC
    `, [
      companyId,
      ...(client_id && userRole === 'Company Admin' ? [client_id] : []),
      ...(start_date ? [start_date] : []),
      ...(end_date ? [end_date + ' 23:59:59'] : [])
    ]);

    // Get top clients by revenue (for admins)
    let topClients = null;
    if (userRole === 'Company Admin') {
      topClients = await dbQuery(`
        SELECT 
          c.id, c.name, c.email,
          COUNT(i.id) as invoice_count,
          SUM(i.total_amount) as total_revenue,
          SUM(CASE WHEN i.status = 'paid' THEN i.total_amount ELSE 0 END) as paid_amount,
          SUM(CASE WHEN i.status = 'unpaid' THEN i.total_amount ELSE 0 END) as outstanding_amount
        FROM users c
        LEFT JOIN invoices i ON c.id = i.client_id AND ${whereClause.replace('i.company_id', 'i.company_id')}
        WHERE c.company_id = ? AND c.role = 'Client' AND c.status = 'active'
        GROUP BY c.id, c.name, c.email
        HAVING total_revenue > 0
        ORDER BY total_revenue DESC
        LIMIT 10
      `, [companyId, ...queryParams.slice(1)]);
    }

    // Get overdue invoices
    const overdueInvoices = await dbQuery(`
      SELECT 
        i.id, i.invoice_number, i.total_amount, i.due_date,
        c.name as client_name,
        DATEDIFF(NOW(), i.due_date) as days_overdue
      FROM invoices i
      JOIN users c ON i.client_id = c.id
      WHERE ${whereClause}
      AND i.status IN ('unpaid', 'partially_paid')
      AND i.due_date < NOW()
      ORDER BY days_overdue DESC
      LIMIT 20
    `, queryParams);

    res.json({
      success: true,
      data: {
        summary,
        revenue_trends: revenueTrends.rows,
        payment_methods: paymentMethods.rows,
        top_clients: topClients?.rows || null,
        overdue_invoices: overdueInvoices.rows
      }
    });

  } catch (error) {
    console.error('Billing reports error:', error);
    res.status(500).json({
      error: 'Failed to generate billing reports',
      error_ar: 'فشل في إنشاء تقارير الفواتير'
    });
  }
});

/**
 * Get technician performance report
 * GET /api/v1/reports/technicians
 */
router.get('/technicians', [
  requirePermission('manage_users'),
  requireCompanyAccess,
  query('start_date').optional().isISO8601().withMessage('Start date must be valid ISO date'),
  query('end_date').optional().isISO8601().withMessage('End date must be valid ISO date'),
  query('technician_id').optional().isInt().withMessage('Technician ID must be integer')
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
    const { start_date, end_date, technician_id } = req.query;

    // Build filters
    let whereConditions = ['t.company_id = ?'];
    let queryParams = [companyId];

    // Date filters
    if (start_date) {
      whereConditions.push('t.created_at >= ?');
      queryParams.push(start_date);
    }
    if (end_date) {
      whereConditions.push('t.created_at <= ?');
      queryParams.push(end_date + ' 23:59:59');
    }

    // Technician filter
    if (technician_id) {
      whereConditions.push('t.technician_id = ?');
      queryParams.push(technician_id);
    }

    const whereClause = whereConditions.join(' AND ');

    // Get technician performance
    const performance = await dbQuery(`
      SELECT 
        u.id, u.name, u.email,
        COUNT(t.id) as total_tickets,
        SUM(CASE WHEN t.status = 'closed' THEN 1 ELSE 0 END) as closed_tickets,
        SUM(CASE WHEN t.status = 'in_progress' THEN 1 ELSE 0 END) as active_tickets,
        AVG(CASE 
          WHEN t.status = 'closed' AND t.closed_at IS NOT NULL 
          THEN TIMESTAMPDIFF(HOUR, t.created_at, t.closed_at) 
          ELSE NULL 
        END) as avg_resolution_hours,
        SUM(CASE WHEN t.priority = 'urgent' AND t.status = 'closed' THEN 1 ELSE 0 END) as urgent_resolved,
        SUM(CASE WHEN t.priority = 'high' AND t.status = 'closed' THEN 1 ELSE 0 END) as high_resolved,
        (SELECT SUM(time_spent) FROM ticket_updates tu WHERE tu.ticket_id = t.id AND tu.user_id = u.id) as total_time_spent
      FROM users u
      LEFT JOIN tickets t ON u.id = t.technician_id AND ${whereClause}
      WHERE u.company_id = ? AND u.role = 'Technician' AND u.status = 'active'
      GROUP BY u.id, u.name, u.email
      ORDER BY closed_tickets DESC
    `, [...queryParams, companyId]);

    // Get technician workload distribution
    const workloadDistribution = await dbQuery(`
      SELECT 
        u.name as technician_name,
        COUNT(CASE WHEN t.status = 'open' THEN 1 END) as open_tickets,
        COUNT(CASE WHEN t.status = 'in_progress' THEN 1 END) as in_progress_tickets,
        COUNT(CASE WHEN t.status = 'on_hold' THEN 1 END) as on_hold_tickets
      FROM users u
      LEFT JOIN tickets t ON u.id = t.technician_id AND t.company_id = ?
      WHERE u.company_id = ? AND u.role = 'Technician' AND u.status = 'active'
      GROUP BY u.id, u.name
      ORDER BY (open_tickets + in_progress_tickets + on_hold_tickets) DESC
    `, [companyId, companyId]);

    // Get resolution time trends
    const resolutionTrends = await dbQuery(`
      SELECT 
        DATE(t.closed_at) as date,
        AVG(TIMESTAMPDIFF(HOUR, t.created_at, t.closed_at)) as avg_resolution_hours,
        COUNT(*) as tickets_closed
      FROM tickets t
      WHERE ${whereClause}
      AND t.status = 'closed' 
      AND t.closed_at IS NOT NULL
      GROUP BY DATE(t.closed_at)
      ORDER BY date DESC
      LIMIT 30
    `, queryParams);

    res.json({
      success: true,
      data: {
        performance: performance.rows,
        workload_distribution: workloadDistribution.rows,
        resolution_trends: resolutionTrends.rows
      }
    });

  } catch (error) {
    console.error('Technician performance report error:', error);
    res.status(500).json({
      error: 'Failed to generate technician performance report',
      error_ar: 'فشل في إنشاء تقرير أداء الفنيين'
    });
  }
});

/**
 * Export report data as CSV
 * GET /api/v1/reports/export/:type
 */
router.get('/export/:type', [
  requirePermission('view_reports'),
  requireCompanyAccess,
  param('type').isIn(['tickets', 'billing', 'technicians']).withMessage('Invalid report type'),
  query('start_date').optional().isISO8601().withMessage('Start date must be valid ISO date'),
  query('end_date').optional().isISO8601().withMessage('End date must be valid ISO date')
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

    const { type } = req.params;
    const companyId = req.user.company_id;
    const userRole = req.user.role;
    const { start_date, end_date } = req.query;

    let data = [];
    let filename = '';
    let headers = [];

    if (type === 'tickets') {
      // Build filters for tickets
      let whereConditions = ['t.company_id = ?'];
      let queryParams = [companyId];

      if (userRole === 'Client') {
        whereConditions.push('t.client_id = ?');
        queryParams.push(req.user.id);
      } else if (userRole === 'Technician') {
        whereConditions.push('t.technician_id = ?');
        queryParams.push(req.user.id);
      }

      if (start_date) {
        whereConditions.push('t.created_at >= ?');
        queryParams.push(start_date);
      }
      if (end_date) {
        whereConditions.push('t.created_at <= ?');
        queryParams.push(end_date + ' 23:59:59');
      }

      const tickets = await dbQuery(`
        SELECT 
          t.ticket_number, t.title, t.status, t.priority,
          t.created_at, t.updated_at, t.closed_at,
          c.name as client_name, c.email as client_email,
          u.name as technician_name,
          CASE 
            WHEN t.status = 'closed' AND t.closed_at IS NOT NULL 
            THEN TIMESTAMPDIFF(HOUR, t.created_at, t.closed_at) 
            ELSE NULL 
          END as resolution_hours
        FROM tickets t
        LEFT JOIN users c ON t.client_id = c.id
        LEFT JOIN users u ON t.technician_id = u.id
        WHERE ${whereConditions.join(' AND ')}
        ORDER BY t.created_at DESC
      `, queryParams);

      data = tickets.rows;
      headers = ['Ticket Number', 'Title', 'Status', 'Priority', 'Client', 'Technician', 'Created', 'Updated', 'Closed', 'Resolution Hours'];
      filename = `tickets_report_${new Date().toISOString().split('T')[0]}.csv`;
    }

    // Convert data to CSV format
    const csvContent = [
      headers.join(','),
      ...data.map(row => Object.values(row).map(value => 
        typeof value === 'string' && value.includes(',') ? `"${value}"` : value
      ).join(','))
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvContent);

  } catch (error) {
    console.error('Export report error:', error);
    res.status(500).json({
      error: 'Failed to export report',
      error_ar: 'فشل في تصدير التقرير'
    });
  }
});

module.exports = router;