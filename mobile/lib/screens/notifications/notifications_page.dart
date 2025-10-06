import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:easy_localization/easy_localization.dart';
import '../../core/models/notification.dart';
import '../../core/providers/auth_provider.dart';
import '../../core/theme/app_theme.dart';

// Define enums for the notification page since the model uses strings
enum NotificationCategory {
  ticket,
  invoice,
  system,
  user,
  company;

  String get displayName {
    switch (this) {
      case NotificationCategory.ticket:
        return 'notifications.category.ticket';
      case NotificationCategory.invoice:
        return 'notifications.category.invoice';
      case NotificationCategory.system:
        return 'notifications.category.system';
      case NotificationCategory.user:
        return 'notifications.category.user';
      case NotificationCategory.company:
        return 'notifications.category.company';
    }
  }
}

enum NotificationPriority {
  low,
  normal,
  high,
  urgent;

  String get displayName {
    switch (this) {
      case NotificationPriority.low:
        return 'notifications.priority.low';
      case NotificationPriority.normal:
        return 'notifications.priority.normal';
      case NotificationPriority.high:
        return 'notifications.priority.high';
      case NotificationPriority.urgent:
        return 'notifications.priority.urgent';
    }
  }
}

enum NotificationType {
  info,
  success,
  warning,
  error,
  reminder,
  update,
  message,
  alert;

  String get displayName {
    switch (this) {
      case NotificationType.info:
        return 'notifications.type.info';
      case NotificationType.success:
        return 'notifications.type.success';
      case NotificationType.warning:
        return 'notifications.type.warning';
      case NotificationType.error:
        return 'notifications.type.error';
      case NotificationType.reminder:
        return 'notifications.type.reminder';
      case NotificationType.update:
        return 'notifications.type.update';
      case NotificationType.message:
        return 'notifications.type.message';
      case NotificationType.alert:
        return 'notifications.type.alert';
    }
  }
}

class NotificationFilter {
  final NotificationCategory? category;
  final NotificationType? type;
  final NotificationPriority? priority;
  final bool? isRead;
  final bool? isArchived;

  const NotificationFilter({
    this.category,
    this.type,
    this.priority,
    this.isRead,
    this.isArchived,
  });

  NotificationFilter copyWith({
    NotificationCategory? category,
    NotificationType? type,
    NotificationPriority? priority,
    bool? isRead,
    bool? isArchived,
  }) {
    return NotificationFilter(
      category: category ?? this.category,
      type: type ?? this.type,
      priority: priority ?? this.priority,
      isRead: isRead ?? this.isRead,
      isArchived: isArchived ?? this.isArchived,
    );
  }
}

class NotificationsPage extends ConsumerStatefulWidget {
  const NotificationsPage({super.key});

  @override
  ConsumerState<NotificationsPage> createState() => _NotificationsPageState();
}

