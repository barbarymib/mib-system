import 'package:json_annotation/json_annotation.dart';
import 'package:hive/hive.dart';
import 'user.dart';

part 'ticket.g.dart';

@JsonSerializable()
@HiveType(typeId: 7)
class Ticket extends HiveObject {
  @HiveField(0)
  @JsonKey(name: 'id')
  final String id;

  @HiveField(1)
  @JsonKey(name: 'ticket_number')
  final String ticketNumber;

  @HiveField(2)
  @JsonKey(name: 'title')
  final String title;

  @HiveField(3)
  @JsonKey(name: 'description')
  final String description;

  @HiveField(4)
  @JsonKey(name: 'status')
  final String status;

  @HiveField(5)
  @JsonKey(name: 'priority')
  final String priority;

  @HiveField(6)
  @JsonKey(name: 'category')
  final String? category;

  @HiveField(7)
  @JsonKey(name: 'subcategory')
  final String? subcategory;

  @HiveField(8)
  @JsonKey(name: 'requester_id')
  final String requesterId;

  @HiveField(9)
  @JsonKey(name: 'requester')
  final User? requester;

  @HiveField(10)
  @JsonKey(name: 'assignee_id')
  final String? assigneeId;

  @HiveField(11)
  @JsonKey(name: 'assignee')
  final User? assignee;

  @HiveField(12)
  @JsonKey(name: 'company_id')
  final String companyId;

  @HiveField(13)
  @JsonKey(name: 'company')
  final Company? company;

  @HiveField(14)
  @JsonKey(name: 'due_date')
  final DateTime? dueDate;

  @HiveField(15)
  @JsonKey(name: 'resolved_at')
  final DateTime? resolvedAt;

  @HiveField(16)
  @JsonKey(name: 'closed_at')
  final DateTime? closedAt;

  @HiveField(17)
  @JsonKey(name: 'created_at')
  final DateTime createdAt;

  @HiveField(18)
  @JsonKey(name: 'updated_at')
  final DateTime updatedAt;

  @HiveField(19)
  @JsonKey(name: 'attachments')
  final List<TicketAttachment>? attachments;

  @HiveField(20)
  @JsonKey(name: 'comments')
  final List<TicketComment>? comments;

  @HiveField(21)
  @JsonKey(name: 'tags')
  final List<String>? tags;

  @HiveField(22)
  @JsonKey(name: 'estimated_hours')
  final double? estimatedHours;

  @HiveField(23)
  @JsonKey(name: 'actual_hours')
  final double? actualHours;

  @HiveField(24)
  @JsonKey(name: 'resolution')
  final String? resolution;

  @HiveField(25)
  @JsonKey(name: 'satisfaction_rating')
  final int? satisfactionRating;

  @HiveField(26)
  @JsonKey(name: 'satisfaction_comment')
  final String? satisfactionComment;

  @HiveField(27)
  @JsonKey(name: 'source')
  final String source;

  @HiveField(28)
  @JsonKey(name: 'urgency')
  final String? urgency;

  @HiveField(29)
  @JsonKey(name: 'impact')
  final String? impact;

  @HiveField(30)
  @JsonKey(name: 'location')
  final String? location;

  @HiveField(31)
  @JsonKey(name: 'asset_id')
  final String? assetId;

  @HiveField(32)
  @JsonKey(name: 'parent_ticket_id')
  final String? parentTicketId;

  @HiveField(33)
  @JsonKey(name: 'child_tickets')
  final List<String>? childTickets;

  @HiveField(34)
  @JsonKey(name: 'sla_breach')
  final bool slaBreach;

  @HiveField(35)
  @JsonKey(name: 'first_response_at')
  final DateTime? firstResponseAt;

  @HiveField(36)
  @JsonKey(name: 'last_activity_at')
  final DateTime? lastActivityAt;

  Ticket({
    required this.id,
    required this.ticketNumber,
    required this.title,
    required this.description,
    required this.status,
    required this.priority,
    this.category,
    this.subcategory,
    required this.requesterId,
    this.requester,
    this.assigneeId,
    this.assignee,
    required this.companyId,
    this.company,
    this.dueDate,
    this.resolvedAt,
    this.closedAt,
    required this.createdAt,
    required this.updatedAt,
    this.attachments,
    this.comments,
    this.tags,
    this.estimatedHours,
    this.actualHours,
    this.resolution,
    this.satisfactionRating,
    this.satisfactionComment,
    this.source = 'mobile',
    this.urgency,
    this.impact,
    this.location,
    this.assetId,
    this.parentTicketId,
    this.childTickets,
    this.slaBreach = false,
    this.firstResponseAt,
    this.lastActivityAt,
  });

