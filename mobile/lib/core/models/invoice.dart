import 'package:json_annotation/json_annotation.dart';
import 'package:hive/hive.dart';
import 'user.dart';

part 'invoice.g.dart';

@JsonSerializable()
@HiveType(typeId: 11)
class Invoice extends HiveObject {
  @HiveField(0)
  @JsonKey(name: 'id')
  final String id;

  @HiveField(1)
  @JsonKey(name: 'invoice_number')
  final String invoiceNumber;

  @HiveField(2)
  @JsonKey(name: 'company_id')
  final String companyId;

  @HiveField(3)
  @JsonKey(name: 'company')
  final Company? company;

  @HiveField(4)
  @JsonKey(name: 'client_id')
  final String? clientId;

  @HiveField(5)
  @JsonKey(name: 'client')
  final User? client;

  @HiveField(6)
  @JsonKey(name: 'status')
  final String status;

  @HiveField(7)
  @JsonKey(name: 'subtotal')
  final double subtotal;

  @HiveField(8)
  @JsonKey(name: 'tax_amount')
  final double taxAmount;

  @HiveField(9)
  @JsonKey(name: 'discount_amount')
  final double discountAmount;

  @HiveField(10)
  @JsonKey(name: 'total_amount')
  final double totalAmount;

  @HiveField(11)
  @JsonKey(name: 'currency')
  final String currency;

  @HiveField(12)
  @JsonKey(name: 'issue_date')
  final DateTime issueDate;

  @HiveField(13)
  @JsonKey(name: 'due_date')
  final DateTime dueDate;

  @HiveField(14)
  @JsonKey(name: 'paid_date')
  final DateTime? paidDate;

  @HiveField(15)
  @JsonKey(name: 'created_at')
  final DateTime createdAt;

  @HiveField(16)
  @JsonKey(name: 'updated_at')
  final DateTime updatedAt;

  @HiveField(17)
  @JsonKey(name: 'items')
  final List<InvoiceItem>? items;

  @HiveField(18)
  @JsonKey(name: 'payments')
  final List<Payment>? payments;

  @HiveField(19)
  @JsonKey(name: 'notes')
  final String? notes;

  @HiveField(20)
  @JsonKey(name: 'terms')
  final String? terms;

  @HiveField(21)
  @JsonKey(name: 'billing_address')
  final Address? billingAddress;

  @HiveField(22)
  @JsonKey(name: 'shipping_address')
  final Address? shippingAddress;

  @HiveField(23)
  @JsonKey(name: 'tax_rate')
  final double taxRate;

  @HiveField(24)
  @JsonKey(name: 'discount_rate')
  final double discountRate;

  @HiveField(25)
  @JsonKey(name: 'late_fee')
  final double lateFee;

  @HiveField(26)
  @JsonKey(name: 'payment_method')
  final String? paymentMethod;

  @HiveField(27)
  @JsonKey(name: 'reference_number')
  final String? referenceNumber;

  @HiveField(28)
  @JsonKey(name: 'po_number')
  final String? poNumber;

  @HiveField(29)
  @JsonKey(name: 'recurring_id')
  final String? recurringId;

  @HiveField(30)
  @JsonKey(name: 'is_recurring')
  final bool isRecurring;

  @HiveField(31)
  @JsonKey(name: 'sent_date')
  final DateTime? sentDate;

  @HiveField(32)
  @JsonKey(name: 'viewed_date')
  final DateTime? viewedDate;

  @HiveField(33)
  @JsonKey(name: 'reminder_count')
  final int reminderCount;

  @HiveField(34)
  @JsonKey(name: 'last_reminder_date')
  final DateTime? lastReminderDate;

  Invoice({
    required this.id,
    required this.invoiceNumber,
    required this.companyId,
    this.company,
    this.clientId,
    this.client,
    required this.status,
    required this.subtotal,
    required this.taxAmount,
    required this.discountAmount,
    required this.totalAmount,
    this.currency = 'USD',
    required this.issueDate,
    required this.dueDate,
    this.paidDate,
    required this.createdAt,
    required this.updatedAt,
    this.items,
    this.payments,
    this.notes,
    this.terms,
    this.billingAddress,
    this.shippingAddress,
    this.taxRate = 0.0,
    this.discountRate = 0.0,
    this.lateFee = 0.0,
    this.paymentMethod,
    this.referenceNumber,
    this.poNumber,
    this.recurringId,
    this.isRecurring = false,
    this.sentDate,
    this.viewedDate,
    this.reminderCount = 0,
    this.lastReminderDate,
  });

