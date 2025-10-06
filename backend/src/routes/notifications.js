const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const { 
  getUserNotifications, 
  markNotificationAsRead, 
  markAllNotificationsAsRead,
  getUnreadNotificationCount,
  updateUserFCMToken
} = require('../utils/notifications');
const { requireCompanyAccess } = require('../middleware/auth');

const router = express.Router();

/**
 * Get user notifications
 * GET /api/v1/notifications
 */
router.get('/', [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('unread_only').optional().isBoolean().withMessage('Unread only must be boolean')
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

    const { page = 1, limit = 20, unread_only = false } = req.query;
    const userId = req.user.id;

    const result = await getUserNotifications(userId, {
      page: parseInt(page),
      limit: parseInt(limit),
      unreadOnly: unread_only === 'true'
    });

    res.json({
      success: true,
      data: result.notifications,
      pagination: result.pagination,
      unread_count: await getUnreadNotificationCount(userId)
    });

  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({
      error: 'Failed to fetch notifications',
      error_ar: 'فشل في جلب الإشعارات'
    });
  }
});

/**
 * Get unread notification count
 * GET /api/v1/notifications/unread-count
 */
router.get('/unread-count', async (req, res) => {
  try {
    const userId = req.user.id;
    const count = await getUnreadNotificationCount(userId);

    res.json({
      success: true,
      data: { count }
    });

  } catch (error) {
    console.error('Get unread count error:', error);
    res.status(500).json({
      error: 'Failed to get unread count',
      error_ar: 'فشل في جلب عدد الإشعارات غير المقروءة'
    });
  }
});

/**
 * Mark notification as read
 * PUT /api/v1/notifications/:id/read
 */
router.put('/:id/read', [
  param('id').isInt().withMessage('Notification ID must be an integer')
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

    const notificationId = parseInt(req.params.id);
    const userId = req.user.id;

    await markNotificationAsRead(notificationId, userId);

    res.json({
      success: true,
      message: 'Notification marked as read',
      message_ar: 'تم تمييز الإشعار كمقروء'
    });

  } catch (error) {
    console.error('Mark notification as read error:', error);
    res.status(500).json({
      error: 'Failed to mark notification as read',
      error_ar: 'فشل في تمييز الإشعار كمقروء'
    });
  }
});

/**
 * Mark all notifications as read
 * PUT /api/v1/notifications/read-all
 */
router.put('/read-all', async (req, res) => {
  try {
    const userId = req.user.id;

    await markAllNotificationsAsRead(userId);

    res.json({
      success: true,
      message: 'All notifications marked as read',
      message_ar: 'تم تمييز جميع الإشعارات كمقروءة'
    });

  } catch (error) {
    console.error('Mark all notifications as read error:', error);
    res.status(500).json({
      error: 'Failed to mark all notifications as read',
      error_ar: 'فشل في تمييز جميع الإشعارات كمقروءة'
    });
  }
});

/**
 * Update FCM token for push notifications
 * PUT /api/v1/notifications/fcm-token
 */
router.put('/fcm-token', [
  body('fcm_token').notEmpty().withMessage('FCM token is required')
    .withMessage('FCM token is required / رمز FCM مطلوب')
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

    const { fcm_token } = req.body;
    const userId = req.user.id;

    await updateUserFCMToken(userId, fcm_token);

    res.json({
      success: true,
      message: 'FCM token updated successfully',
      message_ar: 'تم تحديث رمز FCM بنجاح'
    });

  } catch (error) {
    console.error('Update FCM token error:', error);
    res.status(500).json({
      error: 'Failed to update FCM token',
      error_ar: 'فشل في تحديث رمز FCM'
    });
  }
});

/**
 * Delete notification
 * DELETE /api/v1/notifications/:id
 */
router.delete('/:id', [
  param('id').isInt().withMessage('Notification ID must be an integer')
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

    const notificationId = parseInt(req.params.id);
    const userId = req.user.id;

    const { query } = require('../config/database');
    
    // Delete notification (only if it belongs to the user)
    const result = await query(`
      DELETE FROM notifications 
      WHERE id = ? AND user_id = ?
    `, [notificationId, userId]);

    if (result.rows.affectedRows === 0) {
      return res.status(404).json({
        error: 'Notification not found',
        error_ar: 'الإشعار غير موجود'
      });
    }

    res.json({
      success: true,
      message: 'Notification deleted successfully',
      message_ar: 'تم حذف الإشعار بنجاح'
    });

  } catch (error) {
    console.error('Delete notification error:', error);
    res.status(500).json({
      error: 'Failed to delete notification',
      error_ar: 'فشل في حذف الإشعار'
    });
  }
});

/**
 * Get notification preferences
 * GET /api/v1/notifications/preferences
 */
router.get('/preferences', async (req, res) => {
  try {
    const userId = req.user.id;
    const { queryOne } = require('../config/database');

    const preferences = await queryOne(`
      SELECT 
        email_notifications,
        push_notifications,
        notification_types
      FROM settings 
      WHERE user_id = ?
    `, [userId]);

    res.json({
      success: true,
      data: preferences || {
        email_notifications: true,
        push_notifications: true,
        notification_types: JSON.stringify([
          'ticket_created',
          'ticket_updated',
          'ticket_assigned',
          'invoice_created',
          'payment_received'
        ])
      }
    });

  } catch (error) {
    console.error('Get notification preferences error:', error);
    res.status(500).json({
      error: 'Failed to get notification preferences',
      error_ar: 'فشل في جلب تفضيلات الإشعارات'
    });
  }
});

/**
 * Update notification preferences
 * PUT /api/v1/notifications/preferences
 */
