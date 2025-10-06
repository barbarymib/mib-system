const { query, queryOne } = require('../config/database');
const { sendEmail } = require('./email');
const admin = require('firebase-admin');

// Initialize Firebase Admin if not already initialized
let firebaseInitialized = false;
if (!admin.apps.length) {
  try {
    // Only initialize if all required Firebase credentials are present
    if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_CLIENT_EMAIL) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        }),
      });
      firebaseInitialized = true;
      console.log('Firebase Admin initialized successfully');
    } else {
      console.warn('Firebase credentials not configured. Push notifications will be disabled.');
    }
  } catch (error) {
    console.error('Firebase initialization error:', error);
    console.warn('Push notifications will be disabled.');
  }
}

/**
 * Send notification to users
 * @param {Object} options - Notification options
 * @param {number} options.companyId - Company ID
 * @param {string} options.type - Notification type
 * @param {string} options.title - Notification title
 * @param {string} options.title_ar - Notification title in Arabic
 * @param {string} options.message - Notification message
 * @param {string} options.message_ar - Notification message in Arabic
 * @param {Object} options.data - Additional data
 * @param {Array} options.userIds - Specific user IDs to notify
 * @param {Array} options.recipients - Role names to notify
 * @param {boolean} options.sendEmail - Send email notification (default: true)
 * @param {boolean} options.sendPush - Send push notification (default: true)
 */
async function sendNotification({
  companyId,
  type,
  title,
  title_ar,
  message,
  message_ar,
  data = {},
  userIds = [],
  recipients = [],
  sendEmail = true,
  sendPush = true
}) {
  try {
    let targetUsers = [];

    // Get users by IDs
    if (userIds.length > 0) {
      const users = await query(`
        SELECT u.*, s.email_notifications, s.push_notifications, s.language
        FROM users u
        LEFT JOIN settings s ON u.id = s.user_id
        WHERE u.id IN (${userIds.map(() => '?').join(',')}) AND u.status = 'active'
      `, userIds);
      targetUsers = users.rows;
    }

    // Get users by roles
    if (recipients.length > 0) {
      const roleUsers = await query(`
        SELECT u.*, s.email_notifications, s.push_notifications, s.language
        FROM users u
        JOIN roles r ON u.role_id = r.id
        LEFT JOIN settings s ON u.id = s.user_id
        WHERE r.name IN (${recipients.map(() => '?').join(',')}) 
        AND u.company_id = ? AND u.status = 'active'
      `, [...recipients, companyId]);
      
      // Merge with existing users, avoiding duplicates
      const existingIds = targetUsers.map(u => u.id);
      const newUsers = roleUsers.rows.filter(u => !existingIds.includes(u.id));
      targetUsers = [...targetUsers, ...newUsers];
    }

    if (targetUsers.length === 0) {
      console.log('No users to notify');
      return;
    }

    // Store notifications in database
    for (const user of targetUsers) {
      await query(`
        INSERT INTO notifications (
          company_id, user_id, type, title, title_ar, 
          message, message_ar, data, is_read
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, false)
      `, [
        companyId,
        user.id,
        type,
        title,
        title_ar || null,
        message,
        message_ar || null,
        JSON.stringify(data)
      ]);
    }

    // Send email notifications
    if (sendEmail) {
      const emailUsers = targetUsers.filter(user => 
        user.email_notifications !== false && user.email
      );

      for (const user of emailUsers) {
        try {
          const userLanguage = user.language || 'en';
          const emailTitle = userLanguage === 'ar' && title_ar ? title_ar : title;
          const emailMessage = userLanguage === 'ar' && message_ar ? message_ar : message;

          await sendEmail({
            to: user.email,
            subject: emailTitle,
            template: 'notification',
            data: {
              title: emailTitle,
              message: emailMessage,
              user_name: userLanguage === 'ar' && user.first_name_ar 
                ? `${user.first_name_ar} ${user.last_name_ar || ''}`
                : `${user.first_name} ${user.last_name || ''}`,
              notification_data: data
            }
          });
        } catch (emailError) {
          console.error(`Failed to send email to ${user.email}:`, emailError);
        }
      }
    }

    // Send push notifications
    if (sendPush && admin.apps.length > 0) {
      const pushUsers = targetUsers.filter(user => 
        user.push_notifications !== false && user.fcm_token
      );

      for (const user of pushUsers) {
        try {
          const userLanguage = user.language || 'en';
          const pushTitle = userLanguage === 'ar' && title_ar ? title_ar : title;
          const pushMessage = userLanguage === 'ar' && message_ar ? message_ar : message;

          await admin.messaging().send({
            token: user.fcm_token,
            notification: {
              title: pushTitle,
              body: pushMessage
            },
            data: {
              type: type,
              ...Object.fromEntries(
                Object.entries(data).map(([key, value]) => [key, String(value)])
              )
            },
            android: {
              notification: {
                icon: 'ic_notification',
                color: '#2196F3',
                sound: 'default'
              }
            },
            apns: {
              payload: {
                aps: {
                  sound: 'default',
                  badge: await getUnreadNotificationCount(user.id)
                }
              }
            }
          });
        } catch (pushError) {
          console.error(`Failed to send push notification to user ${user.id}:`, pushError);
          
          // If token is invalid, remove it
          if (pushError.code === 'messaging/registration-token-not-registered') {
            await query('UPDATE users SET fcm_token = NULL WHERE id = ?', [user.id]);
          }
        }
      }
    }

    console.log(`Notification sent to ${targetUsers.length} users`);

  } catch (error) {
    console.error('Send notification error:', error);
    throw error;
  }
}

