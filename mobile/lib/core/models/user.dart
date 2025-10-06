import 'package:json_annotation/json_annotation.dart';
import 'package:hive/hive.dart';

part 'user.g.dart';

@JsonSerializable()
@HiveType(typeId: 0)
class User extends HiveObject {
  @HiveField(0)
  @JsonKey(name: 'id')
  final String id;

  @HiveField(1)
  @JsonKey(name: 'email')
  final String email;

  @HiveField(2)
  @JsonKey(name: 'first_name')
  final String firstName;

  @HiveField(3)
  @JsonKey(name: 'last_name')
  final String lastName;

  @HiveField(4)
  @JsonKey(name: 'phone')
  final String? phone;

  @HiveField(5)
  @JsonKey(name: 'avatar')
  final String? avatar;

  @HiveField(6)
  @JsonKey(name: 'role')
  final String role;

  @HiveField(7)
  @JsonKey(name: 'company_id')
  final String? companyId;

  @HiveField(8)
  @JsonKey(name: 'company')
  final Company? company;

  @HiveField(9)
  @JsonKey(name: 'is_active')
  final bool isActive;

  @HiveField(10)
  @JsonKey(name: 'is_verified')
  final bool isVerified;

  @HiveField(11)
  @JsonKey(name: 'last_login')
  final DateTime? lastLogin;

  @HiveField(12)
  @JsonKey(name: 'created_at')
  final DateTime createdAt;

  @HiveField(13)
  @JsonKey(name: 'updated_at')
  final DateTime updatedAt;

  @HiveField(14)
  @JsonKey(name: 'preferences')
  final UserPreferences? preferences;

  @HiveField(15)
  @JsonKey(name: 'permissions')
  final List<String>? permissions;

  @HiveField(16)
  @JsonKey(name: 'department')
  final String? department;

  @HiveField(17)
  @JsonKey(name: 'position')
  final String? position;

  @HiveField(18)
  @JsonKey(name: 'timezone')
  final String? timezone;

  @HiveField(19)
  @JsonKey(name: 'language')
  final String? language;

  @HiveField(20)
  @JsonKey(name: 'two_factor_enabled')
  final bool twoFactorEnabled;

  User({
    required this.id,
    required this.email,
    required this.firstName,
    required this.lastName,
    this.phone,
    this.avatar,
    required this.role,
    this.companyId,
    this.company,
    this.isActive = true,
    this.isVerified = false,
    this.lastLogin,
    required this.createdAt,
    required this.updatedAt,
    this.preferences,
    this.permissions,
    this.department,
    this.position,
    this.timezone,
    this.language,
    this.twoFactorEnabled = false,
  });

  factory User.fromJson(Map<String, dynamic> json) => _$UserFromJson(json);
  Map<String, dynamic> toJson() => _$UserToJson(this);

  String get fullName => '$firstName $lastName';

  String get initials {
    final firstInitial = firstName.isNotEmpty ? firstName[0].toUpperCase() : '';
    final lastInitial = lastName.isNotEmpty ? lastName[0].toUpperCase() : '';
    return '$firstInitial$lastInitial';
  }

  bool get hasAvatar => avatar != null && avatar!.isNotEmpty;

  bool get isAdmin => role == 'super_admin' || role == 'company_admin';

  bool get isManager => role == 'manager' || isAdmin;

  bool get isTechnician => role == 'technician';

  bool get isUser => role == 'user';

  bool hasPermission(String permission) {
    return permissions?.contains(permission) ?? false;
  }

  User copyWith({
    String? id,
    String? email,
    String? firstName,
    String? lastName,
    String? phone,
    String? avatar,
    String? role,
    String? companyId,
    Company? company,
    bool? isActive,
    bool? isVerified,
    DateTime? lastLogin,
    DateTime? createdAt,
    DateTime? updatedAt,
    UserPreferences? preferences,
    List<String>? permissions,
    String? department,
    String? position,
    String? timezone,
    String? language,
    bool? twoFactorEnabled,
  }) {
    return User(
      id: id ?? this.id,
      email: email ?? this.email,
      firstName: firstName ?? this.firstName,
      lastName: lastName ?? this.lastName,
      phone: phone ?? this.phone,
      avatar: avatar ?? this.avatar,
      role: role ?? this.role,
      companyId: companyId ?? this.companyId,
      company: company ?? this.company,
      isActive: isActive ?? this.isActive,
      isVerified: isVerified ?? this.isVerified,
      lastLogin: lastLogin ?? this.lastLogin,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      preferences: preferences ?? this.preferences,
      permissions: permissions ?? this.permissions,
      department: department ?? this.department,
      position: position ?? this.position,
      timezone: timezone ?? this.timezone,
      language: language ?? this.language,
      twoFactorEnabled: twoFactorEnabled ?? this.twoFactorEnabled,
    );
  }

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;
    return other is User && other.id == id;
  }

  @override
  int get hashCode => id.hashCode;

  @override
  String toString() {
    return 'User{id: $id, email: $email, fullName: $fullName, role: $role}';
  }
}