  factory Invoice.fromJson(Map<String, dynamic> json) => _$InvoiceFromJson(json);
  Map<String, dynamic> toJson() => _$InvoiceToJson(this);

  bool get isDraft => status == 'draft';
  bool get isSent => status == 'sent';
  bool get isPaid => status == 'paid';
  bool get isPartiallyPaid => status == 'partially_paid';
  bool get isOverdue => status == 'overdue';
  bool get isCancelled => status == 'cancelled';
  bool get isRefunded => status == 'refunded';

  bool get isOverdueByDate {
    if (isPaid || isCancelled || isRefunded) return false;
    return DateTime.now().isAfter(dueDate);
  }

  bool get hasItems => items?.isNotEmpty == true;
  bool get hasPayments => payments?.isNotEmpty == true;

  int get itemsCount => items?.length ?? 0;
  int get paymentsCount => payments?.length ?? 0;

  double get paidAmount {
    if (payments == null) return 0.0;
    return payments!.fold(0.0, (sum, payment) => sum + payment.amount);
  }

  double get remainingAmount => totalAmount - paidAmount;

  double get paymentProgress => totalAmount > 0 ? (paidAmount / totalAmount) : 0.0;

  Duration get ageInDays => DateTime.now().difference(issueDate);

  Duration? get overdueDays {
    if (!isOverdueByDate) return null;
    return DateTime.now().difference(dueDate);
  }

  bool get isViewed => viewedDate != null;
  bool get isSentToClient => sentDate != null;

  String get statusDisplayName {
    switch (status) {
      case 'draft':
        return 'Draft';
      case 'sent':
        return 'Sent';
      case 'paid':
        return 'Paid';
      case 'partially_paid':
        return 'Partially Paid';
      case 'overdue':
        return 'Overdue';
      case 'cancelled':
        return 'Cancelled';
      case 'refunded':
        return 'Refunded';
      default:
        return status;
    }
  }

  String get formattedSubtotal => '${currency} ${subtotal.toStringAsFixed(2)}';
  String get formattedTaxAmount => '${currency} ${taxAmount.toStringAsFixed(2)}';
  String get formattedDiscountAmount => '${currency} ${discountAmount.toStringAsFixed(2)}';
  String get formattedTotalAmount => '${currency} ${totalAmount.toStringAsFixed(2)}';
  String get formattedPaidAmount => '${currency} ${paidAmount.toStringAsFixed(2)}';
  String get formattedRemainingAmount => '${currency} ${remainingAmount.toStringAsFixed(2)}';

  Invoice copyWith({
    String? id,
    String? invoiceNumber,
    String? companyId,
    Company? company,
    String? clientId,
    User? client,
    String? status,
    double? subtotal,
    double? taxAmount,
    double? discountAmount,
    double? totalAmount,
    String? currency,
    DateTime? issueDate,
    DateTime? dueDate,
    DateTime? paidDate,
    DateTime? createdAt,
    DateTime? updatedAt,
    List<InvoiceItem>? items,
    List<Payment>? payments,
    String? notes,
    String? terms,
    Address? billingAddress,
    Address? shippingAddress,
    double? taxRate,
    double? discountRate,
    double? lateFee,
    String? paymentMethod,
    String? referenceNumber,
    String? poNumber,
    String? recurringId,
    bool? isRecurring,
    DateTime? sentDate,
    DateTime? viewedDate,
    int? reminderCount,
    DateTime? lastReminderDate,
  }) {
    return Invoice(
      id: id ?? this.id,
      invoiceNumber: invoiceNumber ?? this.invoiceNumber,
      companyId: companyId ?? this.companyId,
      company: company ?? this.company,
      clientId: clientId ?? this.clientId,
      client: client ?? this.client,
      status: status ?? this.status,
      subtotal: subtotal ?? this.subtotal,
      taxAmount: taxAmount ?? this.taxAmount,
      discountAmount: discountAmount ?? this.discountAmount,
      totalAmount: totalAmount ?? this.totalAmount,
      currency: currency ?? this.currency,
      issueDate: issueDate ?? this.issueDate,
      dueDate: dueDate ?? this.dueDate,
      paidDate: paidDate ?? this.paidDate,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      items: items ?? this.items,
      payments: payments ?? this.payments,
      notes: notes ?? this.notes,
      terms: terms ?? this.terms,
      billingAddress: billingAddress ?? this.billingAddress,
      shippingAddress: shippingAddress ?? this.shippingAddress,
      taxRate: taxRate ?? this.taxRate,
      discountRate: discountRate ?? this.discountRate,
      lateFee: lateFee ?? this.lateFee,
      paymentMethod: paymentMethod ?? this.paymentMethod,
      referenceNumber: referenceNumber ?? this.referenceNumber,
      poNumber: poNumber ?? this.poNumber,
      recurringId: recurringId ?? this.recurringId,
      isRecurring: isRecurring ?? this.isRecurring,
      sentDate: sentDate ?? this.sentDate,
      viewedDate: viewedDate ?? this.viewedDate,
      reminderCount: reminderCount ?? this.reminderCount,
      lastReminderDate: lastReminderDate ?? this.lastReminderDate,
    );
  }

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;
    return other is Invoice && other.id == id;
  }

  @override
  int get hashCode => id.hashCode;

  @override
  String toString() {
    return 'Invoice{id: $id, invoiceNumber: $invoiceNumber, status: $status, totalAmount: $totalAmount}';
  }
}

