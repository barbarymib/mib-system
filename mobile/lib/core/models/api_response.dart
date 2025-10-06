import 'package:json_annotation/json_annotation.dart';

part 'api_response.g.dart';

@JsonSerializable(genericArgumentFactories: true)
class ApiResponse<T> {
  @JsonKey(name: 'success')
  final bool success;

  @JsonKey(name: 'message')
  final String? message;

  @JsonKey(name: 'data')
  final T? data;

  @JsonKey(name: 'error')
  final ApiError? error;

  @JsonKey(name: 'meta')
  final ResponseMeta? meta;

  @JsonKey(name: 'timestamp')
  final DateTime? timestamp;

  @JsonKey(name: 'request_id')
  final String? requestId;

  @JsonKey(name: 'version')
  final String? version;

  ApiResponse({
    required this.success,
    this.message,
    this.data,
    this.error,
    this.meta,
    this.timestamp,
    this.requestId,
    this.version,
  });

  factory ApiResponse.fromJson(
    Map<String, dynamic> json,
    T Function(Object? json) fromJsonT,
  ) =>
      _$ApiResponseFromJson(json, fromJsonT);

  Map<String, dynamic> toJson(Object Function(T value) toJsonT) =>
      _$ApiResponseToJson(this, toJsonT);

  // Success response factory
  factory ApiResponse.success({
    T? data,
    String? message,
    ResponseMeta? meta,
  }) {
    return ApiResponse<T>(
      success: true,
      data: data,
      message: message,
      meta: meta,
      timestamp: DateTime.now(),
    );
  }

  // Error response factory
  factory ApiResponse.error({
    required ApiError error,
    String? message,
  }) {
    return ApiResponse<T>(
      success: false,
      error: error,
      message: message,
      timestamp: DateTime.now(),
    );
  }

  bool get isSuccess => success && error == null;
  bool get isError => !success || error != null;
  bool get hasData => data != null;
  bool get hasMeta => meta != null;

  ApiResponse<T> copyWith({
    bool? success,
    String? message,
    T? data,
    ApiError? error,
    ResponseMeta? meta,
    DateTime? timestamp,
    String? requestId,
    String? version,
  }) {
    return ApiResponse<T>(
      success: success ?? this.success,
      message: message ?? this.message,
      data: data ?? this.data,
      error: error ?? this.error,
      meta: meta ?? this.meta,
      timestamp: timestamp ?? this.timestamp,
      requestId: requestId ?? this.requestId,
      version: version ?? this.version,
    );
  }

  @override
  String toString() {
    return 'ApiResponse{success: $success, message: $message, hasData: $hasData, error: $error}';
  }
}

@JsonSerializable()
class ApiError {
  @JsonKey(name: 'code')
  final String code;

  @JsonKey(name: 'message')
  final String message;

  @JsonKey(name: 'details')
  final String? details;

  @JsonKey(name: 'field')
  final String? field;

  @JsonKey(name: 'validation_errors')
  final Map<String, List<String>>? validationErrors;

  @JsonKey(name: 'stack_trace')
  final String? stackTrace;

  @JsonKey(name: 'inner_error')
  final ApiError? innerError;

  @JsonKey(name: 'help_url')
  final String? helpUrl;

  @JsonKey(name: 'correlation_id')
  final String? correlationId;

  ApiError({
    required this.code,
    required this.message,
    this.details,
    this.field,
    this.validationErrors,
    this.stackTrace,
    this.innerError,
    this.helpUrl,
    this.correlationId,
  });

  factory ApiError.fromJson(Map<String, dynamic> json) => _$ApiErrorFromJson(json);
  Map<String, dynamic> toJson() => _$ApiErrorToJson(this);

  bool get hasValidationErrors => validationErrors != null && validationErrors!.isNotEmpty;
  bool get hasInnerError => innerError != null;
  bool get hasStackTrace => stackTrace != null && stackTrace!.isNotEmpty;