router.put('/preferences', [
  body('email_notifications').optional().isBoolean()
    .withMessage('Email notifications must be boolean'),
  body('push_notifications').optional().isBoolean()
    .withMessage('Push notifications must be boolean'),
  body('notification_types').optional().isArray()
    .withMessage('Notification types must be an array')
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
    const { email_notifications, push_notifications, notification_types } = req.body;
    const { query } = require('../config/database');

    // Update or insert preferences
    await query(`
      INSERT INTO settings (
        user_id, email_notifications, push_notifications, notification_types, updated_at
      ) VALUES (?, ?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE
        email_notifications = COALESCE(VALUES(email_notifications), email_notifications),
        push_notifications = COALESCE(VALUES(push_notifications), push_notifications),
        notification_types = COALESCE(VALUES(notification_types), notification_types),
        updated_at = NOW()
    `, [
      userId,
      email_notifications,
      push_notifications,
      notification_types ? JSON.stringify(notification_types) : null
    ]);

    res.json({
      success: true,
      message: 'Notification preferences updated successfully',
      message_ar: 'تم تحديث تفضيلات الإشعارات بنجاح'
    });

  } catch (error) {
    console.error('Update notification preferences error:', error);
    res.status(500).json({
      error: 'Failed to update notification preferences',
      error_ar: 'فشل في تحديث تفضيلات الإشعارات'
    });
  }
});

/**
 * @route POST /api/v1/notifications/send-test
 * @desc Send a test real-time notification
 * @access Private
 */
router.post('/send-test', [
  body('type').notEmpty().withMessage('Notification type is required'),
  body('targetType').isIn(['user', 'company', 'role', 'all']).withMessage('Invalid target type'),
  body('title').notEmpty().withMessage('Title is required'),
  body('message').notEmpty().withMessage('Message is required'),
  body('priority').optional().isIn(['high', 'medium', 'low']).withMessage('Invalid priority')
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

    const { type, targetType, targetId, title, message, priority = 'medium' } = req.body;
    const { user } = req;

    // Create notification object
    const notification = {
      id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type,
      title,
      message,
      priority,
      timestamp: new Date().toISOString(),
      data: {
        senderId: user.id,
        senderName: `${user.firstName} ${user.lastName}`,
        ...req.body.data
      }
    };

    // Send notification based on target type
    if (global.socketService) {
      switch (targetType) {
        case 'user':
          if (!targetId) {
            return res.status(400).json({
              error: 'targetId is required for user notifications',
              error_ar: 'معرف الهدف مطلوب لإشعارات المستخدم'
            });
          }
          global.socketService.sendToUser(targetId, notification);
          break;

        case 'company':
          const companyId = targetId || user.companyId;
          global.socketService.broadcastToCompany(companyId, notification);
          break;

        case 'role':
          if (!targetId) {
            return res.status(400).json({
              error: 'targetId (role name) is required for role notifications',
              error_ar: 'معرف الهدف (اسم الدور) مطلوب لإشعارات الدور'
            });
          }
          global.socketService.broadcastToRole(targetId, notification);
          break;

        case 'all':
          global.socketService.broadcastToAll(notification);
          break;
      }

      res.json({
        success: true,
        message: 'Notification sent successfully',
        message_ar: 'تم إرسال الإشعار بنجاح',
        notification
      });
    } else {
      res.status(500).json({
        error: 'Socket service not available',
        error_ar: 'خدمة المقبس غير متاحة'
      });
    }
  } catch (error) {
    console.error('Error sending test notification:', error);
    res.status(500).json({
      error: 'Internal server error',
      error_ar: 'خطأ في الخادم الداخلي'
    });
  }
});

/**
 * @route POST /api/v1/notifications/send-system-announcement
 * @desc Send system announcement
 * @access Private (Admin only)
 */
router.post('/send-system-announcement', [
  body('title').notEmpty().withMessage('Title is required'),
  body('message').notEmpty().withMessage('Message is required'),
  body('priority').optional().isIn(['high', 'medium', 'low']).withMessage('Invalid priority'),
  body('targetType').optional().isIn(['all', 'company', 'role']).withMessage('Invalid target type')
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

    const { title, message, priority = 'high', targetType = 'all', targetId } = req.body;
    const { user } = req;

    // Check if user has admin privileges
    if (!['super_admin', 'company_admin'].includes(user.role)) {
      return res.status(403).json({
        error: 'Insufficient permissions to send system announcements',
        error_ar: 'صلاحيات غير كافية لإرسال إعلانات النظام'
      });
    }

    const notification = {
      id: `announcement_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: 'system_announcement',
      title,
      message,
      priority,
      timestamp: new Date().toISOString(),
      data: {
        announcedBy: user.id,
        announcedByName: `${user.firstName} ${user.lastName}`,
        announcedByRole: user.role
      }
    };

    if (global.socketService) {
      switch (targetType) {
        case 'all':
          global.socketService.broadcastToAll(notification);
          break;
        case 'company':
          const companyId = targetId || user.companyId;
          global.socketService.broadcastToCompany(companyId, notification);
          break;
        case 'role':
          if (!targetId) {
            return res.status(400).json({
              error: 'targetId (role name) is required for role announcements',
              error_ar: 'معرف الهدف (اسم الدور) مطلوب لإعلانات الدور'
            });
          }
          global.socketService.broadcastToRole(targetId, notification);
          break;
      }

      res.json({
        success: true,
        message: 'System announcement sent successfully',
        message_ar: 'تم إرسال إعلان النظام بنجاح',
        notification
      });
    } else {
      res.status(500).json({
        error: 'Socket service not available',
        error_ar: 'خدمة المقبس غير متاحة'
      });
    }
  } catch (error) {
    console.error('Error sending system announcement:', error);
    res.status(500).json({
      error: 'Internal server error',
      error_ar: 'خطأ في الخادم الداخلي'
    });
  }
});

module.exports = router;