@JsonSerializable()
@HiveType(typeId: 12)
class InvoiceItem extends HiveObject {
  @HiveField(0)
  @JsonKey(name: 'id')
  final String id;

  @HiveField(1)
  @JsonKey(name: 'invoice_id')
  final String invoiceId;

  @HiveField(2)
  @JsonKey(name: 'description')
  final String description;

  @HiveField(3)
  @JsonKey(name: 'quantity')
  final double quantity;

  @HiveField(4)
  @JsonKey(name: 'unit_price')
  final double unitPrice;

  @HiveField(5)
  @JsonKey(name: 'total_price')
  final double totalPrice;

  @HiveField(6)
  @JsonKey(name: 'tax_rate')
  final double taxRate;

  @HiveField(7)
  @JsonKey(name: 'tax_amount')
  final double taxAmount;

  @HiveField(8)
  @JsonKey(name: 'discount_rate')
  final double discountRate;

  @HiveField(9)
  @JsonKey(name: 'discount_amount')
  final double discountAmount;

  @HiveField(10)
  @JsonKey(name: 'product_id')
  final String? productId;

  @HiveField(11)
  @JsonKey(name: 'service_id')
  final String? serviceId;

  @HiveField(12)
  @JsonKey(name: 'unit')
  final String? unit;

  @HiveField(13)
  @JsonKey(name: 'notes')
  final String? notes;

  @HiveField(14)
  @JsonKey(name: 'sort_order')
  final int sortOrder;

  InvoiceItem({
    required this.id,
    required this.invoiceId,
    required this.description,
    required this.quantity,
    required this.unitPrice,
    required this.totalPrice,
    this.taxRate = 0.0,
    this.taxAmount = 0.0,
    this.discountRate = 0.0,
    this.discountAmount = 0.0,
    this.productId,
    this.serviceId,
    this.unit,
    this.notes,
    this.sortOrder = 0,
  });

  factory InvoiceItem.fromJson(Map<String, dynamic> json) => _$InvoiceItemFromJson(json);
  Map<String, dynamic> toJson() => _$InvoiceItemToJson(this);

  double get subtotal => quantity * unitPrice;
  double get finalAmount => totalPrice + taxAmount - discountAmount;

  bool get hasDiscount => discountAmount > 0;
  bool get hasTax => taxAmount > 0;