  // Common error types
  bool get isNetworkError => code == 'NETWORK_ERROR';
  bool get isTimeoutError => code == 'TIMEOUT_ERROR';
  bool get isAuthenticationError => code == 'AUTHENTICATION_ERROR';
  bool get isAuthorizationError => code == 'AUTHORIZATION_ERROR';
  bool get isValidationError => code == 'VALIDATION_ERROR';
  bool get isNotFoundError => code == 'NOT_FOUND_ERROR';
  bool get isServerError => code == 'SERVER_ERROR';
  bool get isRateLimitError => code == 'RATE_LIMIT_ERROR';
  bool get isMaintenanceError => code == 'MAINTENANCE_ERROR';

  String get userFriendlyMessage {
    switch (code) {
      case 'NETWORK_ERROR':
        return 'Network connection error. Please check your internet connection.';
      case 'TIMEOUT_ERROR':
        return 'Request timed out. Please try again.';
      case 'AUTHENTICATION_ERROR':
        return 'Authentication failed. Please log in again.';
      case 'AUTHORIZATION_ERROR':
        return 'You don\'t have permission to perform this action.';
      case 'VALIDATION_ERROR':
        return 'Please check your input and try again.';
      case 'NOT_FOUND_ERROR':
        return 'The requested resource was not found.';
      case 'SERVER_ERROR':
        return 'Server error occurred. Please try again later.';
      case 'RATE_LIMIT_ERROR':
        return 'Too many requests. Please wait and try again.';
      case 'MAINTENANCE_ERROR':
        return 'System is under maintenance. Please try again later.';
      default:
        return message;
    }
  }

  List<String> get allValidationMessages {
    if (!hasValidationErrors) return [];
    return validationErrors!.values.expand((messages) => messages).toList();
  }

  String? getFieldError(String fieldName) {
    if (!hasValidationErrors) return null;
    final fieldErrors = validationErrors![fieldName];
    return fieldErrors?.isNotEmpty == true ? fieldErrors!.first : null;
  }

  ApiError copyWith({
    String? code,
    String? message,
    String? details,
    String? field,
    Map<String, List<String>>? validationErrors,
    String? stackTrace,
    ApiError? innerError,
    String? helpUrl,
    String? correlationId,
  }) {
    return ApiError(
      code: code ?? this.code,
      message: message ?? this.message,
      details: details ?? this.details,
      field: field ?? this.field,
      validationErrors: validationErrors ?? this.validationErrors,
      stackTrace: stackTrace ?? this.stackTrace,
      innerError: innerError ?? this.innerError,
      helpUrl: helpUrl ?? this.helpUrl,
      correlationId: correlationId ?? this.correlationId,
    );
  }

  @override
  String toString() {
    return 'ApiError{code: $code, message: $message, field: $field}';
  }
}

@JsonSerializable()
class ResponseMeta {
  @JsonKey(name: 'pagination')
  final PaginationMeta? pagination;

  @JsonKey(name: 'filters')
  final Map<String, dynamic>? filters;

  @JsonKey(name: 'sorting')
  final SortingMeta? sorting;

  @JsonKey(name: 'total_count')
  final int? totalCount;

  @JsonKey(name: 'execution_time')
  final double? executionTime;

  @JsonKey(name: 'cache_hit')
  final bool? cacheHit;

  @JsonKey(name: 'cache_ttl')
  final int? cacheTtl;

  @JsonKey(name: 'rate_limit')
  final RateLimitMeta? rateLimit;

  @JsonKey(name: 'warnings')
  final List<String>? warnings;

  @JsonKey(name: 'deprecation_notice')
  final String? deprecationNotice;

  ResponseMeta({
    this.pagination,
    this.filters,
    this.sorting,
    this.totalCount,
    this.executionTime,
    this.cacheHit,
    this.cacheTtl,
    this.rateLimit,
    this.warnings,
    this.deprecationNotice,
  });

  factory ResponseMeta.fromJson(Map<String, dynamic> json) => _$ResponseMetaFromJson(json);
  Map<String, dynamic> toJson() => _$ResponseMetaToJson(this);

