import 'package:dio/dio.dart';
import '../models/user.dart';
import '../models/api_response.dart';
import 'api_service.dart';

class AuthService {
  final ApiService _apiService = ApiService();

  // Login with email and password
  Future<ApiResponse<Map<String, dynamic>>> login(
    String email,
    String password, {
    bool rememberMe = false,
  }) async {
    try {
      final response = await _apiService.post(
        '/auth/login',
        data: {
          'email': email,
          'password': password,
          'remember_me': rememberMe,
          'device_type': 'mobile',
        },
      );

      if (response.statusCode == 200) {
        final data = response.data['data'];
        return ApiResponse.success(
          data: {
            'user': User.fromJson(data['user']),
            'token': data['token'],
            'refresh_token': data['refresh_token'],
          },
          message: response.data['message'],
        );
      } else {
        return ApiResponse.error(
          error: ApiError(
            code: 'LOGIN_FAILED',
            message: response.data['message'] ?? 'Login failed',
          ),
        );
      }
    } on DioException catch (e) {
      return _handleDioError(e);
    } catch (e) {
      return ApiResponse.error(
        error: ApiError(
          code: 'UNKNOWN_ERROR',
          message: 'An unexpected error occurred',
        ),
      );
    }
  }

  // Register new user
  Future<ApiResponse<Map<String, dynamic>>> register({
    required String firstName,
    required String lastName,
    required String email,
    required String password,
    required String confirmPassword,
    required String companyCode,
    String? phone,
  }) async {
    try {
      final response = await _apiService.post(
        '/auth/register',
        data: {
          'first_name': firstName,
          'last_name': lastName,
          'email': email,
          'password': password,
          'password_confirmation': confirmPassword,
          'company_code': companyCode,
          'phone': phone,
          'device_type': 'mobile',
        },
      );

      if (response.statusCode == 201) {
        final data = response.data['data'];
        return ApiResponse.success(
          data: {
            'user': User.fromJson(data['user']),
            'token': data['token'],
            'refresh_token': data['refresh_token'],
          },
          message: response.data['message'],
        );
      } else {
        return ApiResponse.error(
          error: ApiError(
            code: 'REGISTRATION_FAILED',
            message: response.data['message'] ?? 'Registration failed',
            validationErrors: response.data['errors'],
          ),
        );
      }
    } on DioException catch (e) {
      return _handleDioError(e);
    } catch (e) {
      return ApiResponse.error(
        error: ApiError(
          code: 'UNKNOWN_ERROR',
          message: 'An unexpected error occurred',
        ),
      );
    }
  }

  // Logout user
  Future<ApiResponse<void>> logout() async {
    try {
      final response = await _apiService.post('/auth/logout');

      if (response.statusCode == 200) {
        return ApiResponse.success(
          message: response.data['message'],
        );
      } else {
        return ApiResponse.error(
          error: ApiError(
            code: 'LOGOUT_FAILED',
            message: response.data['message'] ?? 'Logout failed',
          ),
        );
      }
    } on DioException catch (e) {
      return _handleDioError(e);
    } catch (e) {
      return ApiResponse.error(
        error: ApiError(
          code: 'UNKNOWN_ERROR',
          message: 'An unexpected error occurred',
        ),
      );
    }
  }

  // Refresh authentication token
  Future<ApiResponse<Map<String, dynamic>>> refreshToken(String refreshToken) async {
    try {
      final response = await _apiService.post(
        '/auth/refresh',
        data: {
          'refresh_token': refreshToken,
        },
      );

      if (response.statusCode == 200) {
        final data = response.data['data'];
        return ApiResponse.success(
          data: {
            'token': data['token'],
            'refresh_token': data['refresh_token'],
          },
          message: response.data['message'],
        );
      } else {
        return ApiResponse.error(
          error: ApiError(
            code: 'TOKEN_REFRESH_FAILED',
            message: response.data['message'] ?? 'Token refresh failed',
          ),
        );
      }
    } on DioException catch (e) {
      return _handleDioError(e);
    } catch (e) {
      return ApiResponse.error(
        error: ApiError(
          code: 'UNKNOWN_ERROR',
          message: 'An unexpected error occurred',
        ),
      );
    }
  }

  // Get current user profile
  Future<ApiResponse<User>> getProfile() async {
    try {
      final response = await _apiService.get('/auth/profile');

      if (response.statusCode == 200) {
        return ApiResponse.success(
          data: User.fromJson(response.data['data']),
          message: response.data['message'],
        );
      } else {
        return ApiResponse.error(
          error: ApiError(
            code: 'PROFILE_FETCH_FAILED',
            message: response.data['message'] ?? 'Failed to fetch profile',
          ),
        );
      }
    } on DioException catch (e) {
      return _handleDioError(e);
    } catch (e) {
      return ApiResponse.error(
        error: ApiError(
          code: 'UNKNOWN_ERROR',
          message: 'An unexpected error occurred',
        ),
      );
    }
  }