/**
 * Get unread notification count for a user
 * @param {number} userId - User ID
 * @returns {Promise<number>} Unread notification count
 */
async function getUnreadNotificationCount(userId) {
  try {
    const result = await queryOne(`
      SELECT COUNT(*) as count
      FROM notifications
      WHERE user_id = ? AND is_read = false
    `, [userId]);
    
    return result.count || 0;
  } catch (error) {
    console.error('Get unread count error:', error);
    return 0;
  }
}

/**
 * Mark notification as read
 * @param {number} notificationId - Notification ID
 * @param {number} userId - User ID
 */
async function markNotificationAsRead(notificationId, userId) {
  try {
    await query(`
      UPDATE notifications 
      SET is_read = true, read_at = NOW()
      WHERE id = ? AND user_id = ?
    `, [notificationId, userId]);
  } catch (error) {
    console.error('Mark notification as read error:', error);
    throw error;
  }
}

/**
 * Mark all notifications as read for a user
 * @param {number} userId - User ID
 */
async function markAllNotificationsAsRead(userId) {
  try {
    await query(`
      UPDATE notifications 
      SET is_read = true, read_at = NOW()
      WHERE user_id = ? AND is_read = false
    `, [userId]);
  } catch (error) {
    console.error('Mark all notifications as read error:', error);
    throw error;
  }
}

/**
 * Get notifications for a user
 * @param {number} userId - User ID
 * @param {Object} options - Query options
 * @param {number} options.page - Page number
 * @param {number} options.limit - Items per page
 * @param {boolean} options.unreadOnly - Get only unread notifications
 * @returns {Promise<Object>} Notifications and pagination info
 */
async function getUserNotifications(userId, { page = 1, limit = 20, unreadOnly = false } = {}) {
  try {
    const offset = (page - 1) * limit;
    let whereClause = 'WHERE user_id = ?';
    let queryParams = [userId];

    if (unreadOnly) {
      whereClause += ' AND is_read = false';
    }

    // Get total count
    const countResult = await queryOne(`
      SELECT COUNT(*) as total
      FROM notifications
      ${whereClause}
    `, queryParams);

    // Get notifications
    const notifications = await query(`
      SELECT *
      FROM notifications
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `, [...queryParams, limit, offset]);

    return {
      notifications: notifications.rows.map(notification => ({
        ...notification,
        data: notification.data ? JSON.parse(notification.data) : {}
      })),
      pagination: {
        page,
        limit,
        total: countResult.total,
        pages: Math.ceil(countResult.total / limit)
      }
    };

  } catch (error) {
    console.error('Get user notifications error:', error);
    throw error;
  }
}

