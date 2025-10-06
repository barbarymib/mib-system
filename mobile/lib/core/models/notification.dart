import 'package:json_annotation/json_annotation.dart';
import 'package:hive/hive.dart';

part 'notification.g.dart';

@JsonSerializable()
@HiveType(typeId: 14)
class AppNotification extends HiveObject {
  @HiveField(0)
  @JsonKey(name: 'id')
  final String id;

  @HiveField(1)
  @JsonKey(name: 'title')
  final String title;

  @HiveField(2)
  @JsonKey(name: 'body')
  final String body;

  @HiveField(3)
  @JsonKey(name: 'type')
  final String type;

  @HiveField(4)
  @JsonKey(name: 'category')
  final String category;

  @HiveField(5)
  @JsonKey(name: 'priority')
  final String priority;

  @HiveField(6)
  @JsonKey(name: 'user_id')
  final String userId;

  @HiveField(7)
  @JsonKey(name: 'company_id')
  final String? companyId;

  @HiveField(8)
  @JsonKey(name: 'data')
  final Map<String, dynamic>? data;

  @HiveField(9)
  @JsonKey(name: 'action_url')
  final String? actionUrl;

  @HiveField(10)
  @JsonKey(name: 'action_type')
  final String? actionType;

  @HiveField(11)
  @JsonKey(name: 'is_read')
  final bool isRead;

  @HiveField(12)
  @JsonKey(name: 'is_archived')
  final bool isArchived;

  @HiveField(13)
  @JsonKey(name: 'read_at')
  final DateTime? readAt;

  @HiveField(14)
  @JsonKey(name: 'archived_at')
  final DateTime? archivedAt;

  @HiveField(15)
  @JsonKey(name: 'created_at')
  final DateTime createdAt;

  @HiveField(16)
  @JsonKey(name: 'updated_at')
  final DateTime updatedAt;

  @HiveField(17)
  @JsonKey(name: 'scheduled_at')
  final DateTime? scheduledAt;

  @HiveField(18)
  @JsonKey(name: 'expires_at')
  final DateTime? expiresAt;

  @HiveField(19)
  @JsonKey(name: 'image_url')
  final String? imageUrl;

  @HiveField(20)
  @JsonKey(name: 'icon')
  final String? icon;

  @HiveField(21)
  @JsonKey(name: 'sound')
  final String? sound;

  @HiveField(22)
  @JsonKey(name: 'badge_count')
  final int? badgeCount;

  @HiveField(23)
  @JsonKey(name: 'channel_id')
  final String? channelId;

  @HiveField(24)
  @JsonKey(name: 'group_id')
  final String? groupId;

  @HiveField(25)
  @JsonKey(name: 'tags')
  final List<String>? tags;

  @HiveField(26)
  @JsonKey(name: 'metadata')
  final Map<String, dynamic>? metadata;

  AppNotification({
    required this.id,
    required this.title,
    required this.body,
    required this.type,
    required this.category,
    this.priority = 'normal',
    required this.userId,
    this.companyId,
    this.data,
    this.actionUrl,
    this.actionType,
    this.isRead = false,
    this.isArchived = false,
    this.readAt,
    this.archivedAt,
    required this.createdAt,
    required this.updatedAt,
    this.scheduledAt,
    this.expiresAt,
    this.imageUrl,
    this.icon,
    this.sound,
    this.badgeCount,
    this.channelId,
    this.groupId,
    this.tags,
    this.metadata,
  });

  factory AppNotification.fromJson(Map<String, dynamic> json) => _$AppNotificationFromJson(json);
  Map<String, dynamic> toJson() => _$AppNotificationToJson(this);

  bool get isUnread => !isRead;
  bool get isActive => !isArchived;

  bool get isExpired {
    if (expiresAt == null) return false;
    return DateTime.now().isAfter(expiresAt!);
  }

  bool get isScheduled {
    if (scheduledAt == null) return false;
    return DateTime.now().isBefore(scheduledAt!);
  }

  bool get hasAction => actionUrl != null || actionType != null;
  bool get hasImage => imageUrl != null && imageUrl!.isNotEmpty;
  bool get hasIcon => icon != null && icon!.isNotEmpty;
  bool get hasTags => tags != null && tags!.isNotEmpty;

