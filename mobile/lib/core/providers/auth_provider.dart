import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:hive/hive.dart';
import 'package:jwt_decoder/jwt_decoder.dart';
import '../models/user.dart';
import '../models/api_response.dart';
import '../services/auth_service.dart';
import '../services/firebase_service.dart';
import '../services/storage_service.dart';
import '../utils/app_constants.dart';

// Auth state class
class AuthState {
  final User? user;
  final bool isAuthenticated;
  final bool isLoading;
  final String? error;
  final String? token;
  final String? refreshToken;

  const AuthState({
    this.user,
    this.isAuthenticated = false,
    this.isLoading = false,
    this.error,
    this.token,
    this.refreshToken,
  });

  AuthState copyWith({
    User? user,
    bool? isAuthenticated,
    bool? isLoading,
    String? error,
    String? token,
    String? refreshToken,
  }) {
    return AuthState(
      user: user ?? this.user,
      isAuthenticated: isAuthenticated ?? this.isAuthenticated,
      isLoading: isLoading ?? this.isLoading,
      error: error,
      token: token ?? this.token,
      refreshToken: refreshToken ?? this.refreshToken,
    );
  }

  bool get hasError => error != null;
  bool get isTokenExpired {
    if (token == null) return true;
    try {
      return JwtDecoder.isExpired(token!);
    } catch (e) {
      return true;
    }
  }

  @override
  String toString() {
    return 'AuthState{isAuthenticated: $isAuthenticated, isLoading: $isLoading, hasError: $hasError, user: ${user?.email}}';
  }
}

// Auth provider
class AuthNotifier extends StateNotifier<AuthState> {
  final AuthService _authService;
  final StorageService _storageService;
  final FirebaseService _firebaseService = FirebaseService();

  AuthNotifier(this._authService, this._storageService) : super(const AuthState()) {
    _initializeAuth();
  }

  // Initialize authentication state from stored data
  Future<void> _initializeAuth() async {
    state = state.copyWith(isLoading: true);

    try {
      final token = await _storageService.getToken();
      final refreshToken = await _storageService.getRefreshToken();
      final userData = await _storageService.getUserData();

      if (token != null && userData != null) {
        // Check if token is expired
        if (!JwtDecoder.isExpired(token)) {
          final user = User.fromJson(userData);
          state = state.copyWith(
            user: user,
            token: token,
            refreshToken: refreshToken,
            isAuthenticated: true,
            isLoading: false,
          );
          return;
        } else if (refreshToken != null) {
          // Try to refresh token
          await _refreshToken();
          return;
        }
      }

      // No valid authentication found
      await _clearAuthData();
    } catch (e) {
      await _clearAuthData();
    }
  }