  bool get hasPagination => pagination != null;
  bool get hasFilters => filters != null && filters!.isNotEmpty;
  bool get hasSorting => sorting != null;
  bool get hasWarnings => warnings != null && warnings!.isNotEmpty;
  bool get hasDeprecationNotice => deprecationNotice != null && deprecationNotice!.isNotEmpty;
  bool get isCached => cacheHit == true;

  ResponseMeta copyWith({
    PaginationMeta? pagination,
    Map<String, dynamic>? filters,
    SortingMeta? sorting,
    int? totalCount,
    double? executionTime,
    bool? cacheHit,
    int? cacheTtl,
    RateLimitMeta? rateLimit,
    List<String>? warnings,
    String? deprecationNotice,
  }) {
    return ResponseMeta(
      pagination: pagination ?? this.pagination,
      filters: filters ?? this.filters,
      sorting: sorting ?? this.sorting,
      totalCount: totalCount ?? this.totalCount,
      executionTime: executionTime ?? this.executionTime,
      cacheHit: cacheHit ?? this.cacheHit,
      cacheTtl: cacheTtl ?? this.cacheTtl,
      rateLimit: rateLimit ?? this.rateLimit,
      warnings: warnings ?? this.warnings,
      deprecationNotice: deprecationNotice ?? this.deprecationNotice,
    );
  }
}

@JsonSerializable()
class PaginationMeta {
  @JsonKey(name: 'current_page')
  final int currentPage;

  @JsonKey(name: 'per_page')
  final int perPage;

  @JsonKey(name: 'total_pages')
  final int totalPages;

  @JsonKey(name: 'total_items')
  final int totalItems;

  @JsonKey(name: 'has_next_page')
  final bool hasNextPage;

  @JsonKey(name: 'has_previous_page')
  final bool hasPreviousPage;

  @JsonKey(name: 'next_page')
  final int? nextPage;

  @JsonKey(name: 'previous_page')
  final int? previousPage;

  @JsonKey(name: 'first_item')
  final int? firstItem;

  @JsonKey(name: 'last_item')
  final int? lastItem;

  PaginationMeta({
    required this.currentPage,
    required this.perPage,
    required this.totalPages,
    required this.totalItems,
    required this.hasNextPage,
    required this.hasPreviousPage,
    this.nextPage,
    this.previousPage,
    this.firstItem,
    this.lastItem,
  });

  factory PaginationMeta.fromJson(Map<String, dynamic> json) => _$PaginationMetaFromJson(json);
  Map<String, dynamic> toJson() => _$PaginationMetaToJson(this);

  bool get isFirstPage => currentPage == 1;
  bool get isLastPage => currentPage == totalPages;
  bool get isEmpty => totalItems == 0;

  double get progressPercentage => totalPages > 0 ? (currentPage / totalPages) : 0.0;

  String get displayText => 'Page $currentPage of $totalPages ($totalItems items)';

  PaginationMeta copyWith({
    int? currentPage,
    int? perPage,
    int? totalPages,
    int? totalItems,
    bool? hasNextPage,
    bool? hasPreviousPage,
    int? nextPage,
    int? previousPage,
    int? firstItem,
    int? lastItem,
  }) {
    return PaginationMeta(
      currentPage: currentPage ?? this.currentPage,
      perPage: perPage ?? this.perPage,
      totalPages: totalPages ?? this.totalPages,
      totalItems: totalItems ?? this.totalItems,
      hasNextPage: hasNextPage ?? this.hasNextPage,
      hasPreviousPage: hasPreviousPage ?? this.hasPreviousPage,
      nextPage: nextPage ?? this.nextPage,
      previousPage: previousPage ?? this.previousPage,
      firstItem: firstItem ?? this.firstItem,
      lastItem: lastItem ?? this.lastItem,
    );
  }
}

@JsonSerializable()
class SortingMeta {
  @JsonKey(name: 'field')
  final String field;