@JsonSerializable()
@HiveType(typeId: 1)
class Company extends HiveObject {
  @HiveField(0)
  @JsonKey(name: 'id')
  final String id;

  @HiveField(1)
  @JsonKey(name: 'name')
  final String name;

  @HiveField(2)
  @JsonKey(name: 'code')
  final String code;

  @HiveField(3)
  @JsonKey(name: 'logo')
  final String? logo;

  @HiveField(4)
  @JsonKey(name: 'website')
  final String? website;

  @HiveField(5)
  @JsonKey(name: 'phone')
  final String? phone;

  @HiveField(6)
  @JsonKey(name: 'email')
  final String? email;

  @HiveField(7)
  @JsonKey(name: 'address')
  final Address? address;

  @HiveField(8)
  @JsonKey(name: 'subscription_plan')
  final String subscriptionPlan;

  @HiveField(9)
  @JsonKey(name: 'subscription_expires_at')
  final DateTime? subscriptionExpiresAt;

  @HiveField(10)
  @JsonKey(name: 'is_active')
  final bool isActive;

  @HiveField(11)
  @JsonKey(name: 'created_at')
  final DateTime createdAt;

  @HiveField(12)
  @JsonKey(name: 'updated_at')
  final DateTime updatedAt;

  @HiveField(13)
  @JsonKey(name: 'settings')
  final CompanySettings? settings;

  @HiveField(14)
  @JsonKey(name: 'industry')
  final String? industry;

  @HiveField(15)
  @JsonKey(name: 'size')
  final String? size;

  @HiveField(16)
  @JsonKey(name: 'timezone')
  final String? timezone;

  @HiveField(17)
  @JsonKey(name: 'currency')
  final String? currency;

  Company({
    required this.id,
    required this.name,
    required this.code,
    this.logo,
    this.website,
    this.phone,
    this.email,
    this.address,
    required this.subscriptionPlan,
    this.subscriptionExpiresAt,
    this.isActive = true,
    required this.createdAt,
    required this.updatedAt,
    this.settings,
    this.industry,
    this.size,
    this.timezone,
    this.currency,
  });

  factory Company.fromJson(Map<String, dynamic> json) => _$CompanyFromJson(json);
  Map<String, dynamic> toJson() => _$CompanyToJson(this);

  bool get hasLogo => logo != null && logo!.isNotEmpty;

  bool get isSubscriptionActive {
    if (subscriptionExpiresAt == null) return true;
    return DateTime.now().isBefore(subscriptionExpiresAt!);
  }

  Company copyWith({
    String? id,
    String? name,
    String? code,
    String? logo,
    String? website,
    String? phone,
    String? email,
    Address? address,
    String? subscriptionPlan,
    DateTime? subscriptionExpiresAt,
    bool? isActive,
    DateTime? createdAt,
    DateTime? updatedAt,
    CompanySettings? settings,
    String? industry,
    String? size,
    String? timezone,
    String? currency,
  }) {
    return Company(
      id: id ?? this.id,
      name: name ?? this.name,
      code: code ?? this.code,
      logo: logo ?? this.logo,
      website: website ?? this.website,
      phone: phone ?? this.phone,
      email: email ?? this.email,
      address: address ?? this.address,
      subscriptionPlan: subscriptionPlan ?? this.subscriptionPlan,
      subscriptionExpiresAt: subscriptionExpiresAt ?? this.subscriptionExpiresAt,
      isActive: isActive ?? this.isActive,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      settings: settings ?? this.settings,
      industry: industry ?? this.industry,
      size: size ?? this.size,
      timezone: timezone ?? this.timezone,
      currency: currency ?? this.currency,
    );
  }

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;
    return other is Company && other.id == id;
  }

  @override
  int get hashCode => id.hashCode;

  @override
  String toString() {
    return 'Company{id: $id, name: $name, code: $code}';
  }
}