  InvoiceItem copyWith({
    String? id,
    String? invoiceId,
    String? description,
    double? quantity,
    double? unitPrice,
    double? totalPrice,
    double? taxRate,
    double? taxAmount,
    double? discountRate,
    double? discountAmount,
    String? productId,
    String? serviceId,
    String? unit,
    String? notes,
    int? sortOrder,
  }) {
    return InvoiceItem(
      id: id ?? this.id,
      invoiceId: invoiceId ?? this.invoiceId,
      description: description ?? this.description,
      quantity: quantity ?? this.quantity,
      unitPrice: unitPrice ?? this.unitPrice,
      totalPrice: totalPrice ?? this.totalPrice,
      taxRate: taxRate ?? this.taxRate,
      taxAmount: taxAmount ?? this.taxAmount,
      discountRate: discountRate ?? this.discountRate,
      discountAmount: discountAmount ?? this.discountAmount,
      productId: productId ?? this.productId,
      serviceId: serviceId ?? this.serviceId,
      unit: unit ?? this.unit,
      notes: notes ?? this.notes,
      sortOrder: sortOrder ?? this.sortOrder,
    );
  }

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;
    return other is InvoiceItem && other.id == id;
  }

  @override
  int get hashCode => id.hashCode;
}

@JsonSerializable()
@HiveType(typeId: 13)
class Payment extends HiveObject {
  @HiveField(0)
  @JsonKey(name: 'id')
  final String id;

  @HiveField(1)
  @JsonKey(name: 'invoice_id')
  final String invoiceId;

  @HiveField(2)
  @JsonKey(name: 'amount')
  final double amount;

  @HiveField(3)
  @JsonKey(name: 'currency')
  final String currency;

  @HiveField(4)
  @JsonKey(name: 'payment_method')
  final String paymentMethod;

  @HiveField(5)
  @JsonKey(name: 'payment_date')
  final DateTime paymentDate;

  @HiveField(6)
  @JsonKey(name: 'transaction_id')
  final String? transactionId;

  @HiveField(7)
  @JsonKey(name: 'reference_number')
  final String? referenceNumber;

  @HiveField(8)
  @JsonKey(name: 'notes')
  final String? notes;

  @HiveField(9)
  @JsonKey(name: 'status')
  final String status;

  @HiveField(10)
  @JsonKey(name: 'gateway')
  final String? gateway;

  @HiveField(11)
  @JsonKey(name: 'gateway_response')
  final String? gatewayResponse;

  @HiveField(12)
  @JsonKey(name: 'fee_amount')
  final double feeAmount;

  @HiveField(13)
  @JsonKey(name: 'net_amount')
  final double netAmount;

  @HiveField(14)
  @JsonKey(name: 'created_at')
  final DateTime createdAt;

  @HiveField(15)
  @JsonKey(name: 'updated_at')
  final DateTime updatedAt;

  @HiveField(16)
  @JsonKey(name: 'processed_by')
  final String? processedBy;

  @HiveField(17)
  @JsonKey(name: 'processor')
  final User? processor;

  Payment({
    required this.id,
    required this.invoiceId,
    required this.amount,
    this.currency = 'USD',
    required this.paymentMethod,
    required this.paymentDate,
    this.transactionId,
    this.referenceNumber,
    this.notes,
    this.status = 'completed',
    this.gateway,
    this.gatewayResponse,
    this.feeAmount = 0.0,
    required this.netAmount,
    required this.createdAt,
    required this.updatedAt,
    this.processedBy,
    this.processor,
  });

  factory Payment.fromJson(Map<String, dynamic> json) => _$PaymentFromJson(json);
  Map<String, dynamic> toJson() => _$PaymentToJson(this);

  bool get isCompleted => status == 'completed';
  bool get isPending => status == 'pending';
  bool get isFailed => status == 'failed';
  bool get isRefunded => status == 'refunded';

  String get formattedAmount => '${currency} ${amount.toStringAsFixed(2)}';
  String get formattedNetAmount => '${currency} ${netAmount.toStringAsFixed(2)}';
  String get formattedFeeAmount => '${currency} ${feeAmount.toStringAsFixed(2)}';