  factory Ticket.fromJson(Map<String, dynamic> json) => _$TicketFromJson(json);
  Map<String, dynamic> toJson() => _$TicketToJson(this);

  bool get isOpen => status == 'open';
  bool get isInProgress => status == 'in_progress';
  bool get isPending => status == 'pending';
  bool get isResolved => status == 'resolved';
  bool get isClosed => status == 'closed';
  bool get isCancelled => status == 'cancelled';

  bool get isOverdue {
    if (dueDate == null || isClosed || isCancelled) return false;
    return DateTime.now().isAfter(dueDate!);
  }

  bool get hasAttachments => attachments?.isNotEmpty == true;
  bool get hasComments => comments?.isNotEmpty == true;
  bool get hasTags => tags?.isNotEmpty == true;

  int get commentsCount => comments?.length ?? 0;
  int get attachmentsCount => attachments?.length ?? 0;

  Duration? get ageInDays {
    return DateTime.now().difference(createdAt);
  }

  Duration? get timeToResolution {
    if (resolvedAt == null) return null;
    return resolvedAt!.difference(createdAt);
  }

  Duration? get timeToFirstResponse {
    if (firstResponseAt == null) return null;
    return firstResponseAt!.difference(createdAt);
  }

  bool get isAssigned => assigneeId != null;

  bool get hasParent => parentTicketId != null;
  bool get hasChildren => childTickets?.isNotEmpty == true;

  String get statusDisplayName {
    switch (status) {
      case 'open':
        return 'Open';
      case 'in_progress':
        return 'In Progress';
      case 'pending':
        return 'Pending';
      case 'resolved':
        return 'Resolved';
      case 'closed':
        return 'Closed';
      case 'cancelled':
        return 'Cancelled';
      default:
        return status;
    }
  }

  String get priorityDisplayName {
    switch (priority) {
      case 'low':
        return 'Low';
      case 'medium':
        return 'Medium';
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

  Ticket copyWith({
    String? id,
    String? ticketNumber,
    String? title,
    String? description,
    String? status,
    String? priority,
    String? category,
    String? subcategory,
    String? requesterId,
    User? requester,
    String? assigneeId,
    User? assignee,
    String? companyId,
    Company? company,
    DateTime? dueDate,
    DateTime? resolvedAt,
    DateTime? closedAt,
    DateTime? createdAt,
    DateTime? updatedAt,
    List<TicketAttachment>? attachments,
    List<TicketComment>? comments,
    List<String>? tags,
    double? estimatedHours,
    double? actualHours,
    String? resolution,
    int? satisfactionRating,
    String? satisfactionComment,
    String? source,
    String? urgency,
    String? impact,
    String? location,
    String? assetId,
    String? parentTicketId,
    List<String>? childTickets,
    bool? slaBreach,
    DateTime? firstResponseAt,
    DateTime? lastActivityAt,
  }) {
    return Ticket(
      id: id ?? this.id,
      ticketNumber: ticketNumber ?? this.ticketNumber,
      title: title ?? this.title,
      description: description ?? this.description,
      status: status ?? this.status,
      priority: priority ?? this.priority,
      category: category ?? this.category,
      subcategory: subcategory ?? this.subcategory,
      requesterId: requesterId ?? this.requesterId,
      requester: requester ?? this.requester,
      assigneeId: assigneeId ?? this.assigneeId,
      assignee: assignee ?? this.assignee,
      companyId: companyId ?? this.companyId,
      company: company ?? this.company,
      dueDate: dueDate ?? this.dueDate,
      resolvedAt: resolvedAt ?? this.resolvedAt,
      closedAt: closedAt ?? this.closedAt,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      attachments: attachments ?? this.attachments,
      comments: comments ?? this.comments,
      tags: tags ?? this.tags,
      estimatedHours: estimatedHours ?? this.estimatedHours,
      actualHours: actualHours ?? this.actualHours,
      resolution: resolution ?? this.resolution,
      satisfactionRating: satisfactionRating ?? this.satisfactionRating,
      satisfactionComment: satisfactionComment ?? this.satisfactionComment,
      source: source ?? this.source,
      urgency: urgency ?? this.urgency,
      impact: impact ?? this.impact,
      location: location ?? this.location,
      assetId: assetId ?? this.assetId,
      parentTicketId: parentTicketId ?? this.parentTicketId,
      childTickets: childTickets ?? this.childTickets,
      slaBreach: slaBreach ?? this.slaBreach,
      firstResponseAt: firstResponseAt ?? this.firstResponseAt,
      lastActivityAt: lastActivityAt ?? this.lastActivityAt,
    );
  }

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;
    return other is Ticket && other.id == id;
  }

  @override
  int get hashCode => id.hashCode;

  @override
  String toString() {
    return 'Ticket{id: $id, ticketNumber: $ticketNumber, title: $title, status: $status}';
  }
}

@JsonSerializable()
@HiveType(typeId: 8)
class TicketComment extends HiveObject {
  @HiveField(0)
  @JsonKey(name: 'id')
  final String id;