class _NotificationsPageState extends ConsumerState<NotificationsPage>
    with TickerProviderStateMixin {
  final _scrollController = ScrollController();
  
  late TabController _tabController;
  late AnimationController _animationController;
  late Animation<double> _fadeAnimation;
  
  List<AppNotification> _notifications = [];
  List<AppNotification> _filteredNotifications = [];
  NotificationFilter _currentFilter = NotificationFilter();
  bool _isLoading = true;
  bool _hasUnread = false;

  @override
  void initState() {
    super.initState();
    _initializeControllers();
    _loadNotifications();
  }

  void _initializeControllers() {
    _tabController = TabController(length: 4, vsync: this);
    _animationController = AnimationController(
      duration: const Duration(milliseconds: 600),
      vsync: this,
    );

    _fadeAnimation = Tween<double>(
      begin: 0.0,
      end: 1.0,
    ).animate(CurvedAnimation(
      parent: _animationController,
      curve: Curves.easeOut,
    ));

    _tabController.addListener(_onTabChanged);
    _animationController.forward();
  }

  @override
  void dispose() {
    _scrollController.dispose();
    _tabController.dispose();
    _animationController.dispose();
    super.dispose();
  }

  void _onTabChanged() {
    final categories = [
      null, // All
      NotificationCategory.ticket,
      NotificationCategory.invoice,
      NotificationCategory.system,
    ];

    setState(() {
      _currentFilter = _currentFilter.copyWith(
        category: categories[_tabController.index],
      );
    });
    _applyFilters();
  }

  Future<void> _loadNotifications() async {
    setState(() {
      _isLoading = true;
    });

    try {
      // Simulate API call
      await Future.delayed(const Duration(seconds: 1));
      
      final user = ref.read(currentUserProvider);
      final company = ref.read(currentCompanyProvider);
      
      _notifications = _generateMockNotifications(user?.id ?? '', company?.id ?? '');
      _hasUnread = _notifications.any((n) => !n.isRead);
      _applyFilters();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('notifications.load_error'.tr(args: [e.toString()])),
            backgroundColor: Colors.red,
          ),
        );
      }
    } finally {
      if (mounted) {
        setState(() {
          _isLoading = false;
        });
      }
    }
  }

  List<AppNotification> _generateMockNotifications(String userId, String companyId) {
    final now = DateTime.now();
    return List.generate(25, (index) {
      final categories = ['ticket', 'invoice', 'system', 'user', 'company'];
      final types = ['info', 'success', 'warning', 'error', 'reminder', 'update', 'message', 'alert'];
      final priorities = ['low', 'normal', 'high', 'urgent'];
      
      final category = categories[index % categories.length];
      final type = types[index % types.length];
      final priority = priorities[index % priorities.length];
      
      return AppNotification(
        id: 'notif_${index + 1}',
        title: _getNotificationTitle(category, type, index),
        body: _getNotificationBody(category, type, index),
        type: type,
        category: category,
        priority: priority,
        userId: userId,
        companyId: companyId,
        data: {
          'entityId': 'entity_${index + 1}',
          'entityType': category,
        },
        actionUrl: '/app/$category/entity_${index + 1}',
        isRead: index % 3 == 0, // Some notifications are read
        isArchived: index % 10 == 0, // Some notifications are archived
        createdAt: now.subtract(Duration(hours: index * 2)),
        updatedAt: now.subtract(Duration(hours: index * 2)),
        imageUrl: category == 'ticket' ? 'https://via.placeholder.com/50' : null,
        iconUrl: 'https://via.placeholder.com/24',
        sound: priority == 'high' ? 'default' : null,
        badgeCount: index % 5,
        channelId: 'channel_$category',
        groupId: 'group_$category',
        tags: ['tag_${index % 3}'],
        metadata: {
          'source': 'mobile_app',
          'version': '1.0.0',
        },
      );
    });
  }

  String _getNotificationTitle(String category, String type, int index) {
    switch (category) {
      case 'ticket':
        return 'notifications.ticket_title'.tr(args: ['TKT-${1000 + index}']);
      case 'invoice':
        return 'notifications.invoice_title'.tr(args: ['INV-${1000 + index}']);
      case 'system':
        return 'notifications.system_title'.tr();
      case 'user':
        return 'notifications.user_title'.tr();
      case 'company':
        return 'notifications.company_title'.tr();
      default:
        return 'notifications.default_title'.tr();
    }
  }

  String _getNotificationBody(String category, String type, int index) {
    switch (category) {
      case 'ticket':
        return 'notifications.ticket_body'.tr(args: ['Customer ${index % 5 + 1}']);
      case 'invoice':
        return 'notifications.invoice_body'.tr(args: ['\$${(1000 + index * 100).toStringAsFixed(2)}']);
      case 'system':
        return 'notifications.system_body'.tr();
      case 'user':
        return 'notifications.user_body'.tr();
      case 'company':
        return 'notifications.company_body'.tr();
      default:
        return 'notifications.default_body'.tr();
    }
  }

  void _applyFilters() {
    setState(() {
      _filteredNotifications = _notifications.where((notification) {
        // Category filter
        if (_currentFilter.category != null && notification.category != _currentFilter.category!.name) {
          return false;
        }

        // Type filter
        if (_currentFilter.type != null && notification.type != _currentFilter.type!.name) {
          return false;
        }

        // Priority filter
        if (_currentFilter.priority != null && notification.priority != _currentFilter.priority!.name) {
          return false;
        }

        // Read status filter
        if (_currentFilter.isRead != null && notification.isRead != _currentFilter.isRead) {
          return false;
        }

        // Archived status filter
        if (_currentFilter.isArchived != null && notification.isArchived != _currentFilter.isArchived) {
          return false;
        }

        return true;
      }).toList();

      // Sort by creation date (newest first)
      _filteredNotifications.sort((a, b) => b.createdAt.compareTo(a.createdAt));
    });
  }

  void _showFilterDialog() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (context) => _FilterBottomSheet(
        currentFilter: _currentFilter,
        onFilterChanged: (filter) {
          setState(() {
            _currentFilter = filter;
          });
          _applyFilters();
        },
      ),
    );
  }

  Future<void> _refreshNotifications() async {
    await _loadNotifications();
  }

  void _markAllAsRead() async {
    try {
      // Simulate API call
      await Future.delayed(const Duration(milliseconds: 500));
      
      setState(() {
        for (var notification in _notifications) {
          notification.isRead = true;
        }
        _hasUnread = false;
      });
      _applyFilters();

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('notifications.mark_all_read_success'.tr()),
          backgroundColor: Colors.green,
        ),
      );
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('notifications.mark_all_read_error'.tr(args: [e.toString()])),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  void _clearAll() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('notifications.clear_all_title'.tr()),
        content: Text('notifications.clear_all_message'.tr()),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: Text('common.cancel'.tr()),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(context, true),
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.red,
              foregroundColor: Colors.white,
            ),
            child: Text('common.clear'.tr()),
          ),
        ],
      ),
    );

    if (confirmed == true) {
      try {
        // Simulate API call
        await Future.delayed(const Duration(milliseconds: 500));
        
        setState(() {
          _notifications.clear();
          _hasUnread = false;
        });
        _applyFilters();

        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('notifications.clear_all_success'.tr()),
            backgroundColor: Colors.green,
          ),
        );
      } catch (e) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('notifications.clear_all_error'.tr(args: [e.toString()])),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  void _onNotificationTap(AppNotification notification) {
    if (!notification.isRead) {
      _markAsRead(notification);
    }
    
    // Navigate to the relevant screen based on notification data
    if (notification.actionUrl != null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('notifications.navigate_to'.tr(args: [notification.actionUrl!])),
          backgroundColor: Colors.blue,
        ),
      );
    }
  }

  void _markAsRead(AppNotification notification) async {
    try {
      // Simulate API call
      await Future.delayed(const Duration(milliseconds: 200));
      
      setState(() {
        notification.isRead = true;
        _hasUnread = _notifications.any((n) => !n.isRead);
      });
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('notifications.mark_read_error'.tr(args: [e.toString()])),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  void _archiveNotification(AppNotification notification) async {
    try {
      // Simulate API call
      await Future.delayed(const Duration(milliseconds: 200));
      
      setState(() {
        notification.isArchived = true;
      });
      _applyFilters();

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('notifications.archive_success'.tr()),
          backgroundColor: Colors.green,
          action: SnackBarAction(
            label: 'common.undo'.tr(),
            onPressed: () {
              setState(() {
                notification.isArchived = false;
              });
              _applyFilters();
            },
          ),
        ),
      );
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('notifications.archive_error'.tr(args: [e.toString()])),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  void _deleteNotification(AppNotification notification) async {
    try {
      // Simulate API call
      await Future.delayed(const Duration(milliseconds: 200));
      
      setState(() {
        _notifications.remove(notification);
        _hasUnread = _notifications.any((n) => !n.isRead);
      });
      _applyFilters();

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('notifications.delete_success'.tr()),
          backgroundColor: Colors.green,
        ),
      );
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('notifications.delete_error'.tr(args: [e.toString()])),
          backgroundColor: Colors.red,
        ),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('notifications.title'.tr()),
        bottom: TabBar(
          controller: _tabController,
          isScrollable: true,
          tabs: [
            Tab(text: 'notifications.all'.tr()),
            Tab(text: 'notifications.tickets'.tr()),
            Tab(text: 'notifications.invoices'.tr()),
            Tab(text: 'notifications.system'.tr()),
          ],
        ),
        actions: [
          if (_hasUnread)
            IconButton(
              icon: const Icon(Icons.mark_email_read),
              onPressed: _markAllAsRead,
              tooltip: 'notifications.mark_all_read'.tr(),
            ),
          PopupMenuButton<String>(
            onSelected: (value) {
              switch (value) {
                case 'filter':
                  _showFilterDialog();
                  break;
                case 'clear':
                  _clearAll();
                  break;
                case 'settings':
                  _showNotificationSettings();
                  break;
              }
            },
            itemBuilder: (context) => [
              PopupMenuItem(
                value: 'filter',
                child: Row(
                  children: [
                    const Icon(Icons.filter_list),
                    SizedBox(width: 12.w),
                    Text('notifications.filter'.tr()),
                  ],
                ),
              ),
              PopupMenuItem(
                value: 'clear',
                child: Row(
                  children: [
                    const Icon(Icons.clear_all),
                    SizedBox(width: 12.w),
                    Text('notifications.clear_all'.tr()),
                  ],
                ),
              ),
              PopupMenuItem(
                value: 'settings',
                child: Row(
                  children: [
                    const Icon(Icons.settings),
                    SizedBox(width: 12.w),
                    Text('notifications.settings'.tr()),
                  ],
                ),
              ),
            ],
          ),
        ],
      ),
      body: AnimatedBuilder(
        animation: _animationController,
        builder: (context, child) {
          return FadeTransition(
            opacity: _fadeAnimation,
            child: _isLoading
                ? const Center(child: CircularProgressIndicator())
                : _filteredNotifications.isEmpty
                    ? _buildEmptyState()
                    : RefreshIndicator(
                        onRefresh: _refreshNotifications,
                        child: ListView.builder(
                          controller: _scrollController,
                          padding: EdgeInsets.symmetric(horizontal: 16.w),
                          itemCount: _filteredNotifications.length,
                          itemBuilder: (context, index) {
                            final notification = _filteredNotifications[index];
                            return _NotificationCard(
                              notification: notification,
                              onTap: () => _onNotificationTap(notification),
                              onArchive: () => _archiveNotification(notification),
                              onDelete: () => _deleteNotification(notification),
                            );
                          },
                        ),
                      ),
          );
        },
      ),
    );
  }

  Widget _buildEmptyState() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(
            Icons.notifications_none,
            size: 64.w,
            color: Theme.of(context).colorScheme.outline,
          ),
          SizedBox(height: 16.h),
          Text(
            'notifications.empty_title'.tr(),
            style: TextStyle(
              fontSize: 18.sp,
              fontWeight: FontWeight.w600,
              color: Theme.of(context).colorScheme.onSurface,
            ),
          ),
          SizedBox(height: 8.h),
          Text(
            'notifications.empty_subtitle'.tr(),
            style: TextStyle(
              fontSize: 14.sp,
              color: Theme.of(context).colorScheme.onSurface.withOpacity(0.6),
            ),
            textAlign: TextAlign.center,
          ),
        ],
      ),
    );
  }

  void _showNotificationSettings() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('notifications.settings_coming_soon'.tr()),
        backgroundColor: Colors.blue,
      ),
    );
  }
}