  Duration get ageInMinutes => DateTime.now().difference(createdAt);

  String get typeDisplayName {
    switch (type) {
      case 'ticket_created':
        return 'New Ticket';
      case 'ticket_updated':
        return 'Ticket Updated';
      case 'ticket_assigned':
        return 'Ticket Assigned';
      case 'ticket_comment':
        return 'New Comment';
      case 'invoice_created':
        return 'New Invoice';
      case 'invoice_paid':
        return 'Invoice Paid';
      case 'invoice_overdue':
        return 'Invoice Overdue';
      case 'payment_received':
        return 'Payment Received';
      case 'system_maintenance':
        return 'System Maintenance';
      case 'security_alert':
        return 'Security Alert';
      case 'welcome':
        return 'Welcome';
      case 'reminder':
        return 'Reminder';
      case 'announcement':
        return 'Announcement';
      default:
        return type;
    }
  }

  String get categoryDisplayName {
    switch (category) {
      case 'ticket':
        return 'Tickets';
      case 'invoice':
        return 'Invoices';
      case 'payment':
        return 'Payments';
      case 'system':
        return 'System';
      case 'security':
        return 'Security';
      case 'marketing':
        return 'Marketing';
      case 'general':
        return 'General';
      default:
        return category;
    }
  }

  String get priorityDisplayName {
    switch (priority) {
      case 'low':
        return 'Low';
      case 'normal':
        return 'Normal';
      case 'high':
        return 'High';
      case 'urgent':
        return 'Urgent';
      case 'critical':
        return 'Critical';
      default:
        return priority;
    }
  }

  // Helper methods for specific notification types
  String? get ticketId => data?['ticket_id'];
  String? get invoiceId => data?['invoice_id'];
  String? get paymentId => data?['payment_id'];
  String? get userId2 => data?['user_id'];
  String? get commentId => data?['comment_id'];

  bool get isTicketNotification => category == 'ticket';
  bool get isInvoiceNotification => category == 'invoice';
  bool get isPaymentNotification => category == 'payment';
  bool get isSystemNotification => category == 'system';

  AppNotification copyWith({
    String? id,
    String? title,
    String? body,
    String? type,
    String? category,
    String? priority,
    String? userId,
    String? companyId,
    Map<String, dynamic>? data,
    String? actionUrl,
    String? actionType,
    bool? isRead,
    bool? isArchived,
    DateTime? readAt,
    DateTime? archivedAt,
    DateTime? createdAt,
    DateTime? updatedAt,
    DateTime? scheduledAt,
    DateTime? expiresAt,
    String? imageUrl,
    String? icon,
    String? sound,
    int? badgeCount,
    String? channelId,
    String? groupId,
    List<String>? tags,
    Map<String, dynamic>? metadata,
  }) {
    return AppNotification(
      id: id ?? this.id,
      title: title ?? this.title,
      body: body ?? this.body,
      type: type ?? this.type,
      category: category ?? this.category,
      priority: priority ?? this.priority,
      userId: userId ?? this.userId,
      companyId: companyId ?? this.companyId,
      data: data ?? this.data,
      actionUrl: actionUrl ?? this.actionUrl,
      actionType: actionType ?? this.actionType,
      isRead: isRead ?? this.isRead,
      isArchived: isArchived ?? this.isArchived,
      readAt: readAt ?? this.readAt,
      archivedAt: archivedAt ?? this.archivedAt,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      scheduledAt: scheduledAt ?? this.scheduledAt,
      expiresAt: expiresAt ?? this.expiresAt,
      imageUrl: imageUrl ?? this.imageUrl,
      icon: icon ?? this.icon,
      sound: sound ?? this.sound,
      badgeCount: badgeCount ?? this.badgeCount,
      channelId: channelId ?? this.channelId,
      groupId: groupId ?? this.groupId,
      tags: tags ?? this.tags,
      metadata: metadata ?? this.metadata,
    );
  }

  AppNotification markAsRead() {
    return copyWith(
      isRead: true,
      readAt: DateTime.now(),
    );
  }