  @HiveField(1)
  @JsonKey(name: 'ticket_id')
  final String ticketId;

  @HiveField(2)
  @JsonKey(name: 'content')
  final String content;

  @HiveField(3)
  @JsonKey(name: 'author_id')
  final String authorId;

  @HiveField(4)
  @JsonKey(name: 'author')
  final User? author;

  @HiveField(5)
  @JsonKey(name: 'is_internal')
  final bool isInternal;

  @HiveField(6)
  @JsonKey(name: 'is_system')
  final bool isSystem;

  @HiveField(7)
  @JsonKey(name: 'created_at')
  final DateTime createdAt;

  @HiveField(8)
  @JsonKey(name: 'updated_at')
  final DateTime updatedAt;

  @HiveField(9)
  @JsonKey(name: 'attachments')
  final List<TicketAttachment>? attachments;

  @HiveField(10)
  @JsonKey(name: 'mentions')
  final List<String>? mentions;

  @HiveField(11)
  @JsonKey(name: 'edited_at')
  final DateTime? editedAt;

  @HiveField(12)
  @JsonKey(name: 'parent_comment_id')
  final String? parentCommentId;

  TicketComment({
    required this.id,
    required this.ticketId,
    required this.content,
    required this.authorId,
    this.author,
    this.isInternal = false,
    this.isSystem = false,
    required this.createdAt,
    required this.updatedAt,
    this.attachments,
    this.mentions,
    this.editedAt,
    this.parentCommentId,
  });

  factory TicketComment.fromJson(Map<String, dynamic> json) => _$TicketCommentFromJson(json);
  Map<String, dynamic> toJson() => _$TicketCommentToJson(this);

  bool get hasAttachments => attachments?.isNotEmpty == true;
  bool get hasMentions => mentions?.isNotEmpty == true;
  bool get isEdited => editedAt != null;
  bool get isReply => parentCommentId != null;

  TicketComment copyWith({
    String? id,
    String? ticketId,
    String? content,
    String? authorId,
    User? author,
    bool? isInternal,
    bool? isSystem,
    DateTime? createdAt,
    DateTime? updatedAt,
    List<TicketAttachment>? attachments,
    List<String>? mentions,
    DateTime? editedAt,
    String? parentCommentId,
  }) {
    return TicketComment(
      id: id ?? this.id,
      ticketId: ticketId ?? this.ticketId,
      content: content ?? this.content,
      authorId: authorId ?? this.authorId,
      author: author ?? this.author,
      isInternal: isInternal ?? this.isInternal,
      isSystem: isSystem ?? this.isSystem,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      attachments: attachments ?? this.attachments,
      mentions: mentions ?? this.mentions,
      editedAt: editedAt ?? this.editedAt,
      parentCommentId: parentCommentId ?? this.parentCommentId,
    );
  }

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;
    return other is TicketComment && other.id == id;
  }

  @override
  int get hashCode => id.hashCode;
}

@JsonSerializable()
@HiveType(typeId: 9)
class TicketAttachment extends HiveObject {
  @HiveField(0)
  @JsonKey(name: 'id')
  final String id;

  @HiveField(1)
  @JsonKey(name: 'ticket_id')
  final String? ticketId;

  @HiveField(2)
  @JsonKey(name: 'comment_id')
  final String? commentId;

  @HiveField(3)
  @JsonKey(name: 'filename')
  final String filename;

  @HiveField(4)
  @JsonKey(name: 'original_filename')
  final String originalFilename;

  @HiveField(5)
  @JsonKey(name: 'file_path')
  final String filePath;

  @HiveField(6)
  @JsonKey(name: 'file_url')
  final String? fileUrl;

  @HiveField(7)
  @JsonKey(name: 'file_size')
  final int fileSize;

  @HiveField(8)
  @JsonKey(name: 'mime_type')
  final String mimeType;

  @HiveField(9)
  @JsonKey(name: 'uploaded_by')
  final String uploadedBy;

  @HiveField(10)
  @JsonKey(name: 'uploader')
  final User? uploader;