@JsonSerializable()
@HiveType(typeId: 2)
class UserPreferences extends HiveObject {
  @HiveField(0)
  @JsonKey(name: 'theme')
  final String theme;

  @HiveField(1)
  @JsonKey(name: 'language')
  final String language;

  @HiveField(2)
  @JsonKey(name: 'notifications_enabled')
  final bool notificationsEnabled;

  @HiveField(3)
  @JsonKey(name: 'email_notifications')
  final bool emailNotifications;

  @HiveField(4)
  @JsonKey(name: 'push_notifications')
  final bool pushNotifications;

  @HiveField(5)
  @JsonKey(name: 'sms_notifications')
  final bool smsNotifications;

  @HiveField(6)
  @JsonKey(name: 'sound_enabled')
  final bool soundEnabled;

  @HiveField(7)
  @JsonKey(name: 'vibration_enabled')
  final bool vibrationEnabled;

  @HiveField(8)
  @JsonKey(name: 'biometric_enabled')
  final bool biometricEnabled;

  @HiveField(9)
  @JsonKey(name: 'auto_logout_minutes')
  final int autoLogoutMinutes;

  @HiveField(10)
  @JsonKey(name: 'date_format')
  final String dateFormat;

  @HiveField(11)
  @JsonKey(name: 'time_format')
  final String timeFormat;

  @HiveField(12)
  @JsonKey(name: 'currency_format')
  final String currencyFormat;

  UserPreferences({
    this.theme = 'system',
    this.language = 'en',
    this.notificationsEnabled = true,
    this.emailNotifications = true,
    this.pushNotifications = true,
    this.smsNotifications = false,
    this.soundEnabled = true,
    this.vibrationEnabled = true,
    this.biometricEnabled = false,
    this.autoLogoutMinutes = 30,
    this.dateFormat = 'MMM dd, yyyy',
    this.timeFormat = '12',
    this.currencyFormat = 'USD',
  });

  factory UserPreferences.fromJson(Map<String, dynamic> json) => _$UserPreferencesFromJson(json);
  Map<String, dynamic> toJson() => _$UserPreferencesToJson(this);

  UserPreferences copyWith({
    String? theme,
    String? language,
    bool? notificationsEnabled,
    bool? emailNotifications,
    bool? pushNotifications,
    bool? smsNotifications,
    bool? soundEnabled,
    bool? vibrationEnabled,
    bool? biometricEnabled,
    int? autoLogoutMinutes,
    String? dateFormat,
    String? timeFormat,
    String? currencyFormat,
  }) {
    return UserPreferences(
      theme: theme ?? this.theme,
      language: language ?? this.language,
      notificationsEnabled: notificationsEnabled ?? this.notificationsEnabled,
      emailNotifications: emailNotifications ?? this.emailNotifications,
      pushNotifications: pushNotifications ?? this.pushNotifications,
      smsNotifications: smsNotifications ?? this.smsNotifications,
      soundEnabled: soundEnabled ?? this.soundEnabled,
      vibrationEnabled: vibrationEnabled ?? this.vibrationEnabled,
      biometricEnabled: biometricEnabled ?? this.biometricEnabled,
      autoLogoutMinutes: autoLogoutMinutes ?? this.autoLogoutMinutes,
      dateFormat: dateFormat ?? this.dateFormat,
      timeFormat: timeFormat ?? this.timeFormat,
      currencyFormat: currencyFormat ?? this.currencyFormat,
    );
  }
}

@JsonSerializable()
@HiveType(typeId: 3)
class CompanySettings extends HiveObject {
  @HiveField(0)
  @JsonKey(name: 'allow_user_registration')
  final bool allowUserRegistration;

  @HiveField(1)
  @JsonKey(name: 'require_email_verification')
  final bool requireEmailVerification;

  @HiveField(2)
  @JsonKey(name: 'enable_two_factor')
  final bool enableTwoFactor;

  @HiveField(3)
  @JsonKey(name: 'session_timeout_minutes')
  final int sessionTimeoutMinutes;

  @HiveField(4)
  @JsonKey(name: 'max_file_size_mb')
  final int maxFileSizeMb;