  String get statusDisplayName {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'pending':
        return 'Pending';
      case 'failed':
        return 'Failed';
      case 'refunded':
        return 'Refunded';
      default:
        return status;
    }
  }

  String get paymentMethodDisplayName {
    switch (paymentMethod) {
      case 'credit_card':
        return 'Credit Card';
      case 'debit_card':
        return 'Debit Card';
      case 'bank_transfer':
        return 'Bank Transfer';
      case 'paypal':
        return 'PayPal';
      case 'stripe':
        return 'Stripe';
      case 'cash':
        return 'Cash';
      case 'check':
        return 'Check';
      default:
        return paymentMethod;
    }
  }

  Payment copyWith({
    String? id,
    String? invoiceId,
    double? amount,
    String? currency,
    String? paymentMethod,
    DateTime? paymentDate,
    String? transactionId,
    String? referenceNumber,
    String? notes,
    String? status,
    String? gateway,
    String? gatewayResponse,
    double? feeAmount,
    double? netAmount,
    DateTime? createdAt,
    DateTime? updatedAt,
    String? processedBy,
    User? processor,
  }) {
    return Payment(
      id: id ?? this.id,
      invoiceId: invoiceId ?? this.invoiceId,
      amount: amount ?? this.amount,
      currency: currency ?? this.currency,
      paymentMethod: paymentMethod ?? this.paymentMethod,
      paymentDate: paymentDate ?? this.paymentDate,
      transactionId: transactionId ?? this.transactionId,
      referenceNumber: referenceNumber ?? this.referenceNumber,
      notes: notes ?? this.notes,
      status: status ?? this.status,
      gateway: gateway ?? this.gateway,
      gatewayResponse: gatewayResponse ?? this.gatewayResponse,
      feeAmount: feeAmount ?? this.feeAmount,
      netAmount: netAmount ?? this.netAmount,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      processedBy: processedBy ?? this.processedBy,
      processor: processor ?? this.processor,
    );
  }

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;
    return other is Payment && other.id == id;
  }

  @override
  int get hashCode => id.hashCode;
}

@JsonSerializable()
class InvoiceFilter {
  @JsonKey(name: 'status')
  final List<String>? status;

  @JsonKey(name: 'client_id')
  final List<String>? clientId;

  @JsonKey(name: 'issue_date_from')
  final DateTime? issueDateFrom;

  @JsonKey(name: 'issue_date_to')
  final DateTime? issueDateTo;

  @JsonKey(name: 'due_date_from')
  final DateTime? dueDateFrom;

  @JsonKey(name: 'due_date_to')
  final DateTime? dueDateTo;

  @JsonKey(name: 'amount_from')
  final double? amountFrom;

  @JsonKey(name: 'amount_to')
  final double? amountTo;

  @JsonKey(name: 'search')
  final String? search;

  @JsonKey(name: 'overdue')
  final bool? overdue;

  @JsonKey(name: 'recurring')
  final bool? recurring;

  @JsonKey(name: 'currency')
  final List<String>? currency;

  InvoiceFilter({
    this.status,
    this.clientId,
    this.issueDateFrom,
    this.issueDateTo,
    this.dueDateFrom,
    this.dueDateTo,
    this.amountFrom,
    this.amountTo,
    this.search,
    this.overdue,
    this.recurring,
    this.currency,
  });

  factory InvoiceFilter.fromJson(Map<String, dynamic> json) => _$InvoiceFilterFromJson(json);
  Map<String, dynamic> toJson() => _$InvoiceFilterToJson(this);

  bool get isEmpty {
    return status == null &&
        clientId == null &&
        issueDateFrom == null &&
        issueDateTo == null &&
        dueDateFrom == null &&
        dueDateTo == null &&
        amountFrom == null &&
        amountTo == null &&
        search == null &&
        overdue == null &&
        recurring == null &&
        currency == null;
  }

  InvoiceFilter copyWith({
    List<String>? status,
    List<String>? clientId,
    DateTime? issueDateFrom,
    DateTime? issueDateTo,
    DateTime? dueDateFrom,
    DateTime? dueDateTo,
    double? amountFrom,
    double? amountTo,
    String? search,
    bool? overdue,
    bool? recurring,
    List<String>? currency,
  }) {
    return InvoiceFilter(
      status: status ?? this.status,
      clientId: clientId ?? this.clientId,
      issueDateFrom: issueDateFrom ?? this.issueDateFrom,
      issueDateTo: issueDateTo ?? this.issueDateTo,
      dueDateFrom: dueDateFrom ?? this.dueDateFrom,
      dueDateTo: dueDateTo ?? this.dueDateTo,
      amountFrom: amountFrom ?? this.amountFrom,
      amountTo: amountTo ?? this.amountTo,
      search: search ?? this.search,
      overdue: overdue ?? this.overdue,
      recurring: recurring ?? this.recurring,
      currency: currency ?? this.currency,
    );
  }

  InvoiceFilter clear() {
    return InvoiceFilter();
  }
}