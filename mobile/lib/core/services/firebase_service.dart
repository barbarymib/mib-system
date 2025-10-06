import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'dart:convert';
import 'dart:io';
import '../models/notification.dart';
import '../config/app_config.dart';
import '../config/firebase_options.dart';
import 'notification_service.dart';
import 'storage_service.dart';
import 'api_service.dart';

class FirebaseService {
  static final FirebaseService _instance = FirebaseService._internal();
  factory FirebaseService() => _instance;
  FirebaseService._internal();

  final FirebaseMessaging _messaging = FirebaseMessaging.instance;
  final NotificationService _notificationService = NotificationService();
  final StorageService _storageService = StorageService();
  final ApiService _apiService = ApiService();

  bool _isInitialized = false;
  String? _fcmToken;
  String? _currentUserId;
  String? _currentCompanyId;

  // Initialize Firebase services
  Future<void> initialize() async {
    if (_isInitialized) return;

    try {
      // Initialize Firebase Core
      await Firebase.initializeApp(
        options: DefaultFirebaseOptions.currentPlatform,
      );

      // Initialize Firebase Messaging
      await _initializeMessaging();

      // Set up message handlers
      _setupMessageHandlers();

      _isInitialized = true;
      print('Firebase service initialized successfully');
    } catch (e) {
      print('Error initializing Firebase service: $e');
      rethrow;
    }
  }

  // Initialize Firebase Messaging
  Future<void> _initializeMessaging() async {
    // Request permission for notifications
    final settings = await _messaging.requestPermission(
      alert: true,
      badge: true,
      sound: true,
      provisional: false,
      announcement: false,
      carPlay: false,
      criticalAlert: false,
    );

    if (settings.authorizationStatus == AuthorizationStatus.authorized) {
      print('User granted permission for notifications');
    } else if (settings.authorizationStatus == AuthorizationStatus.provisional) {
      print('User granted provisional permission for notifications');
    } else {
      print('User declined or has not accepted permission for notifications');
    }

    // Get FCM token
    await _getFCMToken();

    // Listen for token refresh
    _messaging.onTokenRefresh.listen(_onTokenRefresh);
  }

  // Set up message handlers
  void _setupMessageHandlers() {
    // Handle foreground messages
    FirebaseMessaging.onMessage.listen(_handleForegroundMessage);

    // Handle background messages
    FirebaseMessaging.onBackgroundMessage(_handleBackgroundMessage);

    // Handle notification taps when app is in background/terminated
    FirebaseMessaging.onMessageOpenedApp.listen(_handleNotificationTap);

    // Handle notification tap when app is terminated
    _handleInitialMessage();
  }

  // Get FCM token
  Future<void> _getFCMToken() async {
    try {
      _fcmToken = await _messaging.getToken();
      print('FCM Token: $_fcmToken');
      
      // Send token to server
      if (_fcmToken != null) {
        await _sendTokenToServer(_fcmToken!);
      }
    } catch (e) {
      print('Error getting FCM token: $e');
    }
  }

  // Handle token refresh
  void _onTokenRefresh(String token) async {
    _fcmToken = token;
    print('FCM Token refreshed: $token');
    
    // Send updated token to server
    await _sendTokenToServer(token);
  }

  // Send token to server
  Future<void> _sendTokenToServer(String token) async {
    try {
      await _apiService.updateFCMToken(token);
      print('FCM token sent to server successfully');
    } catch (e) {
      print('Error sending FCM token to server: $e');
    }
  }

  // Handle foreground messages
  void _handleForegroundMessage(RemoteMessage message) async {
    print('Received foreground message: ${message.messageId}');
    
    try {
      final notification = _createNotificationFromMessage(message);
      
      // Save notification to local storage
      await _storageService.saveNotification(notification);
      
      // Show local notification
      await _notificationService.showLocalNotification(
        title: notification.title,
        body: notification.body,
        category: notification.category,
        priority: notification.priority,
        payload: jsonEncode(notification.toJson()),
      );
      
      // Update badge count
      await _updateBadgeCount();
      
      print('Foreground message handled successfully');
    } catch (e) {
      print('Error handling foreground message: $e');
    }
  }

  // Handle background messages (static method required)
  static Future<void> _handleBackgroundMessage(RemoteMessage message) async {
    print('Received background message: ${message.messageId}');
    
    try {
      // Initialize Firebase if not already initialized
      if (Firebase.apps.isEmpty) {
        await Firebase.initializeApp(
          options: DefaultFirebaseOptions.currentPlatform,
        );
      }
      
      // Initialize storage service for background processing
      final storageService = StorageService();
      await storageService.initialize();
      
      final notification = _createNotificationFromMessageStatic(message);
      
      // Save notification to local storage
      await storageService.saveNotification(notification);
      
      print('Background message handled successfully');
    } catch (e) {
      print('Error handling background message: $e');
    }
  }

  // Handle notification tap
  void _handleNotificationTap(RemoteMessage message) async {
    print('Notification tapped: ${message.messageId}');
    
    try {
      final notification = _createNotificationFromMessage(message);
      
      // Mark as read
      await _storageService.markNotificationAsRead(notification.id);
      
      // Handle navigation based on action URL
      await _handleNotificationAction(notification);
      
      print('Notification tap handled successfully');
    } catch (e) {
      print('Error handling notification tap: $e');
    }
  }