  // Login with email and password
  Future<bool> login(String email, String password, {bool rememberMe = false}) async {
    state = state.copyWith(isLoading: true, error: null);

    try {
      final response = await _authService.login(email, password, rememberMe: rememberMe);

      if (response.isSuccess && response.data != null) {
        final loginData = response.data!;
        final user = loginData['user'] as User;
        final token = loginData['token'] as String;
        final refreshToken = loginData['refresh_token'] as String?;

        // Store authentication data
        await _storageService.saveToken(token);
        if (refreshToken != null) {
          await _storageService.saveRefreshToken(refreshToken);
        }
        await _storageService.saveUserData(user.toJson());

        state = state.copyWith(
          user: user,
          token: token,
          refreshToken: refreshToken,
          isAuthenticated: true,
          isLoading: false,
        );

        // Subscribe to Firebase topics for real-time notifications
        await _setupFirebaseNotifications(user);

        return true;
      } else {
        state = state.copyWith(
          isLoading: false,
          error: response.error?.userFriendlyMessage ?? 'Login failed',
        );
        return false;
      }
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: 'An unexpected error occurred',
      );
      return false;
    }
  }

  // Register new user
  Future<bool> register({
    required String firstName,
    required String lastName,
    required String email,
    required String password,
    required String confirmPassword,
    required String companyCode,
    String? phone,
  }) async {
    state = state.copyWith(isLoading: true, error: null);

    try {
      final response = await _authService.register(
        firstName: firstName,
        lastName: lastName,
        email: email,
        password: password,
        confirmPassword: confirmPassword,
        companyCode: companyCode,
        phone: phone,
      );

      if (response.isSuccess && response.data != null) {
        final registerData = response.data!;
        final user = registerData['user'] as User;
        final token = registerData['token'] as String;
        final refreshToken = registerData['refresh_token'] as String?;

        // Store authentication data
        await _storageService.saveToken(token);
        if (refreshToken != null) {
          await _storageService.saveRefreshToken(refreshToken);
        }
        await _storageService.saveUserData(user.toJson());

        state = state.copyWith(
          user: user,
          token: token,
          refreshToken: refreshToken,
          isAuthenticated: true,
          isLoading: false,
        );

        return true;
      } else {
        state = state.copyWith(
          isLoading: false,
          error: response.error?.userFriendlyMessage ?? 'Registration failed',
        );
        return false;
      }
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: 'An unexpected error occurred',
      );
      return false;
    }
  }

  // Logout user
  Future<void> logout() async {
    state = state.copyWith(isLoading: true);

    try {
      // Unsubscribe from Firebase topics
      if (state.user != null) {
        await _cleanupFirebaseNotifications(state.user!);
      }

      // Call logout API if authenticated
      if (state.isAuthenticated) {
        await _authService.logout();
      }
    } catch (e) {
      // Continue with logout even if API call fails
    } finally {
      await _clearAuthData();
    }
  }

  // Refresh authentication token
  Future<bool> _refreshToken() async {
    if (state.refreshToken == null) return false;

    try {
      final response = await _authService.refreshToken(state.refreshToken!);

      if (response.isSuccess && response.data != null) {
        final tokenData = response.data!;
        final newToken = tokenData['token'] as String;
        final newRefreshToken = tokenData['refresh_token'] as String?;

        await _storageService.saveToken(newToken);
        if (newRefreshToken != null) {
          await _storageService.saveRefreshToken(newRefreshToken);
        }

        state = state.copyWith(
          token: newToken,
          refreshToken: newRefreshToken ?? state.refreshToken,
          isAuthenticated: true,
          isLoading: false,
        );

        return true;
      } else {
        await _clearAuthData();
        return false;
      }
    } catch (e) {
      await _clearAuthData();
      return false;
    }
  }

  // Update user profile
  Future<bool> updateProfile({
    String? firstName,
    String? lastName,
    String? phone,
    String? avatar,
  }) async {
    if (!state.isAuthenticated || state.user == null) return false;

    state = state.copyWith(isLoading: true, error: null);

    try {
      final response = await _authService.updateProfile(
        firstName: firstName,
        lastName: lastName,
        phone: phone,
        avatar: avatar,
      );

      if (response.isSuccess && response.data != null) {
        final updatedUser = response.data! as User;
        await _storageService.saveUserData(updatedUser.toJson());

        state = state.copyWith(
          user: updatedUser,
          isLoading: false,
        );

        return true;
      } else {
        state = state.copyWith(
          isLoading: false,
          error: response.error?.userFriendlyMessage ?? 'Profile update failed',
        );
        return false;
      }
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: 'An unexpected error occurred',
      );
      return false;
    }
  }

  // Change password
  Future<bool> changePassword({
    required String currentPassword,
    required String newPassword,
    required String confirmPassword,
  }) async {
    if (!state.isAuthenticated) return false;

    state = state.copyWith(isLoading: true, error: null);

    try {
      final response = await _authService.changePassword(
        currentPassword: currentPassword,
        newPassword: newPassword,
        confirmPassword: confirmPassword,
      );

      if (response.isSuccess) {
        state = state.copyWith(isLoading: false);
        return true;
      } else {
        state = state.copyWith(
          isLoading: false,
          error: response.error?.userFriendlyMessage ?? 'Password change failed',
        );
        return false;
      }
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: 'An unexpected error occurred',
      );
      return false;
    }
  }

  // Forgot password
  Future<bool> forgotPassword(String email) async {
    state = state.copyWith(isLoading: true, error: null);

    try {
      final response = await _authService.forgotPassword(email);

      if (response.isSuccess) {
        state = state.copyWith(isLoading: false);
        return true;
      } else {
        state = state.copyWith(
          isLoading: false,
          error: response.error?.userFriendlyMessage ?? 'Failed to send reset email',
        );
        return false;
      }
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: 'An unexpected error occurred',
      );
      return false;
    }
  }

  // Reset password
  Future<bool> resetPassword({
    required String token,
    required String email,
    required String password,
    required String confirmPassword,
  }) async {
    state = state.copyWith(isLoading: true, error: null);

    try {
      final response = await _authService.resetPassword(
        token: token,
        email: email,
        password: password,
        confirmPassword: confirmPassword,
      );

      if (response.isSuccess) {
        state = state.copyWith(isLoading: false);
        return true;
      } else {
        state = state.copyWith(
          isLoading: false,
          error: response.error?.userFriendlyMessage ?? 'Password reset failed',
        );
        return false;
      }
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: 'An unexpected error occurred',
      );
      return false;
    }
  }

  // Verify email
  Future<bool> verifyEmail(String token) async {
    state = state.copyWith(isLoading: true, error: null);

    try {
      final response = await _authService.verifyEmail(token);

      if (response.isSuccess && response.data != null) {
        final updatedUser = response.data! as User;
        await _storageService.saveUserData(updatedUser.toJson());

        state = state.copyWith(
          user: updatedUser,
          isLoading: false,
        );

        return true;
      } else {
        state = state.copyWith(
          isLoading: false,
          error: response.error?.userFriendlyMessage ?? 'Email verification failed',
        );
        return false;
      }
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: 'An unexpected error occurred',
      );
      return false;
    }
  }

  // Resend verification email
  Future<bool> resendVerificationEmail() async {
    if (!state.isAuthenticated || state.user == null) return false;

    state = state.copyWith(isLoading: true, error: null);

    try {
      final response = await _authService.resendVerificationEmail();

      if (response.isSuccess) {
        state = state.copyWith(isLoading: false);
        return true;
      } else {
        state = state.copyWith(
          isLoading: false,
          error: response.error?.userFriendlyMessage ?? 'Failed to resend verification email',
        );
        return false;
      }
    } catch (e) {
      state = state.copyWith(
        isLoading: false,
        error: 'An unexpected error occurred',
      );
      return false;
    }
  }

  // Check if email exists
  Future<bool> checkEmailExists(String email) async {
    try {
      final response = await _authService.checkEmailExists(email);
      return response.isSuccess && response.data == true;
    } catch (e) {
      return false;
    }
  }

  // Check if company code exists
  Future<bool> checkCompanyCodeExists(String companyCode) async {
    try {
      final response = await _authService.checkCompanyCodeExists(companyCode);
      return response.isSuccess && response.data == true;
    } catch (e) {
      return false;
    }
  }

  // Clear error
  void clearError() {
    state = state.copyWith(error: null);
  }

  // Clear all authentication data
  Future<void> _clearAuthData() async {
    await _storageService.clearAuthData();
    state = const AuthState(isLoading: false);
  }

  // Force token refresh
  Future<bool> refreshTokenIfNeeded() async {
    if (state.isTokenExpired && state.refreshToken != null) {
      return await _refreshToken();
    }
    return state.isAuthenticated;
  }

  // Get current token (refresh if needed)
  Future<String?> getCurrentToken() async {
    if (state.isTokenExpired) {
      final refreshed = await _refreshToken();
      if (!refreshed) return null;
    }
    return state.token;
  }

  // Setup Firebase notifications after login
  Future<void> _setupFirebaseNotifications(User user) async {
    try {
      // Subscribe to general notifications
      await _firebaseService.subscribeToGeneralNotifications();
      
      // Subscribe to user-specific notifications
      await _firebaseService.subscribeToUserNotifications(user.id);
      
      // Subscribe to company-specific notifications if user has a company
      if (user.companyId != null) {
        await _firebaseService.subscribeToCompanyNotifications(user.companyId!);
      }
      
      // Update FCM token on server
      await _firebaseService.updateFCMTokenOnServer();
    } catch (e) {
      // Log error but don't fail the login process
      print('Failed to setup Firebase notifications: $e');
    }
  }

  // Cleanup Firebase notifications on logout
  Future<void> _cleanupFirebaseNotifications() async {
    try {
      if (state.user != null) {
        // Unsubscribe from user-specific notifications
        await _firebaseService.unsubscribeFromUserNotifications(state.user!.id);
        
        // Unsubscribe from company-specific notifications if user has a company
        if (state.user!.companyId != null) {
          await _firebaseService.unsubscribeFromCompanyNotifications(state.user!.companyId!);
        }
      }
      
      // Unsubscribe from general notifications
      await _firebaseService.unsubscribeFromGeneralNotifications();
    } catch (e) {
      // Log error but don't fail the logout process
      print('Failed to cleanup Firebase notifications: $e');
    }
  }
}

