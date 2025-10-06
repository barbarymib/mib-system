import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_screenutil/flutter_screenutil.dart';
import 'package:easy_localization/easy_localization.dart';
import '../../core/models/invoice.dart';
import '../../core/theme/app_theme.dart';

class InvoiceDetailPage extends ConsumerStatefulWidget {
  final Invoice invoice;

  const InvoiceDetailPage({
    super.key,
    required this.invoice,
  });

  @override
  ConsumerState<InvoiceDetailPage> createState() => _InvoiceDetailPageState();
}

class _InvoiceDetailPageState extends ConsumerState<InvoiceDetailPage>
    with TickerProviderStateMixin {
  late TabController _tabController;
  late AnimationController _animationController;
  late Animation<double> _fadeAnimation;
  late Animation<Offset> _slideAnimation;
  
  List<Payment> _payments = [];
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    _initializeAnimations();
    _loadPayments();
  }

  void _initializeAnimations() {
    _tabController = TabController(length: 3, vsync: this);
    _animationController = AnimationController(
      duration: const Duration(milliseconds: 800),
      vsync: this,
    );

    _fadeAnimation = Tween<double>(
      begin: 0.0,
      end: 1.0,
    ).animate(CurvedAnimation(
      parent: _animationController,
      curve: const Interval(0.0, 0.6, curve: Curves.easeOut),
    ));

    _slideAnimation = Tween<Offset>(
      begin: const Offset(0, 0.3),
      end: Offset.zero,
    ).animate(CurvedAnimation(
      parent: _animationController,
      curve: const Interval(0.3, 1.0, curve: Curves.easeOut),
    ));

    _animationController.forward();
  }

  @override
  void dispose() {
    _tabController.dispose();
    _animationController.dispose();
    super.dispose();
  }

  Future<void> _loadPayments() async {
    setState(() {
      _isLoading = true;
    });

    try {
      // Simulate API call
      await Future.delayed(const Duration(milliseconds: 500));
      
      _payments = _generateMockPayments();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('invoice_detail.load_payments_error'.tr(args: [e.toString()])),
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

  List<Payment> _generateMockPayments() {
    if (widget.invoice.status == InvoiceStatus.paid) {
      return [
        Payment(
          id: 'payment_1',
          invoiceId: widget.invoice.id,
          amount: widget.invoice.totalAmount,
          method: PaymentMethod.creditCard,
          status: PaymentStatus.completed,
          transactionId: 'txn_${DateTime.now().millisecondsSinceEpoch}',
          processedAt: DateTime.now().subtract(const Duration(days: 5)),
          createdAt: DateTime.now().subtract(const Duration(days: 5)),
          updatedAt: DateTime.now().subtract(const Duration(days: 5)),
        ),
      ];
    } else if (widget.invoice.status == InvoiceStatus.sent) {
      return [
        Payment(
          id: 'payment_2',
          invoiceId: widget.invoice.id,
          amount: widget.invoice.totalAmount * 0.5,
          method: PaymentMethod.bankTransfer,
          status: PaymentStatus.pending,
          transactionId: 'txn_${DateTime.now().millisecondsSinceEpoch}',
          createdAt: DateTime.now().subtract(const Duration(days: 2)),
          updatedAt: DateTime.now().subtract(const Duration(days: 2)),
        ),
      ];
    }
    return [];
  }

  void _showActionMenu() {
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
            Text(
              'invoice_detail.actions'.tr(),
              style: TextStyle(
                fontSize: 18.sp,
                fontWeight: FontWeight.w600,
              ),
            ),
            SizedBox(height: 24.h),
            _ActionTile(
              icon: Icons.send,
              title: 'invoice_detail.send_invoice'.tr(),
              onTap: () {
                Navigator.pop(context);
                _sendInvoice();
              },
            ),
            _ActionTile(
              icon: Icons.download,
              title: 'invoice_detail.download_pdf'.tr(),
              onTap: () {
                Navigator.pop(context);
                _downloadPDF();
              },
            ),
            _ActionTile(
              icon: Icons.share,
              title: 'invoice_detail.share'.tr(),
              onTap: () {
                Navigator.pop(context);
                _shareInvoice();
              },
            ),
            _ActionTile(
              icon: Icons.edit,
              title: 'invoice_detail.edit'.tr(),
              onTap: () {
                Navigator.pop(context);
                _editInvoice();
              },
            ),
            if (widget.invoice.status != InvoiceStatus.paid)
              _ActionTile(
                icon: Icons.payment,
                title: 'invoice_detail.record_payment'.tr(),
                onTap: () {
                  Navigator.pop(context);
                  _recordPayment();
                },
              ),
            _ActionTile(
              icon: Icons.delete,
              title: 'invoice_detail.delete'.tr(),
              color: Colors.red,
              onTap: () {
                Navigator.pop(context);
                _deleteInvoice();
              },
            ),
          ],
        ),
      ),
    );
  }

  void _sendInvoice() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('invoice_detail.send_success'.tr()),
        backgroundColor: Colors.green,
      ),
    );
  }

  void _downloadPDF() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('invoice_detail.download_success'.tr()),
        backgroundColor: Colors.blue,
      ),
    );
  }

  void _shareInvoice() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('invoice_detail.share_success'.tr()),
        backgroundColor: Colors.blue,
      ),
    );
  }

  void _editInvoice() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('invoice_detail.edit_coming_soon'.tr()),
        backgroundColor: Colors.orange,
      ),
    );
  }

  void _recordPayment() {
    showDialog(
      context: context,
      builder: (context) => _RecordPaymentDialog(
        invoice: widget.invoice,
        onPaymentRecorded: (payment) {
          setState(() {
            _payments.add(payment);
          });
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text('invoice_detail.payment_recorded'.tr()),
              backgroundColor: Colors.green,
            ),
          );
        },
      ),
    );
  }

  void _deleteInvoice() {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text('invoice_detail.delete_title'.tr()),
        content: Text('invoice_detail.delete_message'.tr()),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text('common.cancel'.tr()),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(context);
              Navigator.pop(context);
              ScaffoldMessenger.of(context).showSnackBar(
                SnackBar(
                  content: Text('invoice_detail.delete_success'.tr()),
                  backgroundColor: Colors.green,
                ),
              );
            },
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.red,
              foregroundColor: Colors.white,
            ),
            child: Text('common.delete'.tr()),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.invoice.invoiceNumber),
        actions: [
          IconButton(
            icon: const Icon(Icons.more_vert),
            onPressed: _showActionMenu,
          ),
        ],
        bottom: TabBar(
          controller: _tabController,
          tabs: [
            Tab(text: 'invoice_detail.details'.tr()),
            Tab(text: 'invoice_detail.payments'.tr()),
            Tab(text: 'invoice_detail.history'.tr()),
          ],
        ),
      ),
      body: AnimatedBuilder(
        animation: _animationController,
        builder: (context, child) {
          return FadeTransition(
            opacity: _fadeAnimation,
            child: SlideTransition(
              position: _slideAnimation,
              child: TabBarView(
                controller: _tabController,
                children: [
                  _buildDetailsTab(),
                  _buildPaymentsTab(),
                  _buildHistoryTab(),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildDetailsTab() {
    return SingleChildScrollView(
      padding: EdgeInsets.all(16.w),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Status and amount card
          Card(
            elevation: 2,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12.r),
            ),
            child: Padding(
              padding: EdgeInsets.all(20.w),
              child: Column(
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      _StatusChip(status: widget.invoice.status),
                      Text(
                        '\$${widget.invoice.totalAmount.toStringAsFixed(2)}',
                        style: TextStyle(
                          fontSize: 24.sp,
                          fontWeight: FontWeight.bold,
                          color: Theme.of(context).colorScheme.primary,
                        ),
                      ),
                    ],
                  ),
                  SizedBox(height: 16.h),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'invoice_detail.issue_date'.tr(),
                            style: TextStyle(
                              fontSize: 12.sp,
                              color: Theme.of(context).colorScheme.onSurface.withOpacity(0.6),
                            ),
                          ),
                          Text(
                            DateFormat('MMM dd, yyyy').format(widget.invoice.issueDate),
                            style: TextStyle(
                              fontSize: 14.sp,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ],
                      ),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text(
                            'invoice_detail.due_date'.tr(),
                            style: TextStyle(
                              fontSize: 12.sp,
                              color: Theme.of(context).colorScheme.onSurface.withOpacity(0.6),
                            ),
                          ),
                          Text(
                            DateFormat('MMM dd, yyyy').format(widget.invoice.dueDate),
                            style: TextStyle(
                              fontSize: 14.sp,
                              fontWeight: FontWeight.w500,
                              color: widget.invoice.isOverdue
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
          
          SizedBox(height: 24.h),
          
          // Customer information
          _buildSectionTitle('invoice_detail.customer_info'.tr()),
          SizedBox(height: 12.h),
          Card(
            elevation: 1,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12.r),
            ),
            child: Padding(
              padding: EdgeInsets.all(16.w),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    widget.invoice.customerName,
                    style: TextStyle(
                      fontSize: 16.sp,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  SizedBox(height: 4.h),
                  Text(
                    widget.invoice.customerEmail,
                    style: TextStyle(
                      fontSize: 14.sp,
                      color: Theme.of(context).colorScheme.onSurface.withOpacity(0.7),
                    ),
                  ),
                ],
              ),
            ),
          ),
          
          SizedBox(height: 24.h),
          
          // Invoice items
          _buildSectionTitle('invoice_detail.items'.tr()),
          SizedBox(height: 12.h),
          ...widget.invoice.items.map((item) => _InvoiceItemCard(item: item)),
          
          SizedBox(height: 24.h),
          
          // Amount breakdown
          _buildSectionTitle('invoice_detail.amount_breakdown'.tr()),
          SizedBox(height: 12.h),
          Card(
            elevation: 1,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12.r),
            ),
            child: Padding(
              padding: EdgeInsets.all(16.w),
              child: Column(
                children: [
                  _AmountRow(
                    label: 'invoice_detail.subtotal'.tr(),
                    amount: widget.invoice.subtotal,
                  ),
                  SizedBox(height: 8.h),
                  _AmountRow(
                    label: 'invoice_detail.tax'.tr(),
                    amount: widget.invoice.taxAmount,
                  ),
                  Divider(height: 24.h),
                  _AmountRow(
                    label: 'invoice_detail.total'.tr(),
                    amount: widget.invoice.totalAmount,
                    isTotal: true,
                  ),
                ],
              ),
            ),
          ),
          
          if (widget.invoice.notes?.isNotEmpty == true) ...[
            SizedBox(height: 24.h),
            _buildSectionTitle('invoice_detail.notes'.tr()),
            SizedBox(height: 12.h),
            Card(
              elevation: 1,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12.r),
              ),
              child: Padding(
                padding: EdgeInsets.all(16.w),
                child: Text(
                  widget.invoice.notes!,
                  style: TextStyle(
                    fontSize: 14.sp,
                    color: Theme.of(context).colorScheme.onSurface.withOpacity(0.8),
                  ),
                ),
              ),
            ),
          ],
          
          if (widget.invoice.terms?.isNotEmpty == true) ...[
            SizedBox(height: 24.h),
            _buildSectionTitle('invoice_detail.terms'.tr()),
            SizedBox(height: 12.h),
            Card(
              elevation: 1,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12.r),
              ),
              child: Padding(
                padding: EdgeInsets.all(16.w),
                child: Text(
                  widget.invoice.terms!,
                  style: TextStyle(
                    fontSize: 14.sp,
                    color: Theme.of(context).colorScheme.onSurface.withOpacity(0.8),
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildPaymentsTab() {
    return _isLoading
        ? const Center(child: CircularProgressIndicator())
        : _payments.isEmpty
            ? _buildEmptyPayments()
            : ListView.builder(
                padding: EdgeInsets.all(16.w),
                itemCount: _payments.length,
                itemBuilder: (context, index) {
                  final payment = _payments[index];
                  return _PaymentCard(payment: payment);
                },
              );
  }

  Widget _buildHistoryTab() {
    final historyItems = [
      _HistoryItem(
        title: 'invoice_detail.invoice_created'.tr(),
        date: widget.invoice.createdAt,
        icon: Icons.add_circle,
        color: Colors.blue,
      ),
      if (widget.invoice.status != InvoiceStatus.draft)
        _HistoryItem(
          title: 'invoice_detail.invoice_sent'.tr(),
          date: widget.invoice.updatedAt,
          icon: Icons.send,
          color: Colors.orange,
        ),
      if (widget.invoice.status == InvoiceStatus.paid)
        _HistoryItem(
          title: 'invoice_detail.payment_received'.tr(),
          date: widget.invoice.updatedAt,
          icon: Icons.payment,
          color: Colors.green,
        ),
    ];

    return ListView.builder(
      padding: EdgeInsets.all(16.w),
      itemCount: historyItems.length,
      itemBuilder: (context, index) {
        final item = historyItems[index];
        return _HistoryCard(item: item);
      },
    );
  }

  Widget _buildEmptyPayments() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(
            Icons.payment,
            size: 64.w,
            color: Theme.of(context).colorScheme.outline,
          ),
          SizedBox(height: 16.h),
          Text(
            'invoice_detail.no_payments'.tr(),
            style: TextStyle(
              fontSize: 18.sp,
              fontWeight: FontWeight.w600,
              color: Theme.of(context).colorScheme.onSurface,
            ),
          ),
          SizedBox(height: 8.h),
          Text(
            'invoice_detail.no_payments_subtitle'.tr(),
            style: TextStyle(
              fontSize: 14.sp,
              color: Theme.of(context).colorScheme.onSurface.withOpacity(0.6),
            ),
            textAlign: TextAlign.center,
          ),
          if (widget.invoice.status != InvoiceStatus.paid) ...[
            SizedBox(height: 24.h),
            ElevatedButton.icon(
              onPressed: _recordPayment,
              icon: const Icon(Icons.add),
              label: Text('invoice_detail.record_payment'.tr()),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildSectionTitle(String title) {
    return Text(
      title,
      style: TextStyle(
        fontSize: 18.sp,
        fontWeight: FontWeight.w600,
        color: Theme.of(context).colorScheme.onSurface,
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

class _InvoiceItemCard extends StatelessWidget {
  final InvoiceItem item;

  const _InvoiceItemCard({required this.item});

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: EdgeInsets.only(bottom: 8.h),
      elevation: 1,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12.r),
      ),
      child: Padding(
        padding: EdgeInsets.all(16.w),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    item.description,
                    style: TextStyle(
                      fontSize: 14.sp,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                  SizedBox(height: 4.h),
                  Text(
                    'invoice_detail.quantity_price'.tr(args: [
                      item.quantity.toString(),
                      item.unitPrice.toStringAsFixed(2),
                    ]),
                    style: TextStyle(
                      fontSize: 12.sp,
                      color: Theme.of(context).colorScheme.onSurface.withOpacity(0.6),
                    ),
                  ),
                ],
              ),
            ),
            Text(
              '\$${item.totalPrice.toStringAsFixed(2)}',
              style: TextStyle(
                fontSize: 16.sp,
                fontWeight: FontWeight.w600,
                color: Theme.of(context).colorScheme.primary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _AmountRow extends StatelessWidget {
  final String label;
  final double amount;
  final bool isTotal;

  const _AmountRow({
    required this.label,
    required this.amount,
    this.isTotal = false,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(
          label,
          style: TextStyle(
            fontSize: isTotal ? 16.sp : 14.sp,
            fontWeight: isTotal ? FontWeight.w600 : FontWeight.w500,
            color: Theme.of(context).colorScheme.onSurface,
          ),
        ),
        Text(
          '\$${amount.toStringAsFixed(2)}',
          style: TextStyle(
            fontSize: isTotal ? 16.sp : 14.sp,
            fontWeight: isTotal ? FontWeight.w600 : FontWeight.w500,
            color: isTotal
                ? Theme.of(context).colorScheme.primary
                : Theme.of(context).colorScheme.onSurface,
          ),
        ),
      ],
    );
  }
}

class _PaymentCard extends StatelessWidget {
  final Payment payment;

  const _PaymentCard({required this.payment});

  @override
  Widget build(BuildContext context) {
    final statusColor = payment.status == PaymentStatus.completed
        ? Colors.green
        : payment.status == PaymentStatus.pending
            ? Colors.orange
            : Colors.red;

    return Card(
      margin: EdgeInsets.only(bottom: 12.h),
      elevation: 2,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12.r),
      ),
      child: Padding(
        padding: EdgeInsets.all(16.w),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  '\$${payment.amount.toStringAsFixed(2)}',
                  style: TextStyle(
                    fontSize: 18.sp,
                    fontWeight: FontWeight.w600,
                    color: Theme.of(context).colorScheme.primary,
                  ),
                ),
                Container(
                  padding: EdgeInsets.symmetric(
                    horizontal: 12.w,
                    vertical: 6.h,
                  ),
                  decoration: BoxDecoration(
                    color: statusColor.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(20.r),
                    border: Border.all(
                      color: statusColor.withOpacity(0.3),
                      width: 1,
                    ),
                  ),
                  child: Text(
                    payment.status.displayName.tr(),
                    style: TextStyle(
                      fontSize: 12.sp,
                      fontWeight: FontWeight.w500,
                      color: statusColor,
                    ),
                  ),
                ),
              ],
            ),
            SizedBox(height: 12.h),
            Row(
              children: [
                Icon(
                  _getPaymentMethodIcon(payment.method),
                  size: 20.w,
                  color: Theme.of(context).colorScheme.onSurface.withOpacity(0.6),
                ),
                SizedBox(width: 8.w),
                Text(
                  payment.method.displayName.tr(),
                  style: TextStyle(
                    fontSize: 14.sp,
                    color: Theme.of(context).colorScheme.onSurface.withOpacity(0.8),
                  ),
                ),
              ],
            ),
            if (payment.transactionId != null) ...[
              SizedBox(height: 8.h),
              Text(
                'invoice_detail.transaction_id'.tr(args: [payment.transactionId!]),
                style: TextStyle(
                  fontSize: 12.sp,
                  color: Theme.of(context).colorScheme.onSurface.withOpacity(0.6),
                ),
              ),
            ],
            SizedBox(height: 8.h),
            Text(
              DateFormat('MMM dd, yyyy HH:mm').format(payment.createdAt),
              style: TextStyle(
                fontSize: 12.sp,
                color: Theme.of(context).colorScheme.onSurface.withOpacity(0.6),
              ),
            ),
          ],
        ),
      ),
    );
  }

  IconData _getPaymentMethodIcon(PaymentMethod method) {
    switch (method) {
      case PaymentMethod.creditCard:
        return Icons.credit_card;
      case PaymentMethod.bankTransfer:
        return Icons.account_balance;
      case PaymentMethod.paypal:
        return Icons.payment;
      case PaymentMethod.cash:
        return Icons.money;
      case PaymentMethod.check:
        return Icons.receipt;
    }
  }
}

class _HistoryItem {
  final String title;
  final DateTime date;
  final IconData icon;
  final Color color;

  _HistoryItem({
    required this.title,
    required this.date,
    required this.icon,
    required this.color,
  });
}

class _HistoryCard extends StatelessWidget {
  final _HistoryItem item;

  const _HistoryCard({required this.item});

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: EdgeInsets.only(bottom: 12.h),
      elevation: 1,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(12.r),
      ),
      child: Padding(
        padding: EdgeInsets.all(16.w),
        child: Row(
          children: [
            Container(
              width: 40.w,
              height: 40.w,
              decoration: BoxDecoration(
                color: item.color.withOpacity(0.1),
                borderRadius: BorderRadius.circular(20.r),
              ),
              child: Icon(
                item.icon,
                color: item.color,
                size: 20.w,
              ),
            ),
            SizedBox(width: 16.w),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    item.title,
                    style: TextStyle(
                      fontSize: 14.sp,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                  SizedBox(height: 4.h),
                  Text(
                    DateFormat('MMM dd, yyyy HH:mm').format(item.date),
                    style: TextStyle(
                      fontSize: 12.sp,
                      color: Theme.of(context).colorScheme.onSurface.withOpacity(0.6),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ActionTile extends StatelessWidget {
  final IconData icon;
  final String title;
  final VoidCallback onTap;
  final Color? color;

  const _ActionTile({
    required this.icon,
    required this.title,
    required this.onTap,
    this.color,
  });

  @override
  Widget build(BuildContext context) {
    final tileColor = color ?? Theme.of(context).colorScheme.onSurface;
    
    return ListTile(
      leading: Icon(icon, color: tileColor),
      title: Text(
        title,
        style: TextStyle(color: tileColor),
      ),
      onTap: onTap,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(8.r),
      ),
    );
  }
}

class _RecordPaymentDialog extends StatefulWidget {
  final Invoice invoice;
  final Function(Payment) onPaymentRecorded;

  const _RecordPaymentDialog({
    required this.invoice,
    required this.onPaymentRecorded,
  });

  @override
  State<_RecordPaymentDialog> createState() => _RecordPaymentDialogState();
}

class _RecordPaymentDialogState extends State<_RecordPaymentDialog> {
  final _formKey = GlobalKey<FormState>();
  final _amountController = TextEditingController();
  PaymentMethod _selectedMethod = PaymentMethod.creditCard;
  bool _isSubmitting = false;

  @override
  void initState() {
    super.initState();
    _amountController.text = widget.invoice.totalAmount.toStringAsFixed(2);
  }

  @override
  void dispose() {
    _amountController.dispose();
    super.dispose();
  }

  Future<void> _recordPayment() async {
    if (!_formKey.currentState!.validate()) {
      return;
    }

    setState(() {
      _isSubmitting = true;
    });

    try {
      // Simulate API call
      await Future.delayed(const Duration(seconds: 1));

      final payment = Payment(
        id: 'payment_${DateTime.now().millisecondsSinceEpoch}',
        invoiceId: widget.invoice.id,
        amount: double.parse(_amountController.text),
        method: _selectedMethod,
        status: PaymentStatus.completed,
        transactionId: 'txn_${DateTime.now().millisecondsSinceEpoch}',
        processedAt: DateTime.now(),
        createdAt: DateTime.now(),
        updatedAt: DateTime.now(),
      );

      widget.onPaymentRecorded(payment);
      Navigator.pop(context);
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('invoice_detail.record_payment_error'.tr(args: [e.toString()])),
          backgroundColor: Colors.red,
        ),
      );
    } finally {
      setState(() {
        _isSubmitting = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: Text('invoice_detail.record_payment'.tr()),
      content: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextFormField(
              controller: _amountController,
              decoration: InputDecoration(
                labelText: 'invoice_detail.payment_amount'.tr(),
                prefixText: '\$',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8.r),
                ),
              ),
              keyboardType: TextInputType.number,
              validator: (value) {
                if (value == null || value.isEmpty) {
                  return 'invoice_detail.amount_required'.tr();
                }
                final amount = double.tryParse(value);
                if (amount == null || amount <= 0) {
                  return 'invoice_detail.invalid_amount'.tr();
                }
                return null;
              },
            ),
            SizedBox(height: 16.h),
            DropdownButtonFormField<PaymentMethod>(
              value: _selectedMethod,
              decoration: InputDecoration(
                labelText: 'invoice_detail.payment_method'.tr(),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8.r),
                ),
              ),
              items: PaymentMethod.values.map((method) {
                return DropdownMenuItem(
                  value: method,
                  child: Text(method.displayName.tr()),
                );
              }).toList(),
              onChanged: (value) {
                if (value != null) {
                  setState(() {
                    _selectedMethod = value;
                  });
                }
              },
            ),
          ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: _isSubmitting ? null : () => Navigator.pop(context),
          child: Text('common.cancel'.tr()),
        ),
        ElevatedButton(
          onPressed: _isSubmitting ? null : _recordPayment,
          child: _isSubmitting
              ? SizedBox(
                  width: 20.w,
                  height: 20.w,
                  child: const CircularProgressIndicator(strokeWidth: 2),
                )
              : Text('invoice_detail.record'.tr()),
        ),
      ],
    );
  }
}