  AppNotification markAsArchived() {
    return copyWith(
      isArchived: true,
      archivedAt: DateTime.now(),
    );
  }

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;
    return other is AppNotification && other.id == id;
  }

  @override
  int get hashCode => id.hashCode;

  @override
  String toString() {
    return 'AppNotification{id: $id, title: $title, type: $type, isRead: $isRead}';
  }
}

@JsonSerializable()
class NotificationSettings {
  @JsonKey(name: 'push_enabled')
  final bool pushEnabled;

  @JsonKey(name: 'email_enabled')
  final bool emailEnabled;

  @JsonKey(name: 'sms_enabled')
  final bool smsEnabled;

  @JsonKey(name: 'in_app_enabled')
  final bool inAppEnabled;

  @JsonKey(name: 'sound_enabled')
  final bool soundEnabled;

  @JsonKey(name: 'vibration_enabled')
  final bool vibrationEnabled;

  @JsonKey(name: 'badge_enabled')
  final bool badgeEnabled;

  @JsonKey(name: 'quiet_hours_enabled')
  final bool quietHoursEnabled;

  @JsonKey(name: 'quiet_hours_start')
  final String? quietHoursStart;

  @JsonKey(name: 'quiet_hours_end')
  final String? quietHoursEnd;

  @JsonKey(name: 'categories')
  final Map<String, NotificationCategorySettings>? categories;

  @JsonKey(name: 'frequency')
  final String frequency;

  @JsonKey(name: 'digest_enabled')
  final bool digestEnabled;

  @JsonKey(name: 'digest_frequency')
  final String digestFrequency;

  NotificationSettings({
    this.pushEnabled = true,
    this.emailEnabled = true,
    this.smsEnabled = false,
    this.inAppEnabled = true,
    this.soundEnabled = true,
    this.vibrationEnabled = true,
    this.badgeEnabled = true,
    this.quietHoursEnabled = false,
    this.quietHoursStart,
    this.quietHoursEnd,
    this.categories,
    this.frequency = 'immediate',
    this.digestEnabled = false,
    this.digestFrequency = 'daily',
  });

  factory NotificationSettings.fromJson(Map<String, dynamic> json) => _$NotificationSettingsFromJson(json);
  Map<String, dynamic> toJson() => _$NotificationSettingsToJson(this);

  bool get hasQuietHours => quietHoursEnabled && quietHoursStart != null && quietHoursEnd != null;

  bool isInQuietHours() {
    if (!hasQuietHours) return false;
    
    final now = DateTime.now();
    final currentTime = '${now.hour.toString().padLeft(2, '0')}:${now.minute.toString().padLeft(2, '0')}';
    
    return currentTime.compareTo(quietHoursStart!) >= 0 && 
           currentTime.compareTo(quietHoursEnd!) <= 0;
  }

  NotificationCategorySettings? getCategorySettings(String category) {
    return categories?[category];
  }

  bool isCategoryEnabled(String category, String type) {
    final categorySettings = getCategorySettings(category);
    if (categorySettings == null) return true;
    
    switch (type) {
      case 'push':
        return categorySettings.pushEnabled;
      case 'email':
        return categorySettings.emailEnabled;
      case 'sms':
        return categorySettings.smsEnabled;
      case 'in_app':
        return categorySettings.inAppEnabled;
      default:
        return true;
    }
  }

  NotificationSettings copyWith({
    bool? pushEnabled,
    bool? emailEnabled,
    bool? smsEnabled,
    bool? inAppEnabled,
    bool? soundEnabled,
    bool? vibrationEnabled,
    bool? badgeEnabled,
    bool? quietHoursEnabled,
    String? quietHoursStart,
    String? quietHoursEnd,
    Map<String, NotificationCategorySettings>? categories,
    String? frequency,
    bool? digestEnabled,
    String? digestFrequency,
  }) {
    return NotificationSettings(
      pushEnabled: pushEnabled ?? this.pushEnabled,
      emailEnabled: emailEnabled ?? this.emailEnabled,
      smsEnabled: smsEnabled ?? this.smsEnabled,
      inAppEnabled: inAppEnabled ?? this.inAppEnabled,
      soundEnabled: soundEnabled ?? this.soundEnabled,
      vibrationEnabled: vibrationEnabled ?? this.vibrationEnabled,
      badgeEnabled: badgeEnabled ?? this.badgeEnabled,
      quietHoursEnabled: quietHoursEnabled ?? this.quietHoursEnabled,
      quietHoursStart: quietHoursStart ?? this.quietHoursStart,
      quietHoursEnd: quietHoursEnd ?? this.quietHoursEnd,
      categories: categories ?? this.categories,
      frequency: frequency ?? this.frequency,
      digestEnabled: digestEnabled ?? this.digestEnabled,
      digestFrequency: digestFrequency ?? this.digestFrequency,
    );
  }
}