// Providers
final authServiceProvider = Provider<AuthService>((ref) {
  return AuthService();
});

final storageServiceProvider = Provider<StorageService>((ref) {
  return StorageService();
});

final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  final authService = ref.watch(authServiceProvider);
  final storageService = ref.watch(storageServiceProvider);
  return AuthNotifier(authService, storageService);
});

// Convenience providers
final currentUserProvider = Provider<User?>((ref) {
  return ref.watch(authProvider).user;
});

final isAuthenticatedProvider = Provider<bool>((ref) {
  return ref.watch(authProvider).isAuthenticated;
});

final isLoadingProvider = Provider<bool>((ref) {
  return ref.watch(authProvider).isLoading;
});

final authErrorProvider = Provider<String?>((ref) {
  return ref.watch(authProvider).error;
});

final currentTokenProvider = Provider<String?>((ref) {
  return ref.watch(authProvider).token;
});

// User role and permission providers
final userRoleProvider = Provider<String?>((ref) {
  final user = ref.watch(currentUserProvider);
  return user?.role;
});

final isAdminProvider = Provider<bool>((ref) {
  final user = ref.watch(currentUserProvider);
  return user?.isAdmin ?? false;
});

final isSuperAdminProvider = Provider<bool>((ref) {
  final user = ref.watch(currentUserProvider);
  return user?.isSuperAdmin ?? false;
});