class _NotificationCard extends StatelessWidget {
  final AppNotification notification;
  final VoidCallback onTap;
  final VoidCallback onArchive;
  final VoidCallback onDelete;

  const _NotificationCard({
    required this.notification,
    required this.onTap,
    required this.onArchive,
    required this.onDelete,
  });

  @override
  Widget build(BuildContext context) {
    return Dismissible(
      key: Key(notification.id),
      background: Container(
        margin: EdgeInsets.only(bottom: 12.h),
        decoration: BoxDecoration(
          color: Colors.blue,
          borderRadius: BorderRadius.circular(12.r),
        ),
        alignment: Alignment.centerLeft,
        padding: EdgeInsets.only(left: 20.w),
        child: const Icon(
          Icons.archive,
          color: Colors.white,
        ),
      ),
      secondaryBackground: Container(
        margin: EdgeInsets.only(bottom: 12.h),
        decoration: BoxDecoration(
          color: Colors.red,
          borderRadius: BorderRadius.circular(12.r),
        ),
        alignment: Alignment.centerRight,
        padding: EdgeInsets.only(right: 20.w),
        child: const Icon(
          Icons.delete,
          color: Colors.white,
        ),
      ),
      onDismissed: (direction) {
        if (direction == DismissDirection.startToEnd) {
          onArchive();
        } else {
          onDelete();
        }
      },
      child: Card(
        margin: EdgeInsets.only(bottom: 12.h),
        elevation: notification.isRead ? 1 : 3,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12.r),
          side: notification.isRead
              ? BorderSide.none
              : BorderSide(
                  color: Theme.of(context).colorScheme.primary.withOpacity(0.3),
                  width: 1,
                ),
        ),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(12.r),
          child: Padding(
            padding: EdgeInsets.all(16.w),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Notification icon/image
                Container(
                  width: 40.w,
                  height: 40.w,
                  decoration: BoxDecoration(
                    color: _getCategoryColor(notification.category).withOpacity(0.1),
                    borderRadius: BorderRadius.circular(20.r),
                  ),
                  child: Icon(
                    _getCategoryIcon(notification.category),
                    color: _getCategoryColor(notification.category),
                    size: 20.w,
                  ),
                ),
                
                SizedBox(width: 12.w),
                
                // Notification content
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              notification.title,
                              style: TextStyle(
                                fontSize: 14.sp,
                                fontWeight: notification.isRead ? FontWeight.w500 : FontWeight.w600,
                                color: Theme.of(context).colorScheme.onSurface,
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          if (!notification.isRead)
                            Container(
                              width: 8.w,
                              height: 8.w,
                              decoration: BoxDecoration(
                                color: Theme.of(context).colorScheme.primary,
                                borderRadius: BorderRadius.circular(4.r),
                              ),
                            ),
                        ],
                      ),
                      
                      SizedBox(height: 4.h),
                      
                      Text(
                        notification.body,
                        style: TextStyle(
                          fontSize: 12.sp,
                          color: Theme.of(context).colorScheme.onSurface.withOpacity(0.7),
                        ),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                      
                      SizedBox(height: 8.h),
                      
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceBetween,
                        children: [
                          Row(
                            children: [
                              _PriorityChip(priority: notification.priority),
                              SizedBox(width: 8.w),
                              _CategoryChip(category: notification.category),
                            ],
                          ),
                          Text(
                            _formatTime(notification.createdAt),
                            style: TextStyle(
                              fontSize: 11.sp,
                              color: Theme.of(context).colorScheme.onSurface.withOpacity(0.5),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Color _getCategoryColor(String category) {
    switch (category) {
      case 'ticket':
        return Colors.blue;
      case 'invoice':
        return Colors.green;
      case 'system':
        return Colors.orange;
      case 'user':
        return Colors.purple;
      case 'company':
        return Colors.teal;
      default:
        return Colors.grey;
    }
  }

  IconData _getCategoryIcon(String category) {
    switch (category) {
      case 'ticket':
        return Icons.support_agent;
      case 'invoice':
        return Icons.receipt;
      case 'system':
        return Icons.settings;
      case 'user':
        return Icons.person;
      case 'company':
        return Icons.business;
      default:
        return Icons.notifications;
    }
  }

  String _formatTime(DateTime dateTime) {
    final now = DateTime.now();
    final difference = now.difference(dateTime);

    if (difference.inMinutes < 1) {
      return 'notifications.just_now'.tr();
    } else if (difference.inHours < 1) {
      return 'notifications.minutes_ago'.tr(args: [difference.inMinutes.toString()]);
    } else if (difference.inDays < 1) {
      return 'notifications.hours_ago'.tr(args: [difference.inHours.toString()]);
    } else if (difference.inDays < 7) {
      return 'notifications.days_ago'.tr(args: [difference.inDays.toString()]);
    } else {
      return DateFormat('MMM dd').format(dateTime);
    }
  }
}

class _PriorityChip extends StatelessWidget {
  final String priority;

  const _PriorityChip({required this.priority});

  @override
  Widget build(BuildContext context) {
    final color = _getPriorityColor(priority);
    
    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: 8.w,
        vertical: 4.h,
      ),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(12.r),
        border: Border.all(
          color: color.withOpacity(0.3),
          width: 0.5,
        ),
      ),
      child: Text(
        'notifications.priority.$priority'.tr(),
        style: TextStyle(
          fontSize: 10.sp,
          fontWeight: FontWeight.w500,
          color: color,
        ),
      ),
    );
  }

  Color _getPriorityColor(String priority) {
    switch (priority) {
      case 'low':
        return Colors.green;
      case 'normal':
        return Colors.blue;
      case 'high':
        return Colors.orange;
      case 'urgent':
        return Colors.red;
      default:
        return Colors.grey;
    }
  }
}

class _CategoryChip extends StatelessWidget {
  final String category;

  const _CategoryChip({required this.category});

  @override
  Widget build(BuildContext context) {
    final color = _getCategoryColor(category);
    
    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: 8.w,
        vertical: 4.h,
      ),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(12.r),
        border: Border.all(
          color: color.withOpacity(0.3),
          width: 0.5,
        ),
      ),
      child: Text(
        'notifications.category.$category'.tr(),
        style: TextStyle(
          fontSize: 10.sp,
          fontWeight: FontWeight.w500,
          color: color,
        ),
      ),
    );
  }

  Color _getCategoryColor(String category) {
    switch (category) {
      case 'ticket':
        return Colors.blue;
      case 'invoice':
        return Colors.green;
      case 'system':
        return Colors.orange;
      case 'user':
        return Colors.purple;
      case 'company':
        return Colors.teal;
      default:
        return Colors.grey;
    }
  }
}

