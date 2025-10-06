import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:permission_handler/permission_handler.dart';
import 'dart:convert';
import 'dart:io';
import '../models/notification.dart';
import '../config/app_config.dart';
import '../utils/app_constants.dart';
import 'storage_service.dart';

class NotificationService {
  static final NotificationService _instance = NotificationService._internal();
  factory NotificationService() => _instance;
  NotificationService._internal();

  final FirebaseMessaging _firebaseMessaging = FirebaseMessaging.instance;
  final FlutterLocalNotificationsPlugin _localNotifications = FlutterLocalNotificationsPlugin();
  final StorageService _storageService = StorageService();

  bool _isInitialized = false;
  String? _fcmToken;
  Function(AppNotification)? _onNotificationReceived;
  Function(AppNotification)? _onNotificationTapped;

  // Initialize notification service
  Future<void> initialize({
    Function(AppNotification)? onNotificationReceived,
    Function(AppNotification)? onNotificationTapped,
  }) async {
    if (_isInitialized) return;

    _onNotificationReceived = onNotificationReceived;
    _onNotificationTapped = onNotificationTapped;

    await _initializeLocalNotifications();
    await _initializeFirebaseMessaging();

    _isInitialized = true;
  }

  // Initialize local notifications
  Future<void> _initializeLocalNotifications() async {
    const androidSettings = AndroidInitializationSettings('@mipmap/ic_launcher');
    const iosSettings = DarwinInitializationSettings(
      requestAlertPermission: false,
      requestBadgePermission: false,
      requestSoundPermission: false,
    );

    const initSettings = InitializationSettings(
      android: androidSettings,
      iOS: iosSettings,
    );

    await _localNotifications.initialize(
      initSettings,
      onDidReceiveNotificationResponse: _onLocalNotificationTapped,
    );

    // Create notification channels for Android
    if (Platform.isAndroid) {
      await _createNotificationChannels();
    }
  }

  // Create notification channels for Android
  Future<void> _createNotificationChannels() async {
    const channels = [
      AndroidNotificationChannel(
        AppConstants.defaultNotificationChannelId,
        AppConstants.defaultNotificationChannelName,
        description: 'Default notifications',
        importance: Importance.high,
        enableVibration: true,
        playSound: true,
      ),
      AndroidNotificationChannel(
        AppConstants.ticketNotificationChannelId,
        AppConstants.ticketNotificationChannelName,
        description: 'Ticket related notifications',
        importance: Importance.high,
        enableVibration: true,
        playSound: true,
      ),
      AndroidNotificationChannel(
        AppConstants.invoiceNotificationChannelId,
        AppConstants.invoiceNotificationChannelName,
        description: 'Invoice and billing notifications',
        importance: Importance.high,
        enableVibration: true,
        playSound: true,
      ),
      AndroidNotificationChannel(
        AppConstants.systemNotificationChannelId,
        AppConstants.systemNotificationChannelName,
        description: 'System notifications',
        importance: Importance.defaultImportance,
        enableVibration: false,
        playSound: false,
      ),
    ];

    for (final channel in channels) {
      await _localNotifications
          .resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>()
          ?.createNotificationChannel(channel);
    }
  }

  // Initialize Firebase Messaging
  Future<void> _initializeFirebaseMessaging() async {
    // Request permission
    await requestPermission();

    // Get FCM token
    _fcmToken = await _firebaseMessaging.getToken();
    print('FCM Token: $_fcmToken');

    // Listen for token refresh
    _firebaseMessaging.onTokenRefresh.listen((token) {
      _fcmToken = token;
      print('FCM Token refreshed: $token');
      // TODO: Send updated token to server
    });

    // Handle foreground messages
    FirebaseMessaging.onMessage.listen(_handleForegroundMessage);

    // Handle background messages
    FirebaseMessaging.onBackgroundMessage(_handleBackgroundMessage);

    // Handle notification taps when app is in background/terminated
    FirebaseMessaging.onMessageOpenedApp.listen(_handleNotificationTap);

    // Handle notification tap when app is terminated
    final initialMessage = await _firebaseMessaging.getInitialMessage();
    if (initialMessage != null) {
      _handleNotificationTap(initialMessage);
    }

    // Subscribe to default topics
    await _subscribeToTopics();
  }

  // Request notification permissions
  Future<bool> requestPermission() async {
    // Request Firebase Messaging permission
    final settings = await _firebaseMessaging.requestPermission(
      alert: true,
      badge: true,
      sound: true,
      provisional: false,
      announcement: false,
      carPlay: false,
      criticalAlert: false,
    );

    // Request local notification permission for iOS
    if (Platform.isIOS) {
      await _localNotifications
          .resolvePlatformSpecificImplementation<IOSFlutterLocalNotificationsPlugin>()
          ?.requestPermissions(
            alert: true,
            badge: true,
            sound: true,
          );
    }

    // Request notification permission using permission_handler
    final status = await Permission.notification.request();

    return settings.authorizationStatus == AuthorizationStatus.authorized &&
           status == PermissionStatus.granted;
  }