  // Handle initial message when app is opened from terminated state
  void _handleInitialMessage() async {
    try {
      final initialMessage = await _messaging.getInitialMessage();
      if (initialMessage != null) {
        _handleNotificationTap(initialMessage);
      }
    } catch (e) {
      print('Error handling initial message: $e');
    }
  }

  // Handle notification action (navigation, etc.)
  Future<void> _handleNotificationAction(AppNotification notification) async {
    if (notification.actionUrl != null) {
      // TODO: Implement navigation based on action URL
      print('Navigating to: ${notification.actionUrl}');
    }
  }

  // Create notification from RemoteMessage
  AppNotification _createNotificationFromMessage(RemoteMessage message) {
    return _createNotificationFromMessageStatic(message);
  }

  // Static version for background processing
  static AppNotification _createNotificationFromMessageStatic(RemoteMessage message) {
    final data = message.data;
    final now = DateTime.now();
    
    return AppNotification(
      id: message.messageId ?? now.millisecondsSinceEpoch.toString(),
      title: message.notification?.title ?? data['title'] ?? '',
      body: message.notification?.body ?? data['body'] ?? '',
      type: data['type'] ?? 'info',
      category: data['category'] ?? 'general',
      priority: data['priority'] ?? 'normal',
      userId: data['user_id'],
      companyId: data['company_id'],
      data: Map<String, dynamic>.from(data),
      actionUrl: data['action_url'],
      actionType: data['action_type'],
      imageUrl: message.notification?.android?.imageUrl ?? data['image_url'],
      icon: message.notification?.android?.smallIcon ?? data['icon_url'],
      sound: data['sound'],
      badgeCount: int.tryParse(data['badge_count'] ?? '0'),
      createdAt: now,
      updatedAt: now,
      isRead: false,
      isArchived: false,
    );
  }

  // Subscribe to topics
  Future<void> subscribeToTopics() async {
    try {
      final topics = [
        AppConfig.firebaseTopicAll,
        AppConfig.firebaseTopicTickets,
        AppConfig.firebaseTopicInvoices,
        AppConfig.firebaseTopicSystem,
      ];

      for (final topic in topics) {
        await _messaging.subscribeToTopic(topic);
        print('Subscribed to topic: $topic');
      }
    } catch (e) {
      print('Error subscribing to topics: $e');
    }
  }

  // Subscribe to user-specific topic
  Future<void> subscribeToUserTopic(String userId) async {
    try {
      _currentUserId = userId;
      await _messaging.subscribeToTopic('user_$userId');
      print('Subscribed to user topic: user_$userId');
    } catch (e) {
      print('Error subscribing to user topic: $e');
    }
  }

  // Subscribe to company-specific topic
  Future<void> subscribeToCompanyTopic(String companyId) async {
    try {
      _currentCompanyId = companyId;
      await _messaging.subscribeToTopic('company_$companyId');
      print('Subscribed to company topic: company_$companyId');
    } catch (e) {
      print('Error subscribing to company topic: $e');
    }
  }

  // Unsubscribe from user-specific topic
  Future<void> unsubscribeFromUserTopic(String userId) async {
    try {
      await _messaging.unsubscribeFromTopic('user_$userId');
      print('Unsubscribed from user topic: user_$userId');
    } catch (e) {
      print('Error unsubscribing from user topic: $e');
    }
  }

  // Unsubscribe from company-specific topic
  Future<void> unsubscribeFromCompanyTopic(String companyId) async {
    try {
      await _messaging.unsubscribeFromTopic('company_$companyId');
      print('Unsubscribed from company topic: company_$companyId');
    } catch (e) {
      print('Error unsubscribing from company topic: $e');
    }
  }

  // Update badge count
  Future<void> _updateBadgeCount() async {
    try {
      final unreadCount = _storageService.getUnreadNotificationsCount();
      await _notificationService.updateBadgeCount(unreadCount);
    } catch (e) {
      print('Error updating badge count: $e');
    }
  }

  // Send test notification
  Future<void> sendTestNotification() async {
    try {
      await _notificationService.showLocalNotification(
        title: 'Test Notification',
        body: 'This is a test notification from Firebase service',
        category: 'system',
        priority: 'normal',
      );
    } catch (e) {
      print('Error sending test notification: $e');
    }
  }

  // Get current FCM token
  String? get fcmToken => _fcmToken;

  // Check if Firebase is initialized
  bool get isInitialized => _isInitialized;

  // Get notification settings
  Future<NotificationSettings> getNotificationSettings() async {
    return await _messaging.getNotificationSettings();
  }

  // Request permission
  Future<NotificationSettings> requestPermission() async {
    return await _messaging.requestPermission(
      alert: true,
      badge: true,
      sound: true,
      provisional: false,
    );
  }

  // Check if notifications are enabled
  Future<bool> areNotificationsEnabled() async {
    final settings = await getNotificationSettings();
    return settings.authorizationStatus == AuthorizationStatus.authorized;
  }

  // Cleanup
  void dispose() {
    // Clean up resources if needed
  }
}