  // Update user profile
  Future<ApiResponse<User>> updateProfile({
    String? firstName,
    String? lastName,
    String? phone,
    String? avatar,
  }) async {
    try {
      final data = <String, dynamic>{};
      if (firstName != null) data['first_name'] = firstName;
      if (lastName != null) data['last_name'] = lastName;
      if (phone != null) data['phone'] = phone;
      if (avatar != null) data['avatar'] = avatar;

      final response = await _apiService.put('/auth/profile', data: data);

      if (response.statusCode == 200) {
        return ApiResponse.success(
          data: User.fromJson(response.data['data']),
          message: response.data['message'],
        );
      } else {
        return ApiResponse.error(
          error: ApiError(
            code: 'PROFILE_UPDATE_FAILED',
            message: response.data['message'] ?? 'Profile update failed',
            validationErrors: response.data['errors'],
          ),
        );
      }
    } on DioException catch (e) {
      return _handleDioError(e);
    } catch (e) {
      return ApiResponse.error(
        error: ApiError(
          code: 'UNKNOWN_ERROR',
          message: 'An unexpected error occurred',
        ),
      );
    }
  }

  // Change password
  Future<ApiResponse<void>> changePassword({
    required String currentPassword,
    required String newPassword,
    required String confirmPassword,
  }) async {
    try {
      final response = await _apiService.put(
        '/auth/change-password',
        data: {
          'current_password': currentPassword,
          'new_password': newPassword,
          'new_password_confirmation': confirmPassword,
        },
      );

      if (response.statusCode == 200) {
        return ApiResponse.success(
          message: response.data['message'],
        );
      } else {
        return ApiResponse.error(
          error: ApiError(
            code: 'PASSWORD_CHANGE_FAILED',
            message: response.data['message'] ?? 'Password change failed',
            validationErrors: response.data['errors'],
          ),
        );
      }
    } on DioException catch (e) {
      return _handleDioError(e);
    } catch (e) {
      return ApiResponse.error(
        error: ApiError(
          code: 'UNKNOWN_ERROR',
          message: 'An unexpected error occurred',
        ),
      );
    }
  }

  // Forgot password
  Future<ApiResponse<void>> forgotPassword(String email) async {
    try {
      final response = await _apiService.post(
        '/auth/forgot-password',
        data: {
          'email': email,
        },
      );

      if (response.statusCode == 200) {
        return ApiResponse.success(
          message: response.data['message'],
        );
      } else {
        return ApiResponse.error(
          error: ApiError(
            code: 'FORGOT_PASSWORD_FAILED',
            message: response.data['message'] ?? 'Failed to send reset email',
          ),
        );
      }
    } on DioException catch (e) {
      return _handleDioError(e);
    } catch (e) {
      return ApiResponse.error(
        error: ApiError(
          code: 'UNKNOWN_ERROR',
          message: 'An unexpected error occurred',
        ),
      );
    }
  }

  // Reset password
  Future<ApiResponse<void>> resetPassword({
    required String token,
    required String email,
    required String password,
    required String confirmPassword,
  }) async {
    try {
      final response = await _apiService.post(
        '/auth/reset-password',
        data: {
          'token': token,
          'email': email,
          'password': password,
          'password_confirmation': confirmPassword,
        },
      );

      if (response.statusCode == 200) {
        return ApiResponse.success(
          message: response.data['message'],
        );
      } else {
        return ApiResponse.error(
          error: ApiError(
            code: 'PASSWORD_RESET_FAILED',
            message: response.data['message'] ?? 'Password reset failed',
            validationErrors: response.data['errors'],
          ),
        );
      }
    } on DioException catch (e) {
      return _handleDioError(e);
    } catch (e) {
      return ApiResponse.error(
        error: ApiError(
          code: 'UNKNOWN_ERROR',
          message: 'An unexpected error occurred',
        ),
      );
    }
  }

  // Verify email
  Future<ApiResponse<User>> verifyEmail(String token) async {
    try {
      final response = await _apiService.post(
        '/auth/verify-email',
        data: {
          'token': token,
        },
      );

      if (response.statusCode == 200) {
        return ApiResponse.success(
          data: User.fromJson(response.data['data']),
          message: response.data['message'],
        );
      } else {
        return ApiResponse.error(
          error: ApiError(
            code: 'EMAIL_VERIFICATION_FAILED',
            message: response.data['message'] ?? 'Email verification failed',
          ),
        );
      }
    } on DioException catch (e) {
      return _handleDioError(e);
    } catch (e) {
      return ApiResponse.error(
        error: ApiError(
          code: 'UNKNOWN_ERROR',
          message: 'An unexpected error occurred',
        ),
      );
    }
  }