  // Check if notifications are enabled
  Future<bool> areNotificationsEnabled() async {
    final settings = await _firebaseMessaging.getNotificationSettings();
    final permissionStatus = await Permission.notification.status;
    
    return settings.authorizationStatus == AuthorizationStatus.authorized &&
           permissionStatus == PermissionStatus.granted;
  }

  // Get FCM token
  String? get fcmToken => _fcmToken;

  // Subscribe to topics
  Future<void> _subscribeToTopics() async {
    final topics = [
      AppConfig.firebaseTopicAll,
      AppConfig.firebaseTopicTickets,
      AppConfig.firebaseTopicInvoices,
      AppConfig.firebaseTopicSystem,
    ];

    for (final topic in topics) {
      await _firebaseMessaging.subscribeToTopic(topic);
    }
  }

  // Subscribe to user-specific topic
  Future<void> subscribeToUserTopic(String userId) async {
    await _firebaseMessaging.subscribeToTopic('user_$userId');
  }

  // Subscribe to company-specific topic
  Future<void> subscribeToCompanyTopic(String companyId) async {
    await _firebaseMessaging.subscribeToTopic('company_$companyId');
  }

  // Unsubscribe from user-specific topic
  Future<void> unsubscribeFromUserTopic(String userId) async {
    await _firebaseMessaging.unsubscribeFromTopic('user_$userId');
  }

  // Unsubscribe from company-specific topic
  Future<void> unsubscribeFromCompanyTopic(String companyId) async {
    await _firebaseMessaging.unsubscribeFromTopic('company_$companyId');
  }

  // Handle foreground messages
  void _handleForegroundMessage(RemoteMessage message) {
    print('Received foreground message: ${message.messageId}');
    
    final notification = _createNotificationFromRemoteMessage(message);
    
    // Save notification to local storage
    _storageService.saveNotification(notification);
    
    // Show local notification
    _showLocalNotification(notification);
    
    // Notify listeners
    _onNotificationReceived?.call(notification);
  }

  // Handle background messages
  static Future<void> _handleBackgroundMessage(RemoteMessage message) async {
    print('Received background message: ${message.messageId}');
    
    // Initialize storage service for background processing
    final storageService = StorageService();
    await storageService.initialize();
    
    final notification = _createNotificationFromRemoteMessageStatic(message);
    
    // Save notification to local storage
    await storageService.saveNotification(notification);
  }

  // Handle notification tap
  void _handleNotificationTap(RemoteMessage message) {
    print('Notification tapped: ${message.messageId}');
    
    final notification = _createNotificationFromRemoteMessage(message);
    
    // Mark as read
    _storageService.markNotificationAsRead(notification.id);
    
    // Notify listeners
    _onNotificationTapped?.call(notification);
  }

  // Handle local notification tap
  void _onLocalNotificationTapped(NotificationResponse response) {
    print('Local notification tapped: ${response.id}');
    
    if (response.payload != null) {
      try {
        final data = jsonDecode(response.payload!);
        final notification = AppNotification.fromJson(data);
        
        // Mark as read
        _storageService.markNotificationAsRead(notification.id);
        
        // Notify listeners
        _onNotificationTapped?.call(notification);
      } catch (e) {
        print('Error parsing notification payload: $e');
      }
    }
  }

  // Show local notification
  Future<void> _showLocalNotification(AppNotification notification) async {
    final channelId = _getChannelIdForCategory(notification.category);
    
    final androidDetails = AndroidNotificationDetails(
      channelId,
      _getChannelNameForCategory(notification.category),
      channelDescription: _getChannelDescriptionForCategory(notification.category),
      importance: _getImportanceForPriority(notification.priority),
      priority: _getPriorityForPriority(notification.priority),
      icon: notification.iconUrl ?? '@mipmap/ic_launcher',
      largeIcon: notification.imageUrl != null 
          ? FilePathAndroidBitmap(notification.imageUrl!) 
          : null,
      styleInformation: notification.body.length > 50
          ? BigTextStyleInformation(notification.body)
          : null,
      enableVibration: notification.vibration,
      playSound: notification.sound != null,
      sound: notification.sound != null 
          ? RawResourceAndroidNotificationSound(notification.sound!)
          : null,
      ticker: notification.title,
      tag: notification.groupId,
      groupKey: notification.groupId,
      setAsGroupSummary: false,
      autoCancel: true,
      ongoing: false,
      silent: notification.priority == NotificationPriority.low,
    );

    const iosDetails = DarwinNotificationDetails(
      presentAlert: true,
      presentBadge: true,
      presentSound: true,
      badgeNumber: 1,
    );

    final details = NotificationDetails(
      android: androidDetails,
      iOS: iosDetails,
    );

    await _localNotifications.show(
      notification.id.hashCode,
      notification.title,
      notification.body,
      details,
      payload: jsonEncode(notification.toJson()),
    );
  }

