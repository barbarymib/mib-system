import 'package:hive_flutter/hive_flutter.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'dart:convert';
import '../models/user.dart';
import '../models/ticket.dart';
import '../models/invoice.dart';
import '../models/notification.dart';
import '../utils/app_constants.dart';

class StorageService {
  static final StorageService _instance = StorageService._internal();
  factory StorageService() => _instance;
  StorageService._internal();

  late SharedPreferences _prefs;
  late Box<User> _userBox;
  late Box<Ticket> _ticketBox;
  late Box<Invoice> _invoiceBox;
  late Box<AppNotification> _notificationBox;
  late Box<dynamic> _cacheBox;
  late Box<dynamic> _settingsBox;

  bool _isInitialized = false;

  // Initialize storage service
  Future<void> initialize() async {
    if (_isInitialized) return;

    // Initialize SharedPreferences
    _prefs = await SharedPreferences.getInstance();

    // Initialize Hive boxes
    _userBox = await Hive.openBox<User>(AppConstants.userBoxName);
    _ticketBox = await Hive.openBox<Ticket>(AppConstants.ticketBoxName);
    _invoiceBox = await Hive.openBox<Invoice>(AppConstants.invoiceBoxName);
    _notificationBox = await Hive.openBox<AppNotification>(AppConstants.notificationBoxName);
    _cacheBox = await Hive.openBox(AppConstants.cacheBoxName);
    _settingsBox = await Hive.openBox(AppConstants.settingsBoxName);

    _isInitialized = true;
  }

  // Ensure initialization
  void _ensureInitialized() {
    if (!_isInitialized) {
      throw Exception('StorageService not initialized. Call initialize() first.');
    }
  }

  // ==================== SharedPreferences Methods ====================

  // Save string value
  Future<bool> setString(String key, String value) async {
    return await _prefs.setString(key, value);
  }

  // Get string value
  String? getString(String key) {
    return _prefs.getString(key);
  }

  // Save int value
  Future<bool> setInt(String key, int value) async {
    return await _prefs.setInt(key, value);
  }

  // Get int value
  int? getInt(String key) {
    return _prefs.getInt(key);
  }

  // Save bool value
  Future<bool> setBool(String key, bool value) async {
    return await _prefs.setBool(key, value);
  }

  // Get bool value
  bool? getBool(String key) {
    return _prefs.getBool(key);
  }

  // Save double value
  Future<bool> setDouble(String key, double value) async {
    return await _prefs.setDouble(key, value);
  }

  // Get double value
  double? getDouble(String key) {
    return _prefs.getDouble(key);
  }

  // Save string list
  Future<bool> setStringList(String key, List<String> value) async {
    return await _prefs.setStringList(key, value);
  }

  // Get string list
  List<String>? getStringList(String key) {
    return _prefs.getStringList(key);
  }

  // Remove key
  Future<bool> remove(String key) async {
    return await _prefs.remove(key);
  }

  // Check if key exists
  bool containsKey(String key) {
    return _prefs.containsKey(key);
  }

  // Clear all preferences
  Future<bool> clearPreferences() async {
    return await _prefs.clear();
  }

  // ==================== Authentication Storage ====================

  // Save authentication tokens
  Future<void> saveAuthTokens(String authToken, String refreshToken) async {
    await setString(AppConstants.authTokenKey, authToken);
    await setString(AppConstants.refreshTokenKey, refreshToken);
  }

  // Get auth token
  String? getAuthToken() {
    return getString(AppConstants.authTokenKey);
  }

  // Get refresh token
  String? getRefreshToken() {
    return getString(AppConstants.refreshTokenKey);
  }

  // Clear auth tokens
  Future<void> clearAuthTokens() async {
    await remove(AppConstants.authTokenKey);
    await remove(AppConstants.refreshTokenKey);
  }

  // Check if user is logged in
  bool isLoggedIn() {
    return getAuthToken() != null;
  }

  // ==================== User Storage ====================

  // Save current user
  Future<void> saveCurrentUser(User user) async {
    _ensureInitialized();
    await _userBox.put(AppConstants.currentUserKey, user);
  }

  // Get current user
  User? getCurrentUser() {
    _ensureInitialized();
    return _userBox.get(AppConstants.currentUserKey);
  }

  // Clear current user
  Future<void> clearCurrentUser() async {
    _ensureInitialized();
    await _userBox.delete(AppConstants.currentUserKey);
  }

  // Save user preferences
  Future<void> saveUserPreferences(UserPreferences preferences) async {
    _ensureInitialized();
    await _settingsBox.put(AppConstants.userPreferencesKey, preferences.toJson());
  }

  // Get user preferences
  UserPreferences? getUserPreferences() {
    _ensureInitialized();
    final data = _settingsBox.get(AppConstants.userPreferencesKey);
    if (data != null) {
      return UserPreferences.fromJson(Map<String, dynamic>.from(data));
    }
    return null;
  }

  // ==================== Ticket Storage ====================