@JsonSerializable()
class NotificationCategorySettings {
  @JsonKey(name: 'push_enabled')
  final bool pushEnabled;

  @JsonKey(name: 'email_enabled')
  final bool emailEnabled;

  @JsonKey(name: 'sms_enabled')
  final bool smsEnabled;

  @JsonKey(name: 'in_app_enabled')
  final bool inAppEnabled;

  @JsonKey(name: 'priority_filter')
  final List<String>? priorityFilter;

  NotificationCategorySettings({
    this.pushEnabled = true,
    this.emailEnabled = true,
    this.smsEnabled = false,
    this.inAppEnabled = true,
    this.priorityFilter,
  });

  factory NotificationCategorySettings.fromJson(Map<String, dynamic> json) => _$NotificationCategorySettingsFromJson(json);
  Map<String, dynamic> toJson() => _$NotificationCategorySettingsToJson(this);

  bool shouldReceiveForPriority(String priority) {
    if (priorityFilter == null || priorityFilter!.isEmpty) return true;
    return priorityFilter!.contains(priority);
  }

  NotificationCategorySettings copyWith({
    bool? pushEnabled,
    bool? emailEnabled,
    bool? smsEnabled,
    bool? inAppEnabled,
    List<String>? priorityFilter,
  }) {
    return NotificationCategorySettings(
      pushEnabled: pushEnabled ?? this.pushEnabled,
      emailEnabled: emailEnabled ?? this.emailEnabled,
      smsEnabled: smsEnabled ?? this.smsEnabled,
      inAppEnabled: inAppEnabled ?? this.inAppEnabled,
      priorityFilter: priorityFilter ?? this.priorityFilter,
    );
  }
}

@JsonSerializable()
class NotificationFilter {
  @JsonKey(name: 'category')
  final List<String>? category;

  @JsonKey(name: 'type')
  final List<String>? type;

  @JsonKey(name: 'priority')
  final List<String>? priority;

  @JsonKey(name: 'is_read')
  final bool? isRead;

  @JsonKey(name: 'is_archived')
  final bool? isArchived;

  @JsonKey(name: 'created_from')
  final DateTime? createdFrom;

  @JsonKey(name: 'created_to')
  final DateTime? createdTo;

  @JsonKey(name: 'search')
  final String? search;

  @JsonKey(name: 'tags')
  final List<String>? tags;

  NotificationFilter({
    this.category,
    this.type,
    this.priority,
    this.isRead,
    this.isArchived,
    this.createdFrom,
    this.createdTo,
    this.search,
    this.tags,
  });

  factory NotificationFilter.fromJson(Map<String, dynamic> json) => _$NotificationFilterFromJson(json);
  Map<String, dynamic> toJson() => _$NotificationFilterToJson(this);

  bool get isEmpty {
    return category == null &&
        type == null &&
        priority == null &&
        isRead == null &&
        isArchived == null &&
        createdFrom == null &&
        createdTo == null &&
        search == null &&
        tags == null;
  }

  NotificationFilter copyWith({
    List<String>? category,
    List<String>? type,
    List<String>? priority,
    bool? isRead,
    bool? isArchived,
    DateTime? createdFrom,
    DateTime? createdTo,
    String? search,
    List<String>? tags,
  }) {
    return NotificationFilter(
      category: category ?? this.category,
      type: type ?? this.type,
      priority: priority ?? this.priority,
      isRead: isRead ?? this.isRead,
      isArchived: isArchived ?? this.isArchived,
      createdFrom: createdFrom ?? this.createdFrom,
      createdTo: createdTo ?? this.createdTo,
      search: search ?? this.search,
      tags: tags ?? this.tags,
    );
  }

  NotificationFilter clear() {
    return NotificationFilter();
  }
}