import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:easy_localization/easy_localization.dart';
import '../../core/models/ticket.dart';
import '../../core/providers/auth_provider.dart';
import '../../core/utils/helpers.dart';
import '../../core/theme/app_theme.dart';
import 'ticket_detail_page.dart';
import 'create_ticket_page.dart';

class TicketsPage extends ConsumerStatefulWidget {
  const TicketsPage({super.key});

  @override
  ConsumerState<TicketsPage> createState() => _TicketsPageState();
}

class _TicketsPageState extends ConsumerState<TicketsPage>
    with TickerProviderStateMixin {
  final TextEditingController _searchController = TextEditingController();
  final ScrollController _scrollController = ScrollController();
  
  late TabController _tabController;
  TicketFilter _filter = TicketFilter();
  bool _isLoading = false;
  List<Ticket> _tickets = [];
  
  final List<TicketStatus> _statusTabs = [
    TicketStatus.open,
    TicketStatus.inProgress,
    TicketStatus.resolved,
    TicketStatus.closed,
  ];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: _statusTabs.length + 1, vsync: this);
    _tabController.addListener(_onTabChanged);
    _loadTickets();
  }

  @override
  void dispose() {
    _searchController.dispose();
    _scrollController.dispose();
    _tabController.dispose();
    super.dispose();
  }

  void _onTabChanged() {
    if (_tabController.index == 0) {
      // All tickets
      _filter = _filter.copyWith(status: null);
    } else {
      // Specific status
      _filter = _filter.copyWith(status: _statusTabs[_tabController.index - 1]);
    }
    _loadTickets();
  }

  Future<void> _loadTickets() async {
    setState(() {
      _isLoading = true;
    });

    try {
      // Simulate API call
      await Future.delayed(const Duration(milliseconds: 500));
      
      // Mock data
      _tickets = _generateMockTickets();
      
      // Apply filters
      _tickets = _applyFilters(_tickets);
      
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Error loading tickets: $e'),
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

  List<Ticket> _generateMockTickets() {
    return [
      Ticket(
        id: '1',
        title: 'Login Issue',
        description: 'Cannot login to the system',
        status: TicketStatus.open,
        priority: TicketPriority.high,
        categoryId: 'cat1',
        userId: 'user1',
        companyId: 'comp1',
        assignedToId: 'admin1',
        createdAt: DateTime.now().subtract(const Duration(hours: 2)),
        updatedAt: DateTime.now().subtract(const Duration(minutes: 30)),
      ),
      Ticket(
        id: '2',
        title: 'Feature Request',
        description: 'Add dark mode support',
        status: TicketStatus.inProgress,
        priority: TicketPriority.medium,
        categoryId: 'cat2',
        userId: 'user2',
        companyId: 'comp1',
        assignedToId: 'admin1',
        createdAt: DateTime.now().subtract(const Duration(days: 1)),
        updatedAt: DateTime.now().subtract(const Duration(hours: 1)),
      ),
      Ticket(
        id: '3',
        title: 'Bug Report',
        description: 'App crashes on startup',
        status: TicketStatus.resolved,
        priority: TicketPriority.critical,
        categoryId: 'cat1',
        userId: 'user3',
        companyId: 'comp1',
        assignedToId: 'admin2',
        createdAt: DateTime.now().subtract(const Duration(days: 3)),
        updatedAt: DateTime.now().subtract(const Duration(hours: 6)),
        resolvedAt: DateTime.now().subtract(const Duration(hours: 6)),
      ),
    ];
  }

  List<Ticket> _applyFilters(List<Ticket> tickets) {
    var filtered = tickets;

    // Filter by status
    if (_filter.status != null) {
      filtered = filtered.where((t) => t.status == _filter.status).toList();
    }

    // Filter by priority
    if (_filter.priority != null) {
      filtered = filtered.where((t) => t.priority == _filter.priority).toList();
    }

    // Filter by search term
    if (_filter.searchTerm?.isNotEmpty == true) {
      final searchTerm = _filter.searchTerm!.toLowerCase();
      filtered = filtered.where((t) =>
          t.title.toLowerCase().contains(searchTerm) ||
          t.description.toLowerCase().contains(searchTerm)).toList();
    }

    // Sort by creation date (newest first)
    filtered.sort((a, b) => b.createdAt.compareTo(a.createdAt));

    return filtered;
  }

  void _onSearchChanged(String value) {
    _filter = _filter.copyWith(searchTerm: value);
    _loadTickets();
  }

  void _showFilterDialog() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      isScrollControlled: true,
      builder: (context) => _buildFilterSheet(),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(
          'tickets.title'.tr(),
          style: TextStyle(
            fontSize: 20.sp,
            fontWeight: FontWeight.w600,
          ),
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.filter_list),
            onPressed: _showFilterDialog,
          ),
          IconButton(
            icon: const Icon(Icons.add),
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (context) => const CreateTicketPage(),
                ),
              );
            },
          ),
        ],
        bottom: PreferredSize(
          preferredSize: Size.fromHeight(100.h),
          child: Column(
            children: [
              // Search bar
              Container(
                margin: EdgeInsets.symmetric(horizontal: 16.w, vertical: 8.h),
                child: TextField(
                  controller: _searchController,
                  onChanged: _onSearchChanged,
                  decoration: InputDecoration(
                    hintText: 'tickets.search_hint'.tr(),
                    prefixIcon: const Icon(Icons.search),
                    suffixIcon: _searchController.text.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.clear),
                            onPressed: () {
                              _searchController.clear();
                              _onSearchChanged('');
                            },
                          )
                        : null,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(12.r),
                      borderSide: BorderSide.none,
                    ),
                    filled: true,
                    fillColor: Theme.of(context).colorScheme.surface,
                  ),
                ),
              ),
              
              // Status tabs
              TabBar(
                controller: _tabController,
                isScrollable: true,
                indicatorSize: TabBarIndicatorSize.label,
                tabs: [
                  Tab(text: 'tickets.all'.tr()),
                  ..._statusTabs.map((status) => Tab(
                    text: status.displayName.tr(),
                  )),
                ],
              ),
            ],
          ),
        ),
      ),
      body: TabBarView(
        controller: _tabController,
        children: List.generate(
          _statusTabs.length + 1,
          (index) => _buildTicketsList(),
        ),
      ),
    );
  }

  Widget _buildTicketsList() {
    if (_isLoading) {
      return const Center(
        child: CircularProgressIndicator(),
      );
    }

    if (_tickets.isEmpty) {
      return _buildEmptyState();
    }

    return RefreshIndicator(
      onRefresh: _loadTickets,
      child: ListView.builder(
        controller: _scrollController,
        padding: EdgeInsets.all(16.w),
        itemCount: _tickets.length,
        itemBuilder: (context, index) {
          return _buildTicketCard(_tickets[index]);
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
            Icons.confirmation_number_outlined,
            size: 64.w,
            color: Theme.of(context).colorScheme.onSurface.withOpacity(0.3),
          ),
          SizedBox(height: 16.h),
          Text(
            'tickets.empty_state'.tr(),
            style: TextStyle(
              fontSize: 18.sp,
              fontWeight: FontWeight.w500,
              color: Theme.of(context).colorScheme.onSurface.withOpacity(0.6),
            ),
          ),
          SizedBox(height: 8.h),
          Text(
            'tickets.empty_state_subtitle'.tr(),
            style: TextStyle(
              fontSize: 14.sp,
              color: Theme.of(context).colorScheme.onSurface.withOpacity(0.5),
            ),
            textAlign: TextAlign.center,
          ),
          SizedBox(height: 24.h),
          ElevatedButton.icon(
            onPressed: () {
              Navigator.of(context).push(
                MaterialPageRoute(
                  builder: (context) => const CreateTicketPage(),
                ),
              );
            },
            icon: const Icon(Icons.add),
            label: Text('tickets.create_first'.tr()),
          ),
        ],
      ),
    );
  }

  Widget _buildTicketCard(Ticket ticket) {
    return Card(
      margin: EdgeInsets.only(bottom: 12.h),
      elevation: 2,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12.r),
      ),
      child: InkWell(
        onTap: () {
          Navigator.of(context).push(
            MaterialPageRoute(
              builder: (context) => TicketDetailPage(ticketId: ticket.id),
            ),
          );
        },
        borderRadius: BorderRadius.circular(12.r),
        child: Padding(
          padding: EdgeInsets.all(16.w),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Header row
              Row(
                children: [
                  // Ticket ID
                  Container(
                    padding: EdgeInsets.symmetric(
                      horizontal: 8.w,
                      vertical: 4.h,
                    ),
                    decoration: BoxDecoration(
                      color: Theme.of(context).colorScheme.primary.withOpacity(0.1),
                      borderRadius: BorderRadius.circular(6.r),
                    ),
                    child: Text(
                      '#${ticket.id}',
                      style: TextStyle(
                        fontSize: 12.sp,
                        fontWeight: FontWeight.w600,
                        color: Theme.of(context).colorScheme.primary,
                      ),
                    ),
                  ),
                  
                  const Spacer(),
                  
                  // Priority indicator
                  _buildPriorityChip(ticket.priority),
                ],
              ),
              
              SizedBox(height: 12.h),
              
              // Title
              Text(
                ticket.title,
                style: TextStyle(
                  fontSize: 16.sp,
                  fontWeight: FontWeight.w600,
                  color: Theme.of(context).colorScheme.onSurface,
                ),
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
              
              SizedBox(height: 8.h),
              
              // Description
              Text(
                ticket.description,
                style: TextStyle(
                  fontSize: 14.sp,
                  color: Theme.of(context).colorScheme.onSurface.withOpacity(0.7),
                ),
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
              
              SizedBox(height: 16.h),
              
              // Footer row
              Row(
                children: [
                  // Status chip
                  _buildStatusChip(ticket.status),
                  
                  SizedBox(width: 12.w),
                  
                  // Created date
                  Expanded(
                    child: Text(
                      'tickets.created'.tr(args: [
                        Helpers.formatRelativeTime(ticket.createdAt),
                      ]),
                      style: TextStyle(
                        fontSize: 12.sp,
                        color: Theme.of(context).colorScheme.onSurface.withOpacity(0.5),
                      ),
                    ),
                  ),
                  
                  // More options
                  IconButton(
                    icon: const Icon(Icons.more_vert),
                    iconSize: 20.w,
                    onPressed: () => _showTicketOptions(ticket),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildStatusChip(TicketStatus status) {
    final color = AppTheme.getStatusColor(status.name);
    
    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: 8.w,
        vertical: 4.h,
      ),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(6.r),
      ),
      child: Text(
        status.displayName.tr(),
        style: TextStyle(
          fontSize: 12.sp,
          fontWeight: FontWeight.w500,
          color: color,
        ),
      ),
    );
  }

  Widget _buildPriorityChip(TicketPriority priority) {
    final color = AppTheme.getPriorityColor(priority.name);
    
    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: 8.w,
        vertical: 4.h,
      ),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(6.r),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            _getPriorityIcon(priority),
            size: 12.w,
            color: color,
          ),
          SizedBox(width: 4.w),
          Text(
            priority.displayName.tr(),
            style: TextStyle(
              fontSize: 12.sp,
              fontWeight: FontWeight.w500,
              color: color,
            ),
          ),
        ],
      ),
    );
  }

  IconData _getPriorityIcon(TicketPriority priority) {
    switch (priority) {
      case TicketPriority.low:
        return Icons.keyboard_arrow_down;
      case TicketPriority.medium:
        return Icons.remove;
      case TicketPriority.high:
        return Icons.keyboard_arrow_up;
      case TicketPriority.critical:
        return Icons.priority_high;
    }
  }

  Widget _buildFilterSheet() {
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
          // Handle
          Center(
            child: Container(
              width: 40.w,
              height: 4.h,
              decoration: BoxDecoration(
                color: Theme.of(context).colorScheme.onSurface.withOpacity(0.3),
                borderRadius: BorderRadius.circular(2.r),
              ),
            ),
          ),
          
          SizedBox(height: 24.h),
          
          // Title
          Text(
            'tickets.filter_title'.tr(),
            style: TextStyle(
              fontSize: 20.sp,
              fontWeight: FontWeight.w600,
              color: Theme.of(context).colorScheme.onSurface,
            ),
          ),
          
          SizedBox(height: 24.h),
          
          // Priority filter
          Text(
            'tickets.priority'.tr(),
            style: TextStyle(
              fontSize: 16.sp,
              fontWeight: FontWeight.w500,
              color: Theme.of(context).colorScheme.onSurface,
            ),
          ),
          
          SizedBox(height: 12.h),
          
          Wrap(
            spacing: 8.w,
            children: TicketPriority.values.map((priority) {
              final isSelected = _filter.priority == priority;
              return FilterChip(
                label: Text(priority.displayName.tr()),
                selected: isSelected,
                onSelected: (selected) {
                  setState(() {
                    _filter = _filter.copyWith(
                      priority: selected ? priority : null,
                    );
                  });
                },
              );
            }).toList(),
          ),
          
          SizedBox(height: 24.h),
          
          // Action buttons
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: () {
                    setState(() {
                      _filter = TicketFilter();
                    });
                    Navigator.pop(context);
                    _loadTickets();
                  },
                  child: Text('tickets.clear_filters'.tr()),
                ),
              ),
              SizedBox(width: 16.w),
              Expanded(
                child: ElevatedButton(
                  onPressed: () {
                    Navigator.pop(context);
                    _loadTickets();
                  },
                  child: Text('tickets.apply_filters'.tr()),
                ),
              ),
            ],
          ),
          
          SizedBox(height: MediaQuery.of(context).viewInsets.bottom),
        ],
      ),
    );
  }

  void _showTicketOptions(Ticket ticket) {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (context) => Container(
        decoration: BoxDecoration(
          color: Theme.of(context).colorScheme.surface,
          borderRadius: BorderRadius.vertical(
            top: Radius.circular(20.r),
          ),
        ),
        padding: EdgeInsets.all(24.w),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.visibility),
              title: Text('tickets.view_details'.tr()),
              onTap: () {
                Navigator.pop(context);
                Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (context) => TicketDetailPage(ticketId: ticket.id),
                  ),
                );
              },
            ),
            ListTile(
              leading: const Icon(Icons.edit),
              title: Text('tickets.edit'.tr()),
              onTap: () {
                Navigator.pop(context);
                // Navigate to edit ticket
              },
            ),
            ListTile(
              leading: const Icon(Icons.share),
              title: Text('tickets.share'.tr()),
              onTap: () {
                Navigator.pop(context);
                // Share ticket
              },
            ),
          ],
        ),
      ),
    );
  }
}