  // Show custom local notification
  Future<void> showLocalNotification({
    required String title,
    required String body,
    String? payload,
    String category = 'general',
    String priority = 'normal',
  }) async {
    final notification = AppNotification(
      id: DateTime.now().millisecondsSinceEpoch.toString(),
      title: title,
      body: body,
      category: category,
      priority: priority,
      createdAt: DateTime.now(),
      updatedAt: DateTime.now(),
      data: payload != null ? {'payload': payload} : {},
    );

    await _showLocalNotification(notification);
    await _storageService.saveNotification(notification);
  }

  // Schedule local notification
  Future<void> scheduleLocalNotification({
    required String title,
    required String body,
    required DateTime scheduledDate,
    String? payload,
    String category = 'general',
    String priority = 'normal',
  }) async {
    final channelId = _getChannelIdForCategory(category);
    
    final androidDetails = AndroidNotificationDetails(
      channelId,
      _getChannelNameForCategory(category),
      channelDescription: _getChannelDescriptionForCategory(category),
      importance: _getImportanceForPriority(priority),
      priority: _getPriorityForPriority(priority),
    );

    const iosDetails = DarwinNotificationDetails();

    final details = NotificationDetails(
      android: androidDetails,
      iOS: iosDetails,
    );

    await _localNotifications.zonedSchedule(
      DateTime.now().millisecondsSinceEpoch,
      title,
      body,
      scheduledDate,
      details,
      payload: payload,
      androidScheduleMode: AndroidScheduleMode.exactAllowWhileIdle,
      uiLocalNotificationDateInterpretation: UILocalNotificationDateInterpretation.absoluteTime,
    );
  }

  // Cancel notification
  Future<void> cancelNotification(int id) async {
    await _localNotifications.cancel(id);
  }

  // Cancel all notifications
  Future<void> cancelAllNotifications() async {
    await _localNotifications.cancelAll();
  }

  // Get pending notifications
  Future<List<PendingNotificationRequest>> getPendingNotifications() async {
    return await _localNotifications.pendingNotificationRequests();
  }

  // Update badge count
  Future<void> updateBadgeCount(int count) async {
    if (Platform.isIOS) {
      await _localNotifications
          .resolvePlatformSpecificImplementation<IOSFlutterLocalNotificationsPlugin>()
          ?.requestPermissions(badge: true);
    }
    // Badge count is automatically managed by the system on Android
  }

  // Clear badge
  Future<void> clearBadge() async {
    await updateBadgeCount(0);
  }

  // Create notification from RemoteMessage
  AppNotification _createNotificationFromRemoteMessage(RemoteMessage message) {
    return _createNotificationFromRemoteMessageStatic(message);
  }

  // Static version for background processing
  static AppNotification _createNotificationFromRemoteMessageStatic(RemoteMessage message) {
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

  // Helper methods for notification channels and priorities
  String _getChannelIdForCategory(String category) {
    switch (category) {
      case 'ticket':
        return AppConstants.ticketNotificationChannelId;
      case 'invoice':
        return AppConstants.invoiceNotificationChannelId;
      case 'system':
        return AppConstants.systemNotificationChannelId;
      default:
        return AppConstants.defaultNotificationChannelId;
    }
  }

  String _getChannelNameForCategory(String category) {
    switch (category) {
      case 'ticket':
        return AppConstants.ticketNotificationChannelName;
      case 'invoice':
        return AppConstants.invoiceNotificationChannelName;
      case 'system':
        return AppConstants.systemNotificationChannelName;
      default:
        return AppConstants.defaultNotificationChannelName;
    }
  }

  String _getChannelDescriptionForCategory(String category) {
    switch (category) {
      case 'ticket':
        return 'Ticket related notifications';
      case 'invoice':
        return 'Invoice and billing notifications';
      case 'system':
        return 'System notifications';
      default:
        return 'Default notifications';
    }
  }

  Importance _getImportanceForPriority(String priority) {
    switch (priority) {
      case 'low':
        return Importance.low;
      case 'normal':
        return Importance.defaultImportance;
      case 'high':
        return Importance.high;
      case 'urgent':
        return Importance.max;
      default:
        return Importance.defaultImportance;
    }
  }

  Priority _getPriorityForPriority(String priority) {
    switch (priority) {
      case 'low':
        return Priority.low;
      case 'normal':
        return Priority.defaultPriority;
      case 'high':
        return Priority.high;
      case 'urgent':
        return Priority.max;
      default:
        return Priority.defaultPriority;
    }
  }

  // Cleanup
  void dispose() {
    // Clean up resources if needed
  }
}