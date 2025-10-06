import 'package:flutter/foundation.dart';

class AppConfig {
  static const String _baseUrlDev = 'http://10.0.2.2:3001'; // Android emulator
  static const String _baseUrlProd = 'https://api.mibtechnology.com';
  
  static const String _socketUrlDev = 'http://10.0.2.2:3001';
  static const String _socketUrlProd = 'https://api.mibtechnology.com';
  
  // Environment detection
  static bool get isDebug => kDebugMode;
  static bool get isRelease => kReleaseMode;
  static bool get isProfile => kProfileMode;
  
  // API Configuration
  static String get baseUrl => isDebug ? _baseUrlDev : _baseUrlProd;
  static String get apiUrl => '$baseUrl/api';
  static String get socketUrl => isDebug ? _socketUrlDev : _socketUrlProd;
  
  // API Endpoints
  static const String authEndpoint = '/auth';
  static const String ticketsEndpoint = '/tickets';
  static const String usersEndpoint = '/users';
  static const String companiesEndpoint = '/companies';
  static const String billingEndpoint = '/billing';
  static const String notificationsEndpoint = '/notifications';
  static const String uploadsEndpoint = '/uploads';
  static const String reportsEndpoint = '/reports';
  
  // Timeouts
  static const Duration connectTimeout = Duration(seconds: 30);
  static const Duration receiveTimeout = Duration(seconds: 30);
  static const Duration sendTimeout = Duration(seconds: 30);
  
  // Pagination
  static const int defaultPageSize = 20;
  static const int maxPageSize = 100;
  
  // File Upload
  static const int maxFileSize = 10 * 1024 * 1024; // 10MB
  static const List<String> allowedImageTypes = [
    'jpg', 'jpeg', 'png', 'gif', 'webp'
  ];
  static const List<String> allowedDocumentTypes = [
    'pdf', 'doc', 'docx', 'xls', 'xlsx', 'txt'
  ];
  
  // Cache
  static const Duration cacheExpiry = Duration(hours: 24);
  static const int maxCacheSize = 50 * 1024 * 1024; // 50MB
  
  // Security
  static const String encryptionKey = 'MiBTechnology2024SecureKey123!';
  static const Duration tokenRefreshThreshold = Duration(minutes: 5);
  
  // Firebase
  static const String fcmTopicAll = 'all_users';
  static const String fcmTopicCompany = 'company_';
  static const String fcmTopicRole = 'role_';
  
  // Biometric Authentication
  static const String biometricReason = 'Please authenticate to access the app';
  static const Duration biometricTimeout = Duration(seconds: 30);
  
  // App Store / Play Store
  static const String appStoreId = '123456789';
  static const String playStoreId = 'com.mibtechnology.mobile';
  
  // Social Links
  static const String websiteUrl = 'https://mibtechnology.com';
  static const String supportEmail = 'support@mibtechnology.com';
  static const String privacyPolicyUrl = 'https://mibtechnology.com/privacy';
  static const String termsOfServiceUrl = 'https://mibtechnology.com/terms';
  
  // Feature Flags
  static const bool enableBiometricAuth = true;
  static const bool enablePushNotifications = true;
  static const bool enableOfflineMode = true;
  static const bool enableAnalytics = true;
  static const bool enableCrashReporting = true;
  
  // Development
  static const bool enableLogging = true;
  static const bool enableNetworkLogging = true;
  static const bool enablePerformanceMonitoring = true;
  
  // Localization
  static const String defaultLanguage = 'en';
  static const List<String> supportedLanguages = ['en', 'ar'];
  
  // Theme
  static const String defaultTheme = 'system';
  static const List<String> availableThemes = ['light', 'dark', 'system'];
  
  // Validation
  static const int minPasswordLength = 8;
  static const int maxPasswordLength = 128;
  static const int maxUsernameLength = 50;
  static const int maxEmailLength = 254;
  
  // Rate Limiting
  static const int maxLoginAttempts = 5;
  static const Duration loginLockoutDuration = Duration(minutes: 15);
  
  // Sync
  static const Duration syncInterval = Duration(minutes: 15);
  static const Duration backgroundSyncInterval = Duration(hours: 1);
  
  // Notifications
  static const Duration notificationDisplayDuration = Duration(seconds: 5);
  static const int maxNotificationHistory = 100;
  
  // Performance
  static const int imageMemoryCacheSize = 100;
  static const int imageDiskCacheSize = 200 * 1024 * 1024; // 200MB
  
  // Database
  static const String databaseName = 'mib_technology.db';
  static const int databaseVersion = 1;
  
  // Backup
  static const Duration backupInterval = Duration(days: 1);
  static const int maxBackupFiles = 7;
  
  // Analytics
  static const String analyticsTrackingId = 'UA-XXXXXXXXX-X';
  static const bool enableAnalyticsInDebug = false;
  
  // Error Reporting
  static const String sentryDsn = 'https://your-sentry-dsn@sentry.io/project-id';
  static const bool enableSentryInDebug = false;
  
  // Maps
  static const String googleMapsApiKey = 'YOUR_GOOGLE_MAPS_API_KEY';
  static const double defaultMapZoom = 15.0;
  
  // Payment
  static const String stripePublishableKey = 'pk_test_your_stripe_key';
  static const String paypalClientId = 'your_paypal_client_id';
  
  // Deep Links
  static const String deepLinkScheme = 'mibtechnology';
  static const String deepLinkHost = 'app';
  
  // App Version
  static const String minSupportedVersion = '1.0.0';
  static const String currentVersion = '1.0.0';
  
  // Environment Variables (loaded from .env)
  static String get firebaseApiKey => const String.fromEnvironment(
    'FIREBASE_API_KEY',
    defaultValue: 'your-firebase-api-key',
  );
  
  static String get firebaseAppId => const String.fromEnvironment(
    'FIREBASE_APP_ID',
    defaultValue: 'your-firebase-app-id',
  );
  
  static String get firebaseProjectId => const String.fromEnvironment(
    'FIREBASE_PROJECT_ID',
    defaultValue: 'your-firebase-project-id',
  );
  
  static String get firebaseMessagingSenderId => const String.fromEnvironment(
    'FIREBASE_MESSAGING_SENDER_ID',
    defaultValue: 'your-firebase-sender-id',
  );
  
  // Firebase Topics
  static const String firebaseTopicAll = 'all_users';
  static const String firebaseTopicTickets = 'ticket_updates';
  static const String firebaseTopicInvoices = 'invoice_updates';
  static const String firebaseTopicSystem = 'system_notifications';
}