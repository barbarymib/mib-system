import 'package:dio/dio.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../config/app_config.dart';
import '../utils/app_constants.dart';

class ApiService {
  static final ApiService _instance = ApiService._internal();
  factory ApiService() => _instance;
  ApiService._internal();

  late Dio _dio;
  String? _authToken;
  String? _refreshToken;

  // Initialize the API service
  Future<void> initialize() async {
    _dio = Dio(BaseOptions(
      baseUrl: AppConfig.baseUrl,
      connectTimeout: Duration(milliseconds: AppConfig.connectionTimeout),
      receiveTimeout: Duration(milliseconds: AppConfig.receiveTimeout),
      sendTimeout: Duration(milliseconds: AppConfig.sendTimeout),
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
    ));

    // Add interceptors
    _dio.interceptors.add(_AuthInterceptor());
    _dio.interceptors.add(_LoggingInterceptor());
    _dio.interceptors.add(_ErrorInterceptor());

    // Load saved tokens
    await _loadTokens();
  }

  // Load tokens from storage
  Future<void> _loadTokens() async {
    final prefs = await SharedPreferences.getInstance();
    _authToken = prefs.getString(AppConstants.authTokenKey);
    _refreshToken = prefs.getString(AppConstants.refreshTokenKey);
  }

  // Save tokens to storage
  Future<void> saveTokens(String authToken, String refreshToken) async {
    _authToken = authToken;
    _refreshToken = refreshToken;
    
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(AppConstants.authTokenKey, authToken);
    await prefs.setString(AppConstants.refreshTokenKey, refreshToken);
  }

  // Clear tokens from storage
  Future<void> clearTokens() async {
    _authToken = null;
    _refreshToken = null;
    
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(AppConstants.authTokenKey);
    await prefs.remove(AppConstants.refreshTokenKey);
  }

  // Get current auth token
  String? get authToken => _authToken;

  // Get current refresh token
  String? get refreshToken => _refreshToken;

  // Check if user is authenticated
  bool get isAuthenticated => _authToken != null;

  // GET request
  Future<Response> get(
    String path, {
    Map<String, dynamic>? queryParameters,
    Options? options,
    CancelToken? cancelToken,
  }) async {
    return await _dio.get(
      path,
      queryParameters: queryParameters,
      options: options,
      cancelToken: cancelToken,
    );
  }

  // POST request
  Future<Response> post(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
    Options? options,
    CancelToken? cancelToken,
  }) async {
    return await _dio.post(
      path,
      data: data,
      queryParameters: queryParameters,
      options: options,
      cancelToken: cancelToken,
    );
  }

  // PUT request
  Future<Response> put(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
    Options? options,
    CancelToken? cancelToken,
  }) async {
    return await _dio.put(
      path,
      data: data,
      queryParameters: queryParameters,
      options: options,
      cancelToken: cancelToken,
    );
  }

  // PATCH request
  Future<Response> patch(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
    Options? options,
    CancelToken? cancelToken,
  }) async {
    return await _dio.patch(
      path,
      data: data,
      queryParameters: queryParameters,
      options: options,
      cancelToken: cancelToken,
    );
  }

  // DELETE request
  Future<Response> delete(
    String path, {
    dynamic data,
    Map<String, dynamic>? queryParameters,
    Options? options,
    CancelToken? cancelToken,
  }) async {
    return await _dio.delete(
      path,
      data: data,
      queryParameters: queryParameters,
      options: options,
      cancelToken: cancelToken,
    );
  }

  // Download file
  Future<Response> download(
    String urlPath,
    String savePath, {
    ProgressCallback? onReceiveProgress,
    Map<String, dynamic>? queryParameters,
    CancelToken? cancelToken,
    bool deleteOnError = true,
    String lengthHeader = Headers.contentLengthHeader,
    Options? options,
  }) async {
    return await _dio.download(
      urlPath,
      savePath,
      onReceiveProgress: onReceiveProgress,
      queryParameters: queryParameters,
      cancelToken: cancelToken,
      deleteOnError: deleteOnError,
      lengthHeader: lengthHeader,
      options: options,
    );
  }

  // Upload file
  Future<Response> upload(
    String path,
    FormData formData, {
    ProgressCallback? onSendProgress,
    Options? options,
    CancelToken? cancelToken,
  }) async {
    return await _dio.post(
      path,
      data: formData,
      onSendProgress: onSendProgress,
      options: options,
      cancelToken: cancelToken,
    );
  }

  // Update FCM token for push notifications
  Future<void> updateFCMToken(String fcmToken) async {
    await put('/notifications/fcm-token', data: {
      'fcm_token': fcmToken,
      'device_type': 'mobile',
    });
  }

  // Refresh authentication token
  Future<bool> refreshAuthToken() async {
    if (_refreshToken == null) return false;

    try {
      final response = await _dio.post(
        '/auth/refresh',
        data: {'refresh_token': _refreshToken},
        options: Options(
          headers: {'Authorization': null}, // Don't include auth header for refresh
        ),
      );

      if (response.statusCode == 200) {
        final data = response.data['data'];
        await saveTokens(data['token'], data['refresh_token']);
        return true;
      }
    } catch (e) {
      await clearTokens();
    }

    return false;
  }
}