  // Resend verification email
  Future<ApiResponse<void>> resendVerificationEmail() async {
    try {
      final response = await _apiService.post('/auth/resend-verification');

      if (response.statusCode == 200) {
        return ApiResponse.success(
          message: response.data['message'],
        );
      } else {
        return ApiResponse.error(
          error: ApiError(
            code: 'RESEND_VERIFICATION_FAILED',
            message: response.data['message'] ?? 'Failed to resend verification email',
          ),
        );
      }
    } on DioException catch (e) {
      return _handleDioError(e);
    } catch (e) {
      return ApiResponse.error(
        error: ApiError(
          code: 'UNKNOWN_ERROR',
          message: 'An unexpected error occurred',
        ),
      );
    }
  }

  // Check if email exists
  Future<ApiResponse<bool>> checkEmailExists(String email) async {
    try {
      final response = await _apiService.post(
        '/auth/check-email',
        data: {
          'email': email,
        },
      );

      if (response.statusCode == 200) {
        return ApiResponse.success(
          data: response.data['data']['exists'] ?? false,
          message: response.data['message'],
        );
      } else {
        return ApiResponse.error(
          error: ApiError(
            code: 'EMAIL_CHECK_FAILED',
            message: response.data['message'] ?? 'Failed to check email',
          ),
        );
      }
    } on DioException catch (e) {
      return _handleDioError(e);
    } catch (e) {
      return ApiResponse.error(
        error: ApiError(
          code: 'UNKNOWN_ERROR',
          message: 'An unexpected error occurred',
        ),
      );
    }
  }

  // Check if company code exists
  Future<ApiResponse<bool>> checkCompanyCodeExists(String companyCode) async {
    try {
      final response = await _apiService.post(
        '/auth/check-company-code',
        data: {
          'company_code': companyCode,
        },
      );

      if (response.statusCode == 200) {
        return ApiResponse.success(
          data: response.data['data']['exists'] ?? false,
          message: response.data['message'],
        );
      } else {
        return ApiResponse.error(
          error: ApiError(
            code: 'COMPANY_CODE_CHECK_FAILED',
            message: response.data['message'] ?? 'Failed to check company code',
          ),
        );
      }
    } on DioException catch (e) {
      return _handleDioError(e);
    } catch (e) {
      return ApiResponse.error(
        error: ApiError(
          code: 'UNKNOWN_ERROR',
          message: 'An unexpected error occurred',
        ),
      );
    }
  }

  // Upload avatar
  Future<ApiResponse<String>> uploadAvatar(String filePath) async {
    try {
      final formData = FormData.fromMap({
        'avatar': await MultipartFile.fromFile(filePath),
      });

      final response = await _apiService.post(
        '/auth/upload-avatar',
        data: formData,
      );

      if (response.statusCode == 200) {
        return ApiResponse.success(
          data: response.data['data']['avatar_url'],
          message: response.data['message'],
        );
      } else {
        return ApiResponse.error(
          error: ApiError(
            code: 'AVATAR_UPLOAD_FAILED',
            message: response.data['message'] ?? 'Avatar upload failed',
            validationErrors: response.data['errors'],
          ),
        );
      }
    } on DioException catch (e) {
      return _handleDioError(e);
    } catch (e) {
      return ApiResponse.error(
        error: ApiError(
          code: 'UNKNOWN_ERROR',
          message: 'An unexpected error occurred',
        ),
      );
    }
  }

  // Update user preferences
  Future<ApiResponse<UserPreferences>> updatePreferences({
    String? theme,
    String? language,
    String? timezone,
    bool? notificationsEnabled,
    bool? emailNotificationsEnabled,
    bool? pushNotificationsEnabled,
    String? dateFormat,
    String? timeFormat,
    String? currency,
  }) async {
    try {
      final data = <String, dynamic>{};
      if (theme != null) data['theme'] = theme;
      if (language != null) data['language'] = language;
      if (timezone != null) data['timezone'] = timezone;
      if (notificationsEnabled != null) data['notifications_enabled'] = notificationsEnabled;
      if (emailNotificationsEnabled != null) data['email_notifications_enabled'] = emailNotificationsEnabled;
      if (pushNotificationsEnabled != null) data['push_notifications_enabled'] = pushNotificationsEnabled;
      if (dateFormat != null) data['date_format'] = dateFormat;
      if (timeFormat != null) data['time_format'] = timeFormat;
      if (currency != null) data['currency'] = currency;

      final response = await _apiService.put('/auth/preferences', data: data);

      if (response.statusCode == 200) {
        return ApiResponse.success(
          data: UserPreferences.fromJson(response.data['data']),
          message: response.data['message'],
        );
      } else {
        return ApiResponse.error(
          error: ApiError(
            code: 'PREFERENCES_UPDATE_FAILED',
            message: response.data['message'] ?? 'Preferences update failed',
            validationErrors: response.data['errors'],
          ),
        );
      }
    } on DioException catch (e) {
      return _handleDioError(e);
    } catch (e) {
      return ApiResponse.error(
        error: ApiError(
          code: 'UNKNOWN_ERROR',
          message: 'An unexpected error occurred',
        ),
      );
    }
  }

