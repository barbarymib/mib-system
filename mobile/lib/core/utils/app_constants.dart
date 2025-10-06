class AppConstants {
  // App Information
  static const String appName = 'MiB Technology';
  static const String appVersion = '1.0.0';
  static const String appBuildNumber = '1';
  static const String appDescription = 'Ticket Management System';
  
  // Storage Keys
  static const String keyToken = 'auth_token';
  static const String keyRefreshToken = 'refresh_token';
  static const String keyUser = 'user_data';
  static const String keyCompany = 'company_data';
  static const String keyLanguage = 'app_language';
  static const String keyTheme = 'app_theme';
  static const String keyBiometric = 'biometric_enabled';
  static const String keyNotifications = 'notifications_enabled';
  static const String keyFirstLaunch = 'first_launch';
  static const String keyOnboardingCompleted = 'onboarding_completed';
  static const String keyLastSync = 'last_sync';
  static const String keyOfflineData = 'offline_data';
  
  // Hive Box Names
  static const String authBox = 'auth_box';
  static const String userBox = 'user_box';
  static const String settingsBox = 'settings_box';
  static const String cacheBox = 'cache_box';
  static const String ticketsBox = 'tickets_box';
  static const String notificationsBox = 'notifications_box';
  
  // Animation Durations
  static const Duration animationDurationShort = Duration(milliseconds: 200);
  static const Duration animationDurationMedium = Duration(milliseconds: 300);
  static const Duration animationDurationLong = Duration(milliseconds: 500);
  static const Duration animationDurationSplash = Duration(seconds: 2);
  
  // UI Constants
  static const double borderRadius = 8.0;
  static const double borderRadiusLarge = 16.0;
  static const double borderRadiusSmall = 4.0;
  static const double elevation = 2.0;
  static const double elevationHigh = 8.0;
  
  // Spacing
  static const double spacingXS = 4.0;
  static const double spacingS = 8.0;
  static const double spacingM = 16.0;
  static const double spacingL = 24.0;
  static const double spacingXL = 32.0;
  static const double spacingXXL = 48.0;
  
  // Icon Sizes
  static const double iconSizeSmall = 16.0;
  static const double iconSizeMedium = 24.0;
  static const double iconSizeLarge = 32.0;
  static const double iconSizeXLarge = 48.0;
  
  // Avatar Sizes
  static const double avatarSizeSmall = 32.0;
  static const double avatarSizeMedium = 48.0;
  static const double avatarSizeLarge = 64.0;
  static const double avatarSizeXLarge = 96.0;
  
  // Button Heights
  static const double buttonHeightSmall = 32.0;
  static const double buttonHeightMedium = 48.0;
  static const double buttonHeightLarge = 56.0;
  
  // Text Field Heights
  static const double textFieldHeight = 56.0;
  static const double textFieldHeightSmall = 40.0;
  
  // App Bar Height
  static const double appBarHeight = 56.0;
  static const double appBarHeightLarge = 72.0;
  
  // Bottom Navigation Height
  static const double bottomNavHeight = 60.0;
  
  // Drawer Width
  static const double drawerWidth = 280.0;
  
  // Card Dimensions
  static const double cardMinHeight = 120.0;
  static const double cardMaxHeight = 200.0;
  
  // List Item Heights
  static const double listItemHeight = 72.0;
  static const double listItemHeightSmall = 56.0;
  static const double listItemHeightLarge = 88.0;
  
  // Image Dimensions
  static const double imageThumbSize = 80.0;
  static const double imagePreviewSize = 200.0;
  
  // Validation
  static const int minPasswordLength = 8;
  static const int maxPasswordLength = 128;
  static const int maxEmailLength = 254;
  static const int maxNameLength = 50;
  static const int maxDescriptionLength = 1000;
  static const int maxCommentLength = 500;
  
  // Pagination
  static const int defaultPageSize = 20;
  static const int maxPageSize = 100;
  static const int loadMoreThreshold = 5;
  
  // File Upload
  static const int maxFileSize = 10 * 1024 * 1024; // 10MB
  static const int maxImageSize = 5 * 1024 * 1024; // 5MB
  static const int maxDocumentSize = 10 * 1024 * 1024; // 10MB
  static const int imageQuality = 80;
  static const int thumbnailSize = 200;
  
  // Network
  static const Duration networkTimeout = Duration(seconds: 30);
  static const Duration retryDelay = Duration(seconds: 2);
  static const int maxRetryAttempts = 3;
  
  // Cache
  static const Duration cacheExpiry = Duration(hours: 24);
  static const Duration shortCacheExpiry = Duration(minutes: 30);
  static const Duration longCacheExpiry = Duration(days: 7);
  
  // Notifications
  static const String defaultNotificationChannelId = 'mib_technology_default';
  static const String defaultNotificationChannelName = 'Default Notifications';
  static const String ticketNotificationChannelId = 'mib_technology_tickets';
  static const String ticketNotificationChannelName = 'Ticket Notifications';
  static const String invoiceNotificationChannelId = 'mib_technology_invoices';
  static const String invoiceNotificationChannelName = 'Invoice Notifications';
  static const String systemNotificationChannelId = 'mib_technology_system';
  static const String systemNotificationChannelName = 'System Notifications';
  
  // Legacy notification channel (for backward compatibility)
  static const String notificationChannelId = 'mib_technology_channel';
  static const String notificationChannelName = 'MiB Technology Notifications';
  static const String notificationChannelDescription = 'Notifications for MiB Technology app';
  
  // Deep Links
  static const String deepLinkScheme = 'mibtechnology';
  static const String deepLinkTicket = '/ticket';
  static const String deepLinkInvoice = '/invoice';
  static const String deepLinkProfile = '/profile';
  
  // Error Messages
  static const String errorGeneric = 'An unexpected error occurred';
  static const String errorNetwork = 'Network connection error';
  static const String errorTimeout = 'Request timeout';
  static const String errorUnauthorized = 'Unauthorized access';
  static const String errorForbidden = 'Access forbidden';
  static const String errorNotFound = 'Resource not found';
  static const String errorServerError = 'Server error occurred';
  static const String errorValidation = 'Validation error';
  static const String errorFileUpload = 'File upload failed';
  static const String errorBiometric = 'Biometric authentication failed';
  
  // Success Messages
  static const String successLogin = 'Login successful';
  static const String successLogout = 'Logout successful';
  static const String successRegistration = 'Registration successful';
  static const String successPasswordChange = 'Password changed successfully';
  static const String successProfileUpdate = 'Profile updated successfully';
  static const String successTicketCreated = 'Ticket created successfully';
  static const String successTicketUpdated = 'Ticket updated successfully';
  static const String successFileUpload = 'File uploaded successfully';
  
  // Ticket Status
  static const String ticketStatusOpen = 'open';
  static const String ticketStatusInProgress = 'in_progress';
  static const String ticketStatusPending = 'pending';
  static const String ticketStatusResolved = 'resolved';
  static const String ticketStatusClosed = 'closed';
  static const String ticketStatusCancelled = 'cancelled';
  
  // Ticket Priority
  static const String priorityLow = 'low';
  static const String priorityMedium = 'medium';
  static const String priorityHigh = 'high';
  static const String priorityUrgent = 'urgent';
  static const String priorityCritical = 'critical';
  
  // User Roles
  static const String roleSuperAdmin = 'super_admin';
  static const String roleCompanyAdmin = 'company_admin';
  static const String roleManager = 'manager';
  static const String roleTechnician = 'technician';
  static const String roleUser = 'user';
  
  // Invoice Status
  static const String invoiceStatusDraft = 'draft';
  static const String invoiceStatusSent = 'sent';
  static const String invoiceStatusPaid = 'paid';
  static const String invoiceStatusOverdue = 'overdue';
  static const String invoiceStatusCancelled = 'cancelled';
  
  // Payment Status
  static const String paymentStatusPending = 'pending';
  static const String paymentStatusCompleted = 'completed';
  static const String paymentStatusFailed = 'failed';
  static const String paymentStatusRefunded = 'refunded';
  
  // Date Formats
  static const String dateFormatDisplay = 'MMM dd, yyyy';
  static const String dateFormatFull = 'EEEE, MMMM dd, yyyy';
  static const String dateFormatShort = 'MM/dd/yyyy';
  static const String timeFormat12 = 'hh:mm a';
  static const String timeFormat24 = 'HH:mm';
  static const String dateTimeFormat = 'MMM dd, yyyy hh:mm a';
  
  // Regular Expressions
  static const String emailRegex = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$';
  static const String phoneRegex = r'^\+?[1-9]\d{1,14}$';
  static const String passwordRegex = r'^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]';
  
  // Asset Paths
  static const String assetsImages = 'assets/images/';
  static const String assetsIcons = 'assets/icons/';
  static const String assetsAnimations = 'assets/animations/';
  static const String assetsFonts = 'assets/fonts/';
  static const String assetsTranslations = 'assets/translations/';
  
  // Image Assets
  static const String logoImage = '${assetsImages}logo.png';
  static const String logoWhiteImage = '${assetsImages}logo_white.png';
  static const String splashImage = '${assetsImages}splash.png';
  static const String onboardingImage1 = '${assetsImages}onboarding_1.png';
  static const String onboardingImage2 = '${assetsImages}onboarding_2.png';
  static const String onboardingImage3 = '${assetsImages}onboarding_3.png';
  static const String emptyStateImage = '${assetsImages}empty_state.png';
  static const String errorStateImage = '${assetsImages}error_state.png';
  static const String noInternetImage = '${assetsImages}no_internet.png';
  
  // Animation Assets
  static const String loadingAnimation = '${assetsAnimations}loading.json';
  static const String successAnimation = '${assetsAnimations}success.json';
  static const String errorAnimation = '${assetsAnimations}error.json';
  static const String emptyAnimation = '${assetsAnimations}empty.json';
  
  // Font Families
  static const String fontCairo = 'Cairo';
  static const String fontRoboto = 'Roboto';
  
  // Supported Languages
  static const List<String> supportedLanguages = ['en', 'ar'];
  static const String defaultLanguage = 'en';
  
  // Theme Modes
  static const String themeLight = 'light';
  static const String themeDark = 'dark';
  static const String themeSystem = 'system';
}