  @HiveField(5)
  @JsonKey(name: 'allowed_file_types')
  final List<String> allowedFileTypes;

  @HiveField(6)
  @JsonKey(name: 'business_hours')
  final BusinessHours? businessHours;

  @HiveField(7)
  @JsonKey(name: 'auto_assign_tickets')
  final bool autoAssignTickets;

  @HiveField(8)
  @JsonKey(name: 'ticket_prefix')
  final String ticketPrefix;

  @HiveField(9)
  @JsonKey(name: 'invoice_prefix')
  final String invoicePrefix;

  @HiveField(10)
  @JsonKey(name: 'default_priority')
  final String defaultPriority;

  @HiveField(11)
  @JsonKey(name: 'sla_hours')
  final Map<String, int> slaHours;

  CompanySettings({
    this.allowUserRegistration = true,
    this.requireEmailVerification = true,
    this.enableTwoFactor = false,
    this.sessionTimeoutMinutes = 480,
    this.maxFileSizeMb = 10,
    this.allowedFileTypes = const ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png'],
    this.businessHours,
    this.autoAssignTickets = false,
    this.ticketPrefix = 'TKT',
    this.invoicePrefix = 'INV',
    this.defaultPriority = 'medium',
    this.slaHours = const {
      'low': 72,
      'medium': 48,
      'high': 24,
      'urgent': 8,
      'critical': 4,
    },
  });

  factory CompanySettings.fromJson(Map<String, dynamic> json) => _$CompanySettingsFromJson(json);
  Map<String, dynamic> toJson() => _$CompanySettingsToJson(this);

  CompanySettings copyWith({
    bool? allowUserRegistration,
    bool? requireEmailVerification,
    bool? enableTwoFactor,
    int? sessionTimeoutMinutes,
    int? maxFileSizeMb,
    List<String>? allowedFileTypes,
    BusinessHours? businessHours,
    bool? autoAssignTickets,
    String? ticketPrefix,
    String? invoicePrefix,
    String? defaultPriority,
    Map<String, int>? slaHours,
  }) {
    return CompanySettings(
      allowUserRegistration: allowUserRegistration ?? this.allowUserRegistration,
      requireEmailVerification: requireEmailVerification ?? this.requireEmailVerification,
      enableTwoFactor: enableTwoFactor ?? this.enableTwoFactor,
      sessionTimeoutMinutes: sessionTimeoutMinutes ?? this.sessionTimeoutMinutes,
      maxFileSizeMb: maxFileSizeMb ?? this.maxFileSizeMb,
      allowedFileTypes: allowedFileTypes ?? this.allowedFileTypes,
      businessHours: businessHours ?? this.businessHours,
      autoAssignTickets: autoAssignTickets ?? this.autoAssignTickets,
      ticketPrefix: ticketPrefix ?? this.ticketPrefix,
      invoicePrefix: invoicePrefix ?? this.invoicePrefix,
      defaultPriority: defaultPriority ?? this.defaultPriority,
      slaHours: slaHours ?? this.slaHours,
    );
  }
}

@JsonSerializable()
@HiveType(typeId: 4)
class Address extends HiveObject {
  @HiveField(0)
  @JsonKey(name: 'street')
  final String? street;

  @HiveField(1)
  @JsonKey(name: 'city')
  final String? city;

  @HiveField(2)
  @JsonKey(name: 'state')
  final String? state;

  @HiveField(3)
  @JsonKey(name: 'postal_code')
  final String? postalCode;

  @HiveField(4)
  @JsonKey(name: 'country')
  final String? country;

  @HiveField(5)
  @JsonKey(name: 'latitude')
  final double? latitude;

  @HiveField(6)
  @JsonKey(name: 'longitude')
  final double? longitude;

  Address({
    this.street,
    this.city,
    this.state,
    this.postalCode,
    this.country,
    this.latitude,
    this.longitude,
  });

  factory Address.fromJson(Map<String, dynamic> json) => _$AddressFromJson(json);
  Map<String, dynamic> toJson() => _$AddressToJson(this);

  String get fullAddress {
    final parts = <String>[];
    if (street?.isNotEmpty == true) parts.add(street!);
    if (city?.isNotEmpty == true) parts.add(city!);
    if (state?.isNotEmpty == true) parts.add(state!);
    if (postalCode?.isNotEmpty == true) parts.add(postalCode!);
    if (country?.isNotEmpty == true) parts.add(country!);
    return parts.join(', ');
  }