  // Update FCM token for push notifications
  Future<ApiResponse<void>> updateFcmToken(String fcmToken) async {
    try {
      final response = await _apiService.post(
        '/auth/fcm-token',
        data: {
          'fcm_token': fcmToken,
          'device_type': 'mobile',
        },
      );

      if (response.statusCode == 200) {
        return ApiResponse.success(
          message: response.data['message'],
        );
      } else {
        return ApiResponse.error(
          error: ApiError(
            code: 'FCM_TOKEN_UPDATE_FAILED',
            message: response.data['message'] ?? 'FCM token update failed',
          ),
        );
      }
    } on DioException catch (e) {
      return _handleDioError(e);
    } catch (e) {
      return ApiResponse.error(
        error: ApiError(
          code: 'UNKNOWN_ERROR',
          message: 'An unexpected error occurred',
        ),
      );
    }
  }

  // Delete account
  Future<ApiResponse<void>> deleteAccount(String password) async {
    try {
      final response = await _apiService.delete(
        '/auth/delete-account',
        data: {
          'password': password,
        },
      );

      if (response.statusCode == 200) {
        return ApiResponse.success(
          message: response.data['message'],
        );
      } else {
        return ApiResponse.error(
          error: ApiError(
            code: 'ACCOUNT_DELETION_FAILED',
            message: response.data['message'] ?? 'Account deletion failed',
          ),
        );
      }
    } on DioException catch (e) {
      return _handleDioError(e);
    } catch (e) {
      return ApiResponse.error(
        error: ApiError(
          code: 'UNKNOWN_ERROR',
          message: 'An unexpected error occurred',
        ),
      );
    }
  }

  // Handle Dio errors
  ApiResponse<T> _handleDioError<T>(DioException e) {
    String code;
    String message;
    Map<String, List<String>>? validationErrors;

    switch (e.type) {
      case DioExceptionType.connectionTimeout:
      case DioExceptionType.sendTimeout:
      case DioExceptionType.receiveTimeout:
        code = 'TIMEOUT_ERROR';
        message = 'Request timed out. Please try again.';
        break;
      case DioExceptionType.connectionError:
        code = 'NETWORK_ERROR';
        message = 'Network connection error. Please check your internet connection.';
        break;
      case DioExceptionType.badResponse:
        final statusCode = e.response?.statusCode;
        final responseData = e.response?.data;

        if (statusCode == 401) {
          code = 'AUTHENTICATION_ERROR';
          message = responseData?['message'] ?? 'Authentication failed';
        } else if (statusCode == 403) {
          code = 'AUTHORIZATION_ERROR';
          message = responseData?['message'] ?? 'Access denied';
        } else if (statusCode == 422) {
          code = 'VALIDATION_ERROR';
          message = responseData?['message'] ?? 'Validation failed';
          validationErrors = responseData?['errors']?.cast<String, List<String>>();
        } else if (statusCode == 404) {
          code = 'NOT_FOUND_ERROR';
          message = responseData?['message'] ?? 'Resource not found';
        } else if (statusCode == 429) {
          code = 'RATE_LIMIT_ERROR';
          message = responseData?['message'] ?? 'Too many requests';
        } else if (statusCode != null && statusCode >= 500) {
          code = 'SERVER_ERROR';
          message = responseData?['message'] ?? 'Server error occurred';
        } else {
          code = 'HTTP_ERROR';
          message = responseData?['message'] ?? 'HTTP error occurred';
        }
        break;
      case DioExceptionType.cancel:
        code = 'REQUEST_CANCELLED';
        message = 'Request was cancelled';
        break;
      default:
        code = 'UNKNOWN_ERROR';
        message = 'An unexpected error occurred';
    }

    return ApiResponse.error(
      error: ApiError(
        code: code,
        message: message,
        validationErrors: validationErrors,
        details: e.message,
      ),
    );
  }
}