/**
 * Delete old notifications (cleanup job)
 * @param {number} daysOld - Delete notifications older than this many days
 */
async function deleteOldNotifications(daysOld = 90) {
  try {
    const result = await query(`
      DELETE FROM notifications
      WHERE created_at < DATE_SUB(NOW(), INTERVAL ? DAY)
    `, [daysOld]);

    console.log(`Deleted ${result.rows.affectedRows} old notifications`);
    return result.rows.affectedRows;

  } catch (error) {
    console.error('Delete old notifications error:', error);
    throw error;
  }
}

/**
 * Send system-wide announcement
 * @param {Object} options - Announcement options
 * @param {number} options.companyId - Company ID (optional, for all companies if not provided)
 * @param {string} options.title - Announcement title
 * @param {string} options.title_ar - Announcement title in Arabic
 * @param {string} options.message - Announcement message
 * @param {string} options.message_ar - Announcement message in Arabic
 * @param {Array} options.targetRoles - Target roles (optional, all users if not provided)
 */
async function sendSystemAnnouncement({
  companyId,
  title,
  title_ar,
  message,
  message_ar,
  targetRoles = []
}) {
  try {
    let whereConditions = ["u.status = 'active'"];
    let queryParams = [];

    if (companyId) {
      whereConditions.push('u.company_id = ?');
      queryParams.push(companyId);
    }

    if (targetRoles.length > 0) {
      whereConditions.push(`r.name IN (${targetRoles.map(() => '?').join(',')})`);
      queryParams.push(...targetRoles);
    }

    const users = await query(`
      SELECT u.id, u.company_id
      FROM users u
      JOIN roles r ON u.role_id = r.id
      WHERE ${whereConditions.join(' AND ')}
    `, queryParams);

    // Group users by company
    const usersByCompany = users.rows.reduce((acc, user) => {
      if (!acc[user.company_id]) {
        acc[user.company_id] = [];
      }
      acc[user.company_id].push(user.id);
      return acc;
    }, {});

    // Send notifications for each company
    for (const [compId, userIds] of Object.entries(usersByCompany)) {
      await sendNotification({
        companyId: parseInt(compId),
        type: 'system_announcement',
        title,
        title_ar,
        message,
        message_ar,
        userIds,
        sendEmail: true,
        sendPush: true
      });
    }

    console.log(`System announcement sent to ${users.rows.length} users`);

  } catch (error) {
    console.error('Send system announcement error:', error);
    throw error;
  }
}

/**
 * Update user FCM token for push notifications
 * @param {number} userId - User ID
 * @param {string} fcmToken - FCM token
 */
async function updateUserFCMToken(userId, fcmToken) {
  try {
    await query(`
      UPDATE users 
      SET fcm_token = ?, updated_at = NOW()
      WHERE id = ?
    `, [fcmToken, userId]);
  } catch (error) {
    console.error('Update FCM token error:', error);
    throw error;
  }
}

/**
 * Send notification for specific events
 */
const NotificationEvents = {
  TICKET_CREATED: 'ticket_created',
  TICKET_UPDATED: 'ticket_updated',
  TICKET_ASSIGNED: 'ticket_assigned',
  TICKET_COMMENT: 'ticket_comment',
  INVOICE_CREATED: 'invoice_created',
  PAYMENT_RECEIVED: 'payment_received',
  PAYMENT_OVERDUE: 'payment_overdue',
  USER_CREATED: 'user_created',
  SYSTEM_ANNOUNCEMENT: 'system_announcement'
};

module.exports = {
  sendNotification,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getUserNotifications,
  deleteOldNotifications,
  sendSystemAnnouncement,
  updateUserFCMToken,
  NotificationEvents
};