  // Save tickets
  Future<void> saveTickets(List<Ticket> tickets) async {
    _ensureInitialized();
    await _ticketBox.clear();
    for (int i = 0; i < tickets.length; i++) {
      await _ticketBox.put(i, tickets[i]);
    }
  }

  // Get all tickets
  List<Ticket> getTickets() {
    _ensureInitialized();
    return _ticketBox.values.toList();
  }

  // Save single ticket
  Future<void> saveTicket(Ticket ticket) async {
    _ensureInitialized();
    await _ticketBox.put(ticket.id, ticket);
  }

  // Get ticket by ID
  Ticket? getTicket(String ticketId) {
    _ensureInitialized();
    return _ticketBox.get(ticketId);
  }

  // Delete ticket
  Future<void> deleteTicket(String ticketId) async {
    _ensureInitialized();
    await _ticketBox.delete(ticketId);
  }

  // Clear all tickets
  Future<void> clearTickets() async {
    _ensureInitialized();
    await _ticketBox.clear();
  }

  // ==================== Invoice Storage ====================

  // Save invoices
  Future<void> saveInvoices(List<Invoice> invoices) async {
    _ensureInitialized();
    await _invoiceBox.clear();
    for (int i = 0; i < invoices.length; i++) {
      await _invoiceBox.put(i, invoices[i]);
    }
  }

  // Get all invoices
  List<Invoice> getInvoices() {
    _ensureInitialized();
    return _invoiceBox.values.toList();
  }

  // Save single invoice
  Future<void> saveInvoice(Invoice invoice) async {
    _ensureInitialized();
    await _invoiceBox.put(invoice.id, invoice);
  }

  // Get invoice by ID
  Invoice? getInvoice(String invoiceId) {
    _ensureInitialized();
    return _invoiceBox.get(invoiceId);
  }

  // Delete invoice
  Future<void> deleteInvoice(String invoiceId) async {
    _ensureInitialized();
    await _invoiceBox.delete(invoiceId);
  }

  // Clear all invoices
  Future<void> clearInvoices() async {
    _ensureInitialized();
    await _invoiceBox.clear();
  }

  // ==================== Notification Storage ====================

  // Save notifications
  Future<void> saveNotifications(List<AppNotification> notifications) async {
    _ensureInitialized();
    await _notificationBox.clear();
    for (int i = 0; i < notifications.length; i++) {
      await _notificationBox.put(i, notifications[i]);
    }
  }

  // Get all notifications
  List<AppNotification> getNotifications() {
    _ensureInitialized();
    return _notificationBox.values.toList();
  }

  // Save single notification
  Future<void> saveNotification(AppNotification notification) async {
    _ensureInitialized();
    await _notificationBox.put(notification.id, notification);
  }

  // Get notification by ID
  AppNotification? getNotification(String notificationId) {
    _ensureInitialized();
    return _notificationBox.get(notificationId);
  }

  // Delete notification
  Future<void> deleteNotification(String notificationId) async {
    _ensureInitialized();
    await _notificationBox.delete(notificationId);
  }

  // Mark notification as read
  Future<void> markNotificationAsRead(String notificationId) async {
    _ensureInitialized();
    final notification = _notificationBox.get(notificationId);
    if (notification != null) {
      final updatedNotification = notification.copyWith(
        isRead: true,
        readAt: DateTime.now(),
      );
      await _notificationBox.put(notificationId, updatedNotification);
    }
  }

  // Get unread notifications count
  int getUnreadNotificationsCount() {
    _ensureInitialized();
    return _notificationBox.values.where((n) => !n.isRead).length;
  }

  // Clear all notifications
  Future<void> clearNotifications() async {
    _ensureInitialized();
    await _notificationBox.clear();
  }

  // ==================== Cache Storage ====================

  // Save cache data with expiry
  Future<void> saveCache(String key, dynamic data, {Duration? expiry}) async {
    _ensureInitialized();
    final cacheData = {
      'data': data,
      'timestamp': DateTime.now().millisecondsSinceEpoch,
      'expiry': expiry?.inMilliseconds,
    };
    await _cacheBox.put(key, cacheData);
  }

  // Get cache data
  T? getCache<T>(String key) {
    _ensureInitialized();
    final cacheData = _cacheBox.get(key);
    if (cacheData == null) return null;

    final timestamp = cacheData['timestamp'] as int;
    final expiry = cacheData['expiry'] as int?;

    // Check if cache has expired
    if (expiry != null) {
      final expiryTime = timestamp + expiry;
      if (DateTime.now().millisecondsSinceEpoch > expiryTime) {
        _cacheBox.delete(key);
        return null;
      }
    }

    return cacheData['data'] as T?;
  }

  // Delete cache
  Future<void> deleteCache(String key) async {
    _ensureInitialized();
    await _cacheBox.delete(key);
  }

  // Clear expired cache
  Future<void> clearExpiredCache() async {
    _ensureInitialized();
    final now = DateTime.now().millisecondsSinceEpoch;
    final keysToDelete = <dynamic>[];

    for (final key in _cacheBox.keys) {
      final cacheData = _cacheBox.get(key);
      if (cacheData != null) {
        final timestamp = cacheData['timestamp'] as int;
        final expiry = cacheData['expiry'] as int?;

        if (expiry != null) {
          final expiryTime = timestamp + expiry;
          if (now > expiryTime) {
            keysToDelete.add(key);
          }
        }
      }
    }

    for (final key in keysToDelete) {
      await _cacheBox.delete(key);
    }
  }

