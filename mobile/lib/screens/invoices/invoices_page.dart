import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:easy_localization/easy_localization.dart';
import '../../core/models/invoice.dart';
import '../../core/providers/auth_provider.dart';
import '../../core/theme/app_theme.dart';
import 'invoice_detail_page.dart';

class InvoicesPage extends ConsumerStatefulWidget {
  const InvoicesPage({super.key});

  @override
  ConsumerState<InvoicesPage> createState() => _InvoicesPageState();
}

class _InvoicesPageState extends ConsumerState<InvoicesPage>
    with TickerProviderStateMixin {
  final _searchController = TextEditingController();
  final _scrollController = ScrollController();
  
  late TabController _tabController;
  late AnimationController _animationController;
  late Animation<double> _fadeAnimation;
  
  List<Invoice> _invoices = [];
  List<Invoice> _filteredInvoices = [];
  InvoiceFilter _currentFilter = InvoiceFilter();
  bool _isLoading = true;
  String _searchQuery = '';

  @override
  void initState() {
    super.initState();
    _initializeControllers();
    _loadInvoices();
  }

  void _initializeControllers() {
    _tabController = TabController(length: 5, vsync: this);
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
    _searchController.dispose();
    _scrollController.dispose();
    _tabController.dispose();
    _animationController.dispose();
    super.dispose();
  }

  void _onTabChanged() {
    final statuses = [
      null, // All
      InvoiceStatus.draft,
      InvoiceStatus.sent,
      InvoiceStatus.paid,
      InvoiceStatus.overdue,
    ];

    setState(() {
      _currentFilter = _currentFilter.copyWith(
        status: statuses[_tabController.index],
      );
    });
    _applyFilters();
  }

  Future<void> _loadInvoices() async {
    setState(() {
      _isLoading = true;
    });

    try {
      // Simulate API call
      await Future.delayed(const Duration(seconds: 1));
      
      final user = ref.read(currentUserProvider);
      final company = ref.read(currentCompanyProvider);
      
      _invoices = _generateMockInvoices(user?.id ?? '', company?.id ?? '');
      _applyFilters();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('invoices.load_error'.tr(args: [e.toString()])),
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

  List<Invoice> _generateMockInvoices(String userId, String companyId) {
    final now = DateTime.now();
    return List.generate(20, (index) {
      final status = InvoiceStatus.values[index % InvoiceStatus.values.length];
      final dueDate = now.add(Duration(days: 30 - (index * 5)));
      
      return Invoice(
        id: 'inv_${index + 1}',
        invoiceNumber: 'INV-${(1000 + index).toString()}',
        customerId: 'customer_${index % 5 + 1}',
        customerName: 'Customer ${index % 5 + 1}',
        customerEmail: 'customer${index % 5 + 1}@example.com',
        companyId: companyId,
        status: status,
        issueDate: now.subtract(Duration(days: index * 2)),
        dueDate: dueDate,
        subtotal: 1000.0 + (index * 100),
        taxAmount: (1000.0 + (index * 100)) * 0.1,
        totalAmount: (1000.0 + (index * 100)) * 1.1,
        currency: 'USD',
        items: [
          InvoiceItem(
            id: 'item_1',
            description: 'Service ${index + 1}',
            quantity: 1,
            unitPrice: 1000.0 + (index * 100),
            totalPrice: 1000.0 + (index * 100),
          ),
        ],
        notes: 'Thank you for your business!',
        terms: 'Payment due within 30 days',
        createdAt: now.subtract(Duration(days: index * 2)),
        updatedAt: now.subtract(Duration(days: index)),
      );
    });
  }

  void _applyFilters() {
    setState(() {
      _filteredInvoices = _invoices.where((invoice) {
        // Status filter
        if (_currentFilter.status != null && invoice.status != _currentFilter.status) {
          return false;
        }

        // Search filter
        if (_searchQuery.isNotEmpty) {
          final query = _searchQuery.toLowerCase();
          return invoice.invoiceNumber.toLowerCase().contains(query) ||
                 invoice.customerName.toLowerCase().contains(query) ||
                 invoice.customerEmail.toLowerCase().contains(query);
        }

        return true;
      }).toList();

      // Sort by creation date (newest first)
      _filteredInvoices.sort((a, b) => b.createdAt.compareTo(a.createdAt));
    });
  }

  void _onSearchChanged(String query) {
    setState(() {
      _searchQuery = query;
    });
    _applyFilters();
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

  Future<void> _refreshInvoices() async {
    await _loadInvoices();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('invoices.title'.tr()),
        bottom: TabBar(
          controller: _tabController,
          isScrollable: true,
          tabs: [
            Tab(text: 'invoices.all'.tr()),
            Tab(text: 'invoices.draft'.tr()),
            Tab(text: 'invoices.sent'.tr()),
            Tab(text: 'invoices.paid'.tr()),
            Tab(text: 'invoices.overdue'.tr()),
          ],
        ),
        actions: [
          IconButton(
            icon: const Icon(Icons.filter_list),
            onPressed: _showFilterDialog,
          ),
        ],
      ),
      body: AnimatedBuilder(
        animation: _animationController,
        builder: (context, child) {
          return FadeTransition(
            opacity: _fadeAnimation,
            child: Column(
              children: [
                // Search bar
                Container(
                  padding: EdgeInsets.all(16.w),
                  child: TextField(
                    controller: _searchController,
                    decoration: InputDecoration(
                      hintText: 'invoices.search_hint'.tr(),
                      prefixIcon: const Icon(Icons.search),
                      suffixIcon: _searchQuery.isNotEmpty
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
                      ),
                    ),
                    onChanged: _onSearchChanged,
                  ),
                ),
                
                // Invoice list
                Expanded(
                  child: _isLoading
                      ? const Center(child: CircularProgressIndicator())
                      : _filteredInvoices.isEmpty
                          ? _buildEmptyState()
                          : RefreshIndicator(
                              onRefresh: _refreshInvoices,
                              child: ListView.builder(
                                controller: _scrollController,
                                padding: EdgeInsets.symmetric(horizontal: 16.w),
                                itemCount: _filteredInvoices.length,
                                itemBuilder: (context, index) {
                                  final invoice = _filteredInvoices[index];
                                  return _InvoiceCard(
                                    invoice: invoice,
                                    onTap: () => _navigateToInvoiceDetail(invoice),
                                  );
                                },
                              ),
                            ),
                ),
              ],
            ),
          );
        },
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: _createNewInvoice,
        child: const Icon(Icons.add),
      ),
    );
  }

  Widget _buildEmptyState() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(
            Icons.receipt_long,
            size: 64.w,
            color: Theme.of(context).colorScheme.outline,
          ),
          SizedBox(height: 16.h),
          Text(
            'invoices.empty_title'.tr(),
            style: TextStyle(
              fontSize: 18.sp,
              fontWeight: FontWeight.w600,
              color: Theme.of(context).colorScheme.onSurface,
            ),
          ),
          SizedBox(height: 8.h),
          Text(
            'invoices.empty_subtitle'.tr(),
            style: TextStyle(
              fontSize: 14.sp,
              color: Theme.of(context).colorScheme.onSurface.withOpacity(0.6),
            ),
            textAlign: TextAlign.center,
          ),
          SizedBox(height: 24.h),
          ElevatedButton.icon(
            onPressed: _createNewInvoice,
            icon: const Icon(Icons.add),
            label: Text('invoices.create_first'.tr()),
          ),
        ],
      ),
    );
  }

  void _navigateToInvoiceDetail(Invoice invoice) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (context) => InvoiceDetailPage(invoice: invoice),
      ),
    );
  }

  void _createNewInvoice() {
    // TODO: Navigate to create invoice page
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('invoices.create_coming_soon'.tr()),
        backgroundColor: Colors.blue,
      ),
    );
  }
}