class _FilterBottomSheet extends StatefulWidget {
  final NotificationFilter currentFilter;
  final Function(NotificationFilter) onFilterChanged;

  const _FilterBottomSheet({
    required this.currentFilter,
    required this.onFilterChanged,
  });

  @override
  State<_FilterBottomSheet> createState() => _FilterBottomSheetState();
}

class _FilterBottomSheetState extends State<_FilterBottomSheet> {
  late NotificationFilter _filter;

  @override
  void initState() {
    super.initState();
    _filter = widget.currentFilter;
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: Theme.of(context).colorScheme.surface,
        borderRadius: BorderRadius.vertical(
          top: Radius.circular(20.r),
        ),
      ),
      padding: EdgeInsets.all(24.w),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'notifications.filter_title'.tr(),
                style: TextStyle(
                  fontSize: 18.sp,
                  fontWeight: FontWeight.w600,
                ),
              ),
              TextButton(
                onPressed: () {
                  setState(() {
                    _filter = NotificationFilter();
                  });
                },
                child: Text('notifications.clear_filters'.tr()),
              ),
            ],
          ),
          SizedBox(height: 24.h),
          
          // Priority filter
          Text(
            'notifications.priority'.tr(),
            style: TextStyle(
              fontSize: 16.sp,
              fontWeight: FontWeight.w500,
            ),
          ),
          SizedBox(height: 12.h),
          Wrap(
            spacing: 8.w,
            children: [
              FilterChip(
                label: Text('notifications.all_priorities'.tr()),
                selected: _filter.priority == null,
                onSelected: (selected) {
                  setState(() {
                    _filter = _filter.copyWith(priority: null);
                  });
                },
              ),
              ...NotificationPriority.values.map((priority) {
                return FilterChip(
                  label: Text(priority.displayName.tr()),
                  selected: _filter.priority == priority,
                  onSelected: (selected) {
                    setState(() {
                      _filter = _filter.copyWith(
                        priority: selected ? priority : null,
                      );
                    });
                  },
                );
              }),
            ],
          ),
          
          SizedBox(height: 24.h),
          
          // Read status filter
          Text(
            'notifications.read_status'.tr(),
            style: TextStyle(
              fontSize: 16.sp,
              fontWeight: FontWeight.w500,
            ),
          ),
          SizedBox(height: 12.h),
          Wrap(
            spacing: 8.w,
            children: [
              FilterChip(
                label: Text('notifications.all_status'.tr()),
                selected: _filter.isRead == null,
                onSelected: (selected) {
                  setState(() {
                    _filter = _filter.copyWith(isRead: null);
                  });
                },
              ),
              FilterChip(
                label: Text('notifications.unread'.tr()),
                selected: _filter.isRead == false,
                onSelected: (selected) {
                  setState(() {
                    _filter = _filter.copyWith(
                      isRead: selected ? false : null,
                    );
                  });
                },
              ),
              FilterChip(
                label: Text('notifications.read'.tr()),
                selected: _filter.isRead == true,
                onSelected: (selected) {
                  setState(() {
                    _filter = _filter.copyWith(
                      isRead: selected ? true : null,
                    );
                  });
                },
              ),
            ],
          ),
          
          SizedBox(height: 32.h),
          
          ElevatedButton(
            onPressed: () {
              widget.onFilterChanged(_filter);
              Navigator.pop(context);
            },
            style: ElevatedButton.styleFrom(
              padding: EdgeInsets.symmetric(vertical: 16.h),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12.r),
              ),
            ),
            child: Text(
              'notifications.apply_filters'.tr(),
              style: TextStyle(
                fontSize: 16.sp,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }
}