  // Clear all cache
  Future<void> clearCache() async {
    _ensureInitialized();
    await _cacheBox.clear();
  }

  // ==================== Settings Storage ====================

  // Save app settings
  Future<void> saveAppSettings(Map<String, dynamic> settings) async {
    _ensureInitialized();
    await _settingsBox.put(AppConstants.appSettingsKey, settings);
  }

  // Get app settings
  Map<String, dynamic>? getAppSettings() {
    _ensureInitialized();
    final settings = _settingsBox.get(AppConstants.appSettingsKey);
    return settings != null ? Map<String, dynamic>.from(settings) : null;
  }

  // Save theme mode
  Future<void> saveThemeMode(String themeMode) async {
    await setString(AppConstants.themeModeKey, themeMode);
  }

  // Get theme mode
  String getThemeMode() {
    return getString(AppConstants.themeModeKey) ?? 'system';
  }

  // Save language
  Future<void> saveLanguage(String languageCode) async {
    await setString(AppConstants.languageKey, languageCode);
  }

  // Get language
  String getLanguage() {
    return getString(AppConstants.languageKey) ?? 'en';
  }

  // Save first launch flag
  Future<void> setFirstLaunch(bool isFirstLaunch) async {
    await setBool(AppConstants.firstLaunchKey, isFirstLaunch);
  }

  // Check if first launch
  bool isFirstLaunch() {
    return getBool(AppConstants.firstLaunchKey) ?? true;
  }

  // Save onboarding completed flag
  Future<void> setOnboardingCompleted(bool completed) async {
    await setBool(AppConstants.onboardingCompletedKey, completed);
  }

  // Check if onboarding completed
  bool isOnboardingCompleted() {
    return getBool(AppConstants.onboardingCompletedKey) ?? false;
  }

  // ==================== Backup and Restore ====================

  // Export data for backup
  Future<Map<String, dynamic>> exportData() async {
    _ensureInitialized();
    
    return {
      'user': getCurrentUser()?.toJson(),
      'tickets': getTickets().map((t) => t.toJson()).toList(),
      'invoices': getInvoices().map((i) => i.toJson()).toList(),
      'notifications': getNotifications().map((n) => n.toJson()).toList(),
      'settings': getAppSettings(),
      'preferences': getUserPreferences()?.toJson(),
      'timestamp': DateTime.now().toIso8601String(),
    };
  }

  // Import data from backup
  Future<void> importData(Map<String, dynamic> data) async {
    _ensureInitialized();

    try {
      // Import user
      if (data['user'] != null) {
        final user = User.fromJson(data['user']);
        await saveCurrentUser(user);
      }

      // Import tickets
      if (data['tickets'] != null) {
        final tickets = (data['tickets'] as List)
            .map((t) => Ticket.fromJson(t))
            .toList();
        await saveTickets(tickets);
      }

      // Import invoices
      if (data['invoices'] != null) {
        final invoices = (data['invoices'] as List)
            .map((i) => Invoice.fromJson(i))
            .toList();
        await saveInvoices(invoices);
      }

      // Import notifications
      if (data['notifications'] != null) {
        final notifications = (data['notifications'] as List)
            .map((n) => AppNotification.fromJson(n))
            .toList();
        await saveNotifications(notifications);
      }

      // Import settings
      if (data['settings'] != null) {
        await saveAppSettings(Map<String, dynamic>.from(data['settings']));
      }

      // Import preferences
      if (data['preferences'] != null) {
        final preferences = UserPreferences.fromJson(data['preferences']);
        await saveUserPreferences(preferences);
      }
    } catch (e) {
      throw Exception('Failed to import data: $e');
    }
  }

  // ==================== Cleanup Methods ====================

  // Clear all user data (logout)
  Future<void> clearAllUserData() async {
    await clearAuthTokens();
    await clearCurrentUser();
    await clearTickets();
    await clearInvoices();
    await clearNotifications();
    await clearCache();
  }

  // Clear all data (reset app)
  Future<void> clearAllData() async {
    await clearAllUserData();
    await clearPreferences();
    await _settingsBox.clear();
  }

  // Get storage size information
  Future<Map<String, int>> getStorageInfo() async {
    _ensureInitialized();
    
    return {
      'users': _userBox.length,
      'tickets': _ticketBox.length,
      'invoices': _invoiceBox.length,
      'notifications': _notificationBox.length,
      'cache': _cacheBox.length,
      'settings': _settingsBox.length,
    };
  }

  // Compact storage (optimize space)
  Future<void> compactStorage() async {
    _ensureInitialized();
    
    await _userBox.compact();
    await _ticketBox.compact();
    await _invoiceBox.compact();
    await _notificationBox.compact();
    await _cacheBox.compact();
    await _settingsBox.compact();
  }
}