  bool get hasCoordinates => latitude != null && longitude != null;

  Address copyWith({
    String? street,
    String? city,
    String? state,
    String? postalCode,
    String? country,
    double? latitude,
    double? longitude,
  }) {
    return Address(
      street: street ?? this.street,
      city: city ?? this.city,
      state: state ?? this.state,
      postalCode: postalCode ?? this.postalCode,
      country: country ?? this.country,
      latitude: latitude ?? this.latitude,
      longitude: longitude ?? this.longitude,
    );
  }
}

@JsonSerializable()
@HiveType(typeId: 5)
class BusinessHours extends HiveObject {
  @HiveField(0)
  @JsonKey(name: 'monday')
  final DayHours? monday;

  @HiveField(1)
  @JsonKey(name: 'tuesday')
  final DayHours? tuesday;

  @HiveField(2)
  @JsonKey(name: 'wednesday')
  final DayHours? wednesday;

  @HiveField(3)
  @JsonKey(name: 'thursday')
  final DayHours? thursday;

  @HiveField(4)
  @JsonKey(name: 'friday')
  final DayHours? friday;

  @HiveField(5)
  @JsonKey(name: 'saturday')
  final DayHours? saturday;

  @HiveField(6)
  @JsonKey(name: 'sunday')
  final DayHours? sunday;

  @HiveField(7)
  @JsonKey(name: 'timezone')
  final String timezone;

  BusinessHours({
    this.monday,
    this.tuesday,
    this.wednesday,
    this.thursday,
    this.friday,
    this.saturday,
    this.sunday,
    this.timezone = 'UTC',
  });

  factory BusinessHours.fromJson(Map<String, dynamic> json) => _$BusinessHoursFromJson(json);
  Map<String, dynamic> toJson() => _$BusinessHoursToJson(this);

  DayHours? getDayHours(int weekday) {
    switch (weekday) {
      case DateTime.monday:
        return monday;
      case DateTime.tuesday:
        return tuesday;
      case DateTime.wednesday:
        return wednesday;
      case DateTime.thursday:
        return thursday;
      case DateTime.friday:
        return friday;
      case DateTime.saturday:
        return saturday;
      case DateTime.sunday:
        return sunday;
      default:
        return null;
    }
  }

  bool isBusinessDay(DateTime date) {
    final dayHours = getDayHours(date.weekday);
    return dayHours?.isOpen == true;
  }

  bool isBusinessHour(DateTime dateTime) {
    final dayHours = getDayHours(dateTime.weekday);
    if (dayHours?.isOpen != true) return false;

    final time = TimeOfDay.fromDateTime(dateTime);
    return dayHours!.isWithinHours(time);
  }
}

@JsonSerializable()
@HiveType(typeId: 6)
class DayHours extends HiveObject {
  @HiveField(0)
  @JsonKey(name: 'is_open')
  final bool isOpen;

  @HiveField(1)
  @JsonKey(name: 'open_time')
  final String? openTime;

  @HiveField(2)
  @JsonKey(name: 'close_time')
  final String? closeTime;

  DayHours({
    this.isOpen = false,
    this.openTime,
    this.closeTime,
  });

  factory DayHours.fromJson(Map<String, dynamic> json) => _$DayHoursFromJson(json);
  Map<String, dynamic> toJson() => _$DayHoursToJson(this);

  TimeOfDay? get openTimeOfDay {
    if (openTime == null) return null;
    final parts = openTime!.split(':');
    return TimeOfDay(hour: int.parse(parts[0]), minute: int.parse(parts[1]));
  }

  TimeOfDay? get closeTimeOfDay {
    if (closeTime == null) return null;
    final parts = closeTime!.split(':');
    return TimeOfDay(hour: int.parse(parts[0]), minute: int.parse(parts[1]));
  }

  bool isWithinHours(TimeOfDay time) {
    if (!isOpen || openTimeOfDay == null || closeTimeOfDay == null) return false;

    final timeMinutes = time.hour * 60 + time.minute;
    final openMinutes = openTimeOfDay!.hour * 60 + openTimeOfDay!.minute;
    final closeMinutes = closeTimeOfDay!.hour * 60 + closeTimeOfDay!.minute;

    return timeMinutes >= openMinutes && timeMinutes <= closeMinutes;
  }
}