final isAgentProvider = Provider<bool>((ref) {
  final user = ref.watch(currentUserProvider);
  return user?.isAgent ?? false;
});

final isClientProvider = Provider<bool>((ref) {
  final user = ref.watch(currentUserProvider);
  return user?.isClient ?? false;
});

final canManageTicketsProvider = Provider<bool>((ref) {
  final user = ref.watch(currentUserProvider);
  return user?.canManageTickets ?? false;
});

final canManageUsersProvider = Provider<bool>((ref) {
  final user = ref.watch(currentUserProvider);
  return user?.canManageUsers ?? false;
});

final canManageInvoicesProvider = Provider<bool>((ref) {
  final user = ref.watch(currentUserProvider);
  return user?.canManageInvoices ?? false;
});

final canViewReportsProvider = Provider<bool>((ref) {
  final user = ref.watch(currentUserProvider);
  return user?.canViewReports ?? false;
});

final canManageCompanyProvider = Provider<bool>((ref) {
  final user = ref.watch(currentUserProvider);
  return user?.canManageCompany ?? false;
});

// Company information provider
final currentCompanyProvider = Provider<Company?>((ref) {
  final user = ref.watch(currentUserProvider);
  return user?.company;
});

final companyIdProvider = Provider<String?>((ref) {
  final user = ref.watch(currentUserProvider);
  return user?.companyId;
});

// User preferences provider
final userPreferencesProvider = Provider<UserPreferences?>((ref) {
  final user = ref.watch(currentUserProvider);
  return user?.preferences;
});

final userThemeProvider = Provider<String>((ref) {
  final preferences = ref.watch(userPreferencesProvider);
  return preferences?.theme ?? AppConstants.defaultTheme;
});

final userLanguageProvider = Provider<String>((ref) {
  final preferences = ref.watch(userPreferencesProvider);
  return preferences?.language ?? AppConstants.defaultLanguage;
});

final userTimezoneProvider = Provider<String>((ref) {
  final preferences = ref.watch(userPreferencesProvider);
  return preferences?.timezone ?? AppConstants.defaultTimezone;
});

final notificationsEnabledProvider = Provider<bool>((ref) {
  final preferences = ref.watch(userPreferencesProvider);
  return preferences?.notificationsEnabled ?? true;
});

final emailNotificationsEnabledProvider = Provider<bool>((ref) {
  final preferences = ref.watch(userPreferencesProvider);
  return preferences?.emailNotificationsEnabled ?? true;
});

final pushNotificationsEnabledProvider = Provider<bool>((ref) {
  final preferences = ref.watch(userPreferencesProvider);
  return preferences?.pushNotificationsEnabled ?? true;
});