  @HiveField(11)
  @JsonKey(name: 'created_at')
  final DateTime createdAt;

  @HiveField(12)
  @JsonKey(name: 'thumbnail_url')
  final String? thumbnailUrl;

  @HiveField(13)
  @JsonKey(name: 'is_image')
  final bool isImage;

  @HiveField(14)
  @JsonKey(name: 'is_document')
  final bool isDocument;

  @HiveField(15)
  @JsonKey(name: 'download_count')
  final int downloadCount;

  TicketAttachment({
    required this.id,
    this.ticketId,
    this.commentId,
    required this.filename,
    required this.originalFilename,
    required this.filePath,
    this.fileUrl,
    required this.fileSize,
    required this.mimeType,
    required this.uploadedBy,
    this.uploader,
    required this.createdAt,
    this.thumbnailUrl,
    this.isImage = false,
    this.isDocument = false,
    this.downloadCount = 0,
  });

  factory TicketAttachment.fromJson(Map<String, dynamic> json) => _$TicketAttachmentFromJson(json);
  Map<String, dynamic> toJson() => _$TicketAttachmentToJson(this);

  String get fileExtension {
    return filename.split('.').last.toLowerCase();
  }

  String get fileSizeFormatted {
    if (fileSize < 1024) return '${fileSize}B';
    if (fileSize < 1024 * 1024) return '${(fileSize / 1024).toStringAsFixed(1)}KB';
    if (fileSize < 1024 * 1024 * 1024) return '${(fileSize / (1024 * 1024)).toStringAsFixed(1)}MB';
    return '${(fileSize / (1024 * 1024 * 1024)).toStringAsFixed(1)}GB';
  }

  bool get hasThumbnail => thumbnailUrl != null && thumbnailUrl!.isNotEmpty;

  TicketAttachment copyWith({
    String? id,
    String? ticketId,
    String? commentId,
    String? filename,
    String? originalFilename,
    String? filePath,
    String? fileUrl,
    int? fileSize,
    String? mimeType,
    String? uploadedBy,
    User? uploader,
    DateTime? createdAt,
    String? thumbnailUrl,
    bool? isImage,
    bool? isDocument,
    int? downloadCount,
  }) {
    return TicketAttachment(
      id: id ?? this.id,
      ticketId: ticketId ?? this.ticketId,
      commentId: commentId ?? this.commentId,
      filename: filename ?? this.filename,
      originalFilename: originalFilename ?? this.originalFilename,
      filePath: filePath ?? this.filePath,
      fileUrl: fileUrl ?? this.fileUrl,
      fileSize: fileSize ?? this.fileSize,
      mimeType: mimeType ?? this.mimeType,
      uploadedBy: uploadedBy ?? this.uploadedBy,
      uploader: uploader ?? this.uploader,
      createdAt: createdAt ?? this.createdAt,
      thumbnailUrl: thumbnailUrl ?? this.thumbnailUrl,
      isImage: isImage ?? this.isImage,
      isDocument: isDocument ?? this.isDocument,
      downloadCount: downloadCount ?? this.downloadCount,
    );
  }

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;
    return other is TicketAttachment && other.id == id;
  }

  @override
  int get hashCode => id.hashCode;
}

@JsonSerializable()
@HiveType(typeId: 10)
class TicketCategory extends HiveObject {
  @HiveField(0)
  @JsonKey(name: 'id')
  final String id;

  @HiveField(1)
  @JsonKey(name: 'name')
  final String name;

  @HiveField(2)
  @JsonKey(name: 'description')
  final String? description;

  @HiveField(3)
  @JsonKey(name: 'color')
  final String? color;

  @HiveField(4)
  @JsonKey(name: 'icon')
  final String? icon;

  @HiveField(5)
  @JsonKey(name: 'parent_id')
  final String? parentId;

  @HiveField(6)
  @JsonKey(name: 'company_id')
  final String companyId;

  @HiveField(7)
  @JsonKey(name: 'is_active')
  final bool isActive;

  @HiveField(8)
  @JsonKey(name: 'sort_order')
  final int sortOrder;

  @HiveField(9)
  @JsonKey(name: 'created_at')
  final DateTime createdAt;

  @HiveField(10)
  @JsonKey(name: 'updated_at')
  final DateTime updatedAt;

  @HiveField(11)
  @JsonKey(name: 'subcategories')
  final List<TicketCategory>? subcategories;