class _InvoiceCard extends StatelessWidget {
  final Invoice invoice;
  final VoidCallback onTap;

  const _InvoiceCard({
    required this.invoice,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: EdgeInsets.only(bottom: 12.h),
      elevation: 2,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12.r),
      ),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12.r),
        child: Padding(
          padding: EdgeInsets.all(16.w),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    invoice.invoiceNumber,
                    style: TextStyle(
                      fontSize: 16.sp,
                      fontWeight: FontWeight.w600,
                      color: Theme.of(context).colorScheme.onSurface,
                    ),
                  ),
                  _StatusChip(status: invoice.status),
                ],
              ),
              SizedBox(height: 8.h),
              Text(
                invoice.customerName,
                style: TextStyle(
                  fontSize: 14.sp,
                  color: Theme.of(context).colorScheme.onSurface.withOpacity(0.8),
                ),
              ),
              SizedBox(height: 4.h),
              Text(
                invoice.customerEmail,
                style: TextStyle(
                  fontSize: 12.sp,
                  color: Theme.of(context).colorScheme.onSurface.withOpacity(0.6),
                ),
              ),
              SizedBox(height: 12.h),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'invoices.amount'.tr(),
                        style: TextStyle(
                          fontSize: 12.sp,
                          color: Theme.of(context).colorScheme.onSurface.withOpacity(0.6),
                        ),
                      ),
                      Text(
                        '\$${invoice.totalAmount.toStringAsFixed(2)}',
                        style: TextStyle(
                          fontSize: 16.sp,
                          fontWeight: FontWeight.w600,
                          color: Theme.of(context).colorScheme.primary,
                        ),
                      ),
                    ],
                  ),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text(
                        'invoices.due_date'.tr(),
                        style: TextStyle(
                          fontSize: 12.sp,
                          color: Theme.of(context).colorScheme.onSurface.withOpacity(0.6),
                        ),
                      ),
                      Text(
                        DateFormat('MMM dd, yyyy').format(invoice.dueDate),
                        style: TextStyle(
                          fontSize: 14.sp,
                          fontWeight: FontWeight.w500,
                          color: invoice.isOverdue
                              ? Colors.red
                              : Theme.of(context).colorScheme.onSurface,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StatusChip extends StatelessWidget {
  final InvoiceStatus status;

  const _StatusChip({required this.status});

  @override
  Widget build(BuildContext context) {
    final color = AppTheme.getInvoiceStatusColor(status.name);
    
    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: 12.w,
        vertical: 6.h,
      ),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(20.r),
        border: Border.all(
          color: color.withOpacity(0.3),
          width: 1,
        ),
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
}

class _FilterBottomSheet extends StatefulWidget {
  final InvoiceFilter currentFilter;
  final Function(InvoiceFilter) onFilterChanged;

  const _FilterBottomSheet({
    required this.currentFilter,
    required this.onFilterChanged,
  });

  @override
  State<_FilterBottomSheet> createState() => _FilterBottomSheetState();
}

class _FilterBottomSheetState extends State<_FilterBottomSheet> {
  late InvoiceFilter _filter;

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
                'invoices.filter_title'.tr(),
                style: TextStyle(
                  fontSize: 18.sp,
                  fontWeight: FontWeight.w600,
                ),
              ),
              TextButton(
                onPressed: () {
                  setState(() {
                    _filter = InvoiceFilter();
                  });
                },
                child: Text('invoices.clear_filters'.tr()),
              ),
            ],
          ),
          SizedBox(height: 24.h),
          
          // Date range filter
          Text(
            'invoices.date_range'.tr(),
            style: TextStyle(
              fontSize: 16.sp,
              fontWeight: FontWeight.w500,
            ),
          ),
          SizedBox(height: 12.h),
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: () => _selectDate(true),
                  child: Text(
                    _filter.startDate != null
                        ? DateFormat('MMM dd, yyyy').format(_filter.startDate!)
                        : 'invoices.start_date'.tr(),
                  ),
                ),
              ),
              SizedBox(width: 12.w),
              Expanded(
                child: OutlinedButton(
                  onPressed: () => _selectDate(false),
                  child: Text(
                    _filter.endDate != null
                        ? DateFormat('MMM dd, yyyy').format(_filter.endDate!)
                        : 'invoices.end_date'.tr(),
                  ),
                ),
              ),
            ],
          ),
          
          SizedBox(height: 24.h),
          
          // Amount range filter
          Text(
            'invoices.amount_range'.tr(),
            style: TextStyle(
              fontSize: 16.sp,
              fontWeight: FontWeight.w500,
            ),
          ),
          SizedBox(height: 12.h),
          Row(
            children: [
              Expanded(
                child: TextField(
                  decoration: InputDecoration(
                    labelText: 'invoices.min_amount'.tr(),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8.r),
                    ),
                    prefixText: '\$',
                  ),
                  keyboardType: TextInputType.number,
                  onChanged: (value) {
                    _filter = _filter.copyWith(
                      minAmount: double.tryParse(value),
                    );
                  },
                ),
              ),
              SizedBox(width: 12.w),
              Expanded(
                child: TextField(
                  decoration: InputDecoration(
                    labelText: 'invoices.max_amount'.tr(),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(8.r),
                    ),
                    prefixText: '\$',
                  ),
                  keyboardType: TextInputType.number,
                  onChanged: (value) {
                    _filter = _filter.copyWith(
                      maxAmount: double.tryParse(value),
                    );
                  },
                ),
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
              'invoices.apply_filters'.tr(),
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

  Future<void> _selectDate(bool isStartDate) async {
    final date = await showDatePicker(
      context: context,
      initialDate: DateTime.now(),
      firstDate: DateTime(2020),
      lastDate: DateTime.now().add(const Duration(days: 365)),
    );

    if (date != null) {
      setState(() {
        if (isStartDate) {
          _filter = _filter.copyWith(startDate: date);
        } else {
          _filter = _filter.copyWith(endDate: date);
        }
      });
    }
  }
}