// Authentication Interceptor
class _AuthInterceptor extends Interceptor {
  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    final apiService = ApiService();
    if (apiService.authToken != null) {
      options.headers['Authorization'] = 'Bearer ${apiService.authToken}';
    }
    handler.next(options);
  }

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) async {
    if (err.response?.statusCode == 401) {
      final apiService = ApiService();
      
      // Try to refresh token
      final refreshed = await apiService.refreshAuthToken();
      
      if (refreshed) {
        // Retry the original request
        final requestOptions = err.requestOptions;
        requestOptions.headers['Authorization'] = 'Bearer ${apiService.authToken}';
        
        try {
          final response = await apiService._dio.fetch(requestOptions);
          handler.resolve(response);
          return;
        } catch (e) {
          // If retry fails, continue with original error
        }
      } else {
        // Clear tokens if refresh failed
        await apiService.clearTokens();
      }
    }
    
    handler.next(err);
  }
}

// Logging Interceptor
class _LoggingInterceptor extends Interceptor {
  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    if (AppConfig.enableLogging) {
      print('🚀 REQUEST[${options.method}] => PATH: ${options.path}');
      print('Headers: ${options.headers}');
      if (options.data != null) {
        print('Data: ${options.data}');
      }
      if (options.queryParameters.isNotEmpty) {
        print('Query Parameters: ${options.queryParameters}');
      }
    }
    handler.next(options);
  }

  @override
  void onResponse(Response response, ResponseInterceptorHandler handler) {
    if (AppConfig.enableLogging) {
      print('✅ RESPONSE[${response.statusCode}] => PATH: ${response.requestOptions.path}');
      print('Data: ${response.data}');
    }
    handler.next(response);
  }

  @override
  void onError(DioException err, ErrorInterceptorHandler handler) {
    if (AppConfig.enableLogging) {
      print('❌ ERROR[${err.response?.statusCode}] => PATH: ${err.requestOptions.path}');
      print('Message: ${err.message}');
      if (err.response?.data != null) {
        print('Error Data: ${err.response?.data}');
      }
    }
    handler.next(err);
  }
}

// Error Interceptor
class _ErrorInterceptor extends Interceptor {
  @override
  void onError(DioException err, ErrorInterceptorHandler handler) {
    // Add custom error handling logic here
    // For example, show global error messages, log errors to analytics, etc.
    
    // Handle specific error codes
    switch (err.response?.statusCode) {
      case 400:
        // Bad Request
        break;
      case 401:
        // Unauthorized - handled by AuthInterceptor
        break;
      case 403:
        // Forbidden
        break;
      case 404:
        // Not Found
        break;
      case 422:
        // Validation Error
        break;
      case 429:
        // Rate Limit Exceeded
        break;
      case 500:
      case 502:
      case 503:
      case 504:
        // Server Errors
        break;
    }
    
    handler.next(err);
  }
}

// Request/Response Models for common API patterns
class PaginatedRequest {
  final int page;
  final int perPage;
  final String? search;
  final String? sortBy;
  final String? sortOrder;
  final Map<String, dynamic>? filters;

  PaginatedRequest({
    this.page = 1,
    this.perPage = AppConstants.defaultPageSize,
    this.search,
    this.sortBy,
    this.sortOrder = 'desc',
    this.filters,
  });

  Map<String, dynamic> toQueryParameters() {
    final params = <String, dynamic>{
      'page': page,
      'per_page': perPage,
    };

    if (search != null && search!.isNotEmpty) {
      params['search'] = search;
    }

    if (sortBy != null && sortBy!.isNotEmpty) {
      params['sort_by'] = sortBy;
      params['sort_order'] = sortOrder;
    }

    if (filters != null) {
      params.addAll(filters!);
    }

    return params;
  }
}

// File upload helper
class FileUploadHelper {
  static Future<MultipartFile> createMultipartFile(
    String filePath, {
    String? filename,
    String? contentType,
  }) async {
    return await MultipartFile.fromFile(
      filePath,
      filename: filename,
      contentType: contentType != null ? DioMediaType.parse(contentType) : null,
    );
  }

  static FormData createFormData(Map<String, dynamic> data) {
    return FormData.fromMap(data);
  }
}

// Network connectivity helper
class NetworkHelper {
  static bool isNetworkError(DioException error) {
    return error.type == DioExceptionType.connectionError ||
           error.type == DioExceptionType.connectionTimeout ||
           error.type == DioExceptionType.receiveTimeout ||
           error.type == DioExceptionType.sendTimeout;
  }

  static bool isServerError(DioException error) {
    final statusCode = error.response?.statusCode;
    return statusCode != null && statusCode >= 500;
  }

  static bool isClientError(DioException error) {
    final statusCode = error.response?.statusCode;
    return statusCode != null && statusCode >= 400 && statusCode < 500;
  }
}