  TicketCategory({
    required this.id,
    required this.name,
    this.description,
    this.color,
    this.icon,
    this.parentId,
    required this.companyId,
    this.isActive = true,
    this.sortOrder = 0,
    required this.createdAt,
    required this.updatedAt,
    this.subcategories,
  });

  factory TicketCategory.fromJson(Map<String, dynamic> json) => _$TicketCategoryFromJson(json);
  Map<String, dynamic> toJson() => _$TicketCategoryToJson(this);

  bool get isParent => parentId == null;
  bool get isSubcategory => parentId != null;
  bool get hasSubcategories => subcategories?.isNotEmpty == true;

  TicketCategory copyWith({
    String? id,
    String? name,
    String? description,
    String? color,
    String? icon,
    String? parentId,
    String? companyId,
    bool? isActive,
    int? sortOrder,
    DateTime? createdAt,
    DateTime? updatedAt,
    List<TicketCategory>? subcategories,
  }) {
    return TicketCategory(
      id: id ?? this.id,
      name: name ?? this.name,
      description: description ?? this.description,
      color: color ?? this.color,
      icon: icon ?? this.icon,
      parentId: parentId ?? this.parentId,
      companyId: companyId ?? this.companyId,
      isActive: isActive ?? this.isActive,
      sortOrder: sortOrder ?? this.sortOrder,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      subcategories: subcategories ?? this.subcategories,
    );
  }

  @override
  bool operator ==(Object other) {
    if (identical(this, other)) return true;
    return other is TicketCategory && other.id == id;
  }

  @override
  int get hashCode => id.hashCode;
}

@JsonSerializable()
class TicketFilter {
  @JsonKey(name: 'status')
  final List<String>? status;

  @JsonKey(name: 'priority')
  final List<String>? priority;

  @JsonKey(name: 'category')
  final List<String>? category;

  @JsonKey(name: 'assignee_id')
  final List<String>? assigneeId;

  @JsonKey(name: 'requester_id')
  final List<String>? requesterId;

  @JsonKey(name: 'created_from')
  final DateTime? createdFrom;

  @JsonKey(name: 'created_to')
  final DateTime? createdTo;

  @JsonKey(name: 'due_from')
  final DateTime? dueFrom;

  @JsonKey(name: 'due_to')
  final DateTime? dueTo;

  @JsonKey(name: 'search')
  final String? search;

  @JsonKey(name: 'tags')
  final List<String>? tags;

  @JsonKey(name: 'overdue')
  final bool? overdue;

  @JsonKey(name: 'unassigned')
  final bool? unassigned;

  @JsonKey(name: 'sla_breach')
  final bool? slaBreach;

  TicketFilter({
    this.status,
    this.priority,
    this.category,
    this.assigneeId,
    this.requesterId,
    this.createdFrom,
    this.createdTo,
    this.dueFrom,
    this.dueTo,
    this.search,
    this.tags,
    this.overdue,
    this.unassigned,
    this.slaBreach,
  });

  factory TicketFilter.fromJson(Map<String, dynamic> json) => _$TicketFilterFromJson(json);
  Map<String, dynamic> toJson() => _$TicketFilterToJson(this);

  bool get isEmpty {
    return status == null &&
        priority == null &&
        category == null &&
        assigneeId == null &&
        requesterId == null &&
        createdFrom == null &&
        createdTo == null &&
        dueFrom == null &&
        dueTo == null &&
        search == null &&
        tags == null &&
        overdue == null &&
        unassigned == null &&
        slaBreach == null;
  }

  TicketFilter copyWith({
    List<String>? status,
    List<String>? priority,
    List<String>? category,
    List<String>? assigneeId,
    List<String>? requesterId,
    DateTime? createdFrom,
    DateTime? createdTo,
    DateTime? dueFrom,
    DateTime? dueTo,
    String? search,
    List<String>? tags,
    bool? overdue,
    bool? unassigned,
    bool? slaBreach,
  }) {
    return TicketFilter(
      status: status ?? this.status,
      priority: priority ?? this.priority,
      category: category ?? this.category,
      assigneeId: assigneeId ?? this.assigneeId,
      requesterId: requesterId ?? this.requesterId,
      createdFrom: createdFrom ?? this.createdFrom,
      createdTo: createdTo ?? this.createdTo,
      dueFrom: dueFrom ?? this.dueFrom,
      dueTo: dueTo ?? this.dueTo,
      search: search ?? this.search,
      tags: tags ?? this.tags,
      overdue: overdue ?? this.overdue,
      unassigned: unassigned ?? this.unassigned,
      slaBreach: slaBreach ?? this.slaBreach,
    );
  }

  TicketFilter clear() {
    return TicketFilter();
  }
}