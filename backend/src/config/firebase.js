const admin = require('firebase-admin');
const path = require('path');

let firebaseApp = null;

/**
 * Initialize Firebase Admin SDK
 */
const initializeFirebase = async () => {
  try {
    if (firebaseApp) {
      console.log('🔥 Firebase already initialized');
      return firebaseApp;
    }

    // Check if Firebase is configured
    if (!process.env.FIREBASE_PROJECT_ID) {
      console.log('⚠️ Firebase not configured - skipping initialization');
      return null;
    }

    let serviceAccount;
    
    // Try to load service account from file or environment
    if (process.env.FIREBASE_SERVICE_ACCOUNT_PATH) {
      const serviceAccountPath = path.resolve(process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
      serviceAccount = require(serviceAccountPath);
    } else if (process.env.FIREBASE_SERVICE_ACCOUNT_KEY) {
      serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY);
    } else {
      throw new Error('Firebase service account not configured');
    }

    // Initialize Firebase Admin
    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: process.env.FIREBASE_PROJECT_ID,
      databaseURL: process.env.FIREBASE_DATABASE_URL,
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET
    });

    console.log('🔥 Firebase Admin SDK initialized successfully');
    return firebaseApp;

  } catch (error) {
    console.error('❌ Firebase initialization failed:', error);
    throw error;
  }
};

/**
 * Send push notification to a single device
 */
const sendNotificationToDevice = async (fcmToken, notification, data = {}) => {
  try {
    if (!firebaseApp) {
      throw new Error('Firebase not initialized');
    }

    const message = {
      token: fcmToken,
      notification: {
        title: notification.title,
        body: notification.body,
        ...(notification.imageUrl && { imageUrl: notification.imageUrl })
      },
      data: {
        ...data,
        click_action: data.click_action || 'FLUTTER_NOTIFICATION_CLICK'
      },
      android: {
        notification: {
          channelId: 'default',
          priority: 'high',
          defaultSound: true,
          defaultVibrateTimings: true
        }
      },
      apns: {
        payload: {
          aps: {
            alert: {
              title: notification.title,
              body: notification.body
            },
            sound: 'default',
            badge: 1
          }
        }
      }
    };

    const response = await admin.messaging().send(message);
    console.log('📱 Push notification sent successfully:', response);
    return response;

  } catch (error) {
    console.error('❌ Failed to send push notification:', error);
    throw error;
  }
};

/**
 * Send push notification to multiple devices
 */
const sendNotificationToDevices = async (fcmTokens, notification, data = {}) => {
  try {
    if (!firebaseApp) {
      throw new Error('Firebase not initialized');
    }

    if (!fcmTokens || fcmTokens.length === 0) {
      console.log('⚠️ No FCM tokens provided');
      return { successCount: 0, failureCount: 0 };
    }

    const message = {
      notification: {
        title: notification.title,
        body: notification.body,
        ...(notification.imageUrl && { imageUrl: notification.imageUrl })
      },
      data: {
        ...data,
        click_action: data.click_action || 'FLUTTER_NOTIFICATION_CLICK'
      },
      android: {
        notification: {
          channelId: 'default',
          priority: 'high',
          defaultSound: true,
          defaultVibrateTimings: true
        }
      },
      apns: {
        payload: {
          aps: {
            alert: {
              title: notification.title,
              body: notification.body
            },
            sound: 'default',
            badge: 1
          }
        }
      },
      tokens: fcmTokens
    };

    const response = await admin.messaging().sendMulticast(message);
    console.log(`📱 Push notifications sent: ${response.successCount} successful, ${response.failureCount} failed`);
    
    // Log failed tokens for cleanup
    if (response.failureCount > 0) {
      const failedTokens = [];
      response.responses.forEach((resp, idx) => {
        if (!resp.success) {
          failedTokens.push(fcmTokens[idx]);
          console.error(`Failed to send to token ${fcmTokens[idx]}:`, resp.error);
        }
      });
      
      // You might want to clean up invalid tokens from your database here
      console.log('❌ Failed tokens:', failedTokens);
    }

    return {
      successCount: response.successCount,
      failureCount: response.failureCount,
      responses: response.responses
    };

  } catch (error) {
    console.error('❌ Failed to send push notifications:', error);
    throw error;
  }
};

/**
 * Send notification to topic
 */
const sendNotificationToTopic = async (topic, notification, data = {}) => {
  try {
    if (!firebaseApp) {
      throw new Error('Firebase not initialized');
    }

    const message = {
      topic: topic,
      notification: {
        title: notification.title,
        body: notification.body,
        ...(notification.imageUrl && { imageUrl: notification.imageUrl })
      },
      data: {
        ...data,
        click_action: data.click_action || 'FLUTTER_NOTIFICATION_CLICK'
      },
      android: {
        notification: {
          channelId: 'default',
          priority: 'high',
          defaultSound: true,
          defaultVibrateTimings: true
        }
      },
      apns: {
        payload: {
          aps: {
            alert: {
              title: notification.title,
              body: notification.body
            },
            sound: 'default',
            badge: 1
          }
        }
      }
    };

    const response = await admin.messaging().send(message);
    console.log('📱 Topic notification sent successfully:', response);
    return response;

  } catch (error) {
    console.error('❌ Failed to send topic notification:', error);
    throw error;
  }
};

/**
 * Subscribe device to topic
 */
const subscribeToTopic = async (fcmTokens, topic) => {
  try {
    if (!firebaseApp) {
      throw new Error('Firebase not initialized');
    }

    const response = await admin.messaging().subscribeToTopic(fcmTokens, topic);
    console.log(`📱 Subscribed ${response.successCount} devices to topic ${topic}`);
    return response;

  } catch (error) {
    console.error('❌ Failed to subscribe to topic:', error);
    throw error;
  }
};

/**
 * Unsubscribe device from topic
 */
const unsubscribeFromTopic = async (fcmTokens, topic) => {
  try {
    if (!firebaseApp) {
      throw new Error('Firebase not initialized');
    }

    const response = await admin.messaging().unsubscribeFromTopic(fcmTokens, topic);
    console.log(`📱 Unsubscribed ${response.successCount} devices from topic ${topic}`);
    return response;

  } catch (error) {
    console.error('❌ Failed to unsubscribe from topic:', error);
    throw error;
  }
};

/**
 * Verify FCM token
 */
const verifyFCMToken = async (fcmToken) => {
  try {
    if (!firebaseApp) {
      throw new Error('Firebase not initialized');
    }

    // Try to send a test message to verify token
    const message = {
      token: fcmToken,
      data: {
        test: 'true'
      },
      android: {
        priority: 'normal'
      },
      apns: {
        headers: {
          'apns-priority': '5'
        }
      }
    };

    await admin.messaging().send(message);
    return true;

  } catch (error) {
    console.error('❌ FCM token verification failed:', error);
    return false;
  }
};

/**
 * Get Firebase app instance
 */
const getFirebaseApp = () => {
  return firebaseApp;
};

/**
 * Close Firebase connection
 */
const closeFirebase = async () => {
  if (firebaseApp) {
    await firebaseApp.delete();
    firebaseApp = null;
    console.log('🔥 Firebase connection closed');
  }
};

module.exports = {
  initializeFirebase,
  sendNotificationToDevice,
  sendNotificationToDevices,
  sendNotificationToTopic,
  subscribeToTopic,
  unsubscribeFromTopic,
  verifyFCMToken,
  getFirebaseApp,
  closeFirebase
};