  @JsonKey(name: 'direction')
  final String direction;

  @JsonKey(name: 'available_fields')
  final List<String>? availableFields;

  SortingMeta({
    required this.field,
    required this.direction,
    this.availableFields,
  });

  factory SortingMeta.fromJson(Map<String, dynamic> json) => _$SortingMetaFromJson(json);
  Map<String, dynamic> toJson() => _$SortingMetaToJson(this);

  bool get isAscending => direction.toLowerCase() == 'asc';
  bool get isDescending => direction.toLowerCase() == 'desc';

  SortingMeta copyWith({
    String? field,
    String? direction,
    List<String>? availableFields,
  }) {
    return SortingMeta(
      field: field ?? this.field,
      direction: direction ?? this.direction,
      availableFields: availableFields ?? this.availableFields,
    );
  }

  SortingMeta toggleDirection() {
    return copyWith(
      direction: isAscending ? 'desc' : 'asc',
    );
  }
}

@JsonSerializable()
class RateLimitMeta {
  @JsonKey(name: 'limit')
  final int limit;

  @JsonKey(name: 'remaining')
  final int remaining;

  @JsonKey(name: 'reset_time')
  final DateTime resetTime;

  @JsonKey(name: 'retry_after')
  final int? retryAfter;

  RateLimitMeta({
    required this.limit,
    required this.remaining,
    required this.resetTime,
    this.retryAfter,
  });

  factory RateLimitMeta.fromJson(Map<String, dynamic> json) => _$RateLimitMetaFromJson(json);
  Map<String, dynamic> toJson() => _$RateLimitMetaToJson(this);

  bool get isExhausted => remaining <= 0;
  double get usagePercentage => limit > 0 ? ((limit - remaining) / limit) : 0.0;
  Duration get timeUntilReset => resetTime.difference(DateTime.now());

  RateLimitMeta copyWith({
    int? limit,
    int? remaining,
    DateTime? resetTime,
    int? retryAfter,
  }) {
    return RateLimitMeta(
      limit: limit ?? this.limit,
      remaining: remaining ?? this.remaining,
      resetTime: resetTime ?? this.resetTime,
      retryAfter: retryAfter ?? this.retryAfter,
    );
  }
}

// Paginated list wrapper
@JsonSerializable(genericArgumentFactories: true)
class PaginatedList<T> {
  @JsonKey(name: 'data')
  final List<T> data;

  @JsonKey(name: 'pagination')
  final PaginationMeta pagination;

  PaginatedList({
    required this.data,
    required this.pagination,
  });

  factory PaginatedList.fromJson(
    Map<String, dynamic> json,
    T Function(Object? json) fromJsonT,
  ) =>
      _$PaginatedListFromJson(json, fromJsonT);

  Map<String, dynamic> toJson(Object Function(T value) toJsonT) =>
      _$PaginatedListToJson(this, toJsonT);

  bool get isEmpty => data.isEmpty;
  bool get isNotEmpty => data.isNotEmpty;
  int get length => data.length;

  bool get hasNextPage => pagination.hasNextPage;
  bool get hasPreviousPage => pagination.hasPreviousPage;

  PaginatedList<T> copyWith({
    List<T>? data,
    PaginationMeta? pagination,
  }) {
    return PaginatedList<T>(
      data: data ?? this.data,
      pagination: pagination ?? this.pagination,
    );
  }

  // Append data for infinite scrolling
  PaginatedList<T> appendData(List<T> newData, PaginationMeta newPagination) {
    return PaginatedList<T>(
      data: [...data, ...newData],
      pagination: newPagination,
    );
  }

  // Prepend data for pull-to-refresh
  PaginatedList<T> prependData(List<T> newData, PaginationMeta newPagination) {
    return PaginatedList<T>(
      data: [...newData, ...data],
      pagination: newPagination,
    );
  }

  @override
  String toString() {
    return 'PaginatedList{length: $length, pagination: $pagination}';
  }
}