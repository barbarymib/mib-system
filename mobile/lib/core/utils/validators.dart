import 'package:form_builder_validators/form_builder_validators.dart';
import 'app_constants.dart';

class Validators {
  // Email validation
  static String? email(String? value) {
    if (value == null || value.isEmpty) {
      return 'Email is required';
    }
    
    if (!RegExp(AppConstants.emailRegex).hasMatch(value)) {
      return 'Please enter a valid email address';
    }
    
    if (value.length > AppConstants.maxEmailLength) {
      return 'Email is too long';
    }
    
    return null;
  }

  // Password validation
  static String? password(String? value) {
    if (value == null || value.isEmpty) {
      return 'Password is required';
    }
    
    if (value.length < AppConstants.minPasswordLength) {
      return 'Password must be at least ${AppConstants.minPasswordLength} characters';
    }
    
    if (value.length > AppConstants.maxPasswordLength) {
      return 'Password is too long';
    }
    
    if (!RegExp(AppConstants.passwordRegex).hasMatch(value)) {
      return 'Password must contain uppercase, lowercase, number and special character';
    }
    
    return null;
  }

  // Confirm password validation
  static String? confirmPassword(String? value, String? password) {
    if (value == null || value.isEmpty) {
      return 'Please confirm your password';
    }
    
    if (value != password) {
      return 'Passwords do not match';
    }
    
    return null;
  }

  // Name validation
  static String? name(String? value) {
    if (value == null || value.isEmpty) {
      return 'Name is required';
    }
    
    if (value.trim().length < 2) {
      return 'Name must be at least 2 characters';
    }
    
    if (value.length > AppConstants.maxNameLength) {
      return 'Name is too long';
    }
    
    if (!RegExp(r'^[a-zA-Z\u0600-\u06FF\s]+$').hasMatch(value)) {
      return 'Name can only contain letters and spaces';
    }
    
    return null;
  }

  // Phone number validation
  static String? phone(String? value) {
    if (value == null || value.isEmpty) {
      return 'Phone number is required';
    }
    
    // Remove spaces and special characters for validation
    String cleanPhone = value.replaceAll(RegExp(r'[\s\-\(\)]'), '');
    
    if (!RegExp(AppConstants.phoneRegex).hasMatch(cleanPhone)) {
      return 'Please enter a valid phone number';
    }
    
    return null;
  }

  // Optional phone validation
  static String? phoneOptional(String? value) {
    if (value == null || value.isEmpty) {
      return null; // Optional field
    }
    
    return phone(value);
  }

  // Required field validation
  static String? required(String? value, [String? fieldName]) {
    if (value == null || value.trim().isEmpty) {
      return '${fieldName ?? 'This field'} is required';
    }
    return null;
  }

  // Minimum length validation
  static String? minLength(String? value, int minLength, [String? fieldName]) {
    if (value == null || value.isEmpty) {
      return null; // Let required validator handle empty values
    }
    
    if (value.length < minLength) {
      return '${fieldName ?? 'This field'} must be at least $minLength characters';
    }
    
    return null;
  }

  // Maximum length validation
  static String? maxLength(String? value, int maxLength, [String? fieldName]) {
    if (value == null || value.isEmpty) {
      return null;
    }
    
    if (value.length > maxLength) {
      return '${fieldName ?? 'This field'} cannot exceed $maxLength characters';
    }
    
    return null;
  }

  // Description validation
  static String? description(String? value) {
    if (value == null || value.isEmpty) {
      return 'Description is required';
    }
    
    if (value.trim().length < 10) {
      return 'Description must be at least 10 characters';
    }
    
    if (value.length > AppConstants.maxDescriptionLength) {
      return 'Description is too long';
    }
    
    return null;
  }

  // Comment validation
  static String? comment(String? value) {
    if (value == null || value.isEmpty) {
      return 'Comment is required';
    }
    
    if (value.trim().length < 5) {
      return 'Comment must be at least 5 characters';
    }
    
    if (value.length > AppConstants.maxCommentLength) {
      return 'Comment is too long';
    }
    
    return null;
  }

  // URL validation
  static String? url(String? value) {
    if (value == null || value.isEmpty) {
      return null; // Optional field
    }
    
    if (!Uri.tryParse(value)?.hasAbsolutePath == true) {
      return 'Please enter a valid URL';
    }
    
    return null;
  }

  // Numeric validation
  static String? numeric(String? value, [String? fieldName]) {
    if (value == null || value.isEmpty) {
      return null;
    }
    
    if (double.tryParse(value) == null) {
      return '${fieldName ?? 'This field'} must be a valid number';
    }
    
    return null;
  }

  // Positive number validation
  static String? positiveNumber(String? value, [String? fieldName]) {
    final numericError = numeric(value, fieldName);
    if (numericError != null) return numericError;
    
    if (value != null && value.isNotEmpty) {
      final number = double.parse(value);
      if (number <= 0) {
        return '${fieldName ?? 'This field'} must be a positive number';
      }
    }
    
    return null;
  }

  // Integer validation
  static String? integer(String? value, [String? fieldName]) {
    if (value == null || value.isEmpty) {
      return null;
    }
    
    if (int.tryParse(value) == null) {
      return '${fieldName ?? 'This field'} must be a valid integer';
    }
    
    return null;
  }

  // Date validation
  static String? date(String? value) {
    if (value == null || value.isEmpty) {
      return 'Date is required';
    }
    
    try {
      DateTime.parse(value);
      return null;
    } catch (e) {
      return 'Please enter a valid date';
    }
  }

  // Future date validation
  static String? futureDate(String? value) {
    final dateError = date(value);
    if (dateError != null) return dateError;
    
    if (value != null && value.isNotEmpty) {
      final selectedDate = DateTime.parse(value);
      final now = DateTime.now();
      
      if (selectedDate.isBefore(now)) {
        return 'Date must be in the future';
      }
    }
    
    return null;
  }

  // Past date validation
  static String? pastDate(String? value) {
    final dateError = date(value);
    if (dateError != null) return dateError;
    
    if (value != null && value.isNotEmpty) {
      final selectedDate = DateTime.parse(value);
      final now = DateTime.now();
      
      if (selectedDate.isAfter(now)) {
        return 'Date must be in the past';
      }
    }
    
    return null;
  }

  // Company code validation
  static String? companyCode(String? value) {
    if (value == null || value.isEmpty) {
      return 'Company code is required';
    }
    
    if (value.length < 3) {
      return 'Company code must be at least 3 characters';
    }
    
    if (value.length > 20) {
      return 'Company code cannot exceed 20 characters';
    }
    
    if (!RegExp(r'^[a-zA-Z0-9_-]+$').hasMatch(value)) {
      return 'Company code can only contain letters, numbers, hyphens and underscores';
    }
    
    return null;
  }

  // File size validation
  static String? fileSize(int? sizeInBytes, int maxSizeInBytes) {
    if (sizeInBytes == null) {
      return 'File size is required';
    }
    
    if (sizeInBytes > maxSizeInBytes) {
      final maxSizeMB = (maxSizeInBytes / (1024 * 1024)).toStringAsFixed(1);
      return 'File size cannot exceed ${maxSizeMB}MB';
    }
    
    return null;
  }

  // File extension validation
  static String? fileExtension(String? fileName, List<String> allowedExtensions) {
    if (fileName == null || fileName.isEmpty) {
      return 'File name is required';
    }
    
    final extension = fileName.split('.').last.toLowerCase();
    
    if (!allowedExtensions.contains(extension)) {
      return 'Only ${allowedExtensions.join(', ')} files are allowed';
    }
    
    return null;
  }

  // Credit card number validation
  static String? creditCard(String? value) {
    if (value == null || value.isEmpty) {
      return 'Credit card number is required';
    }
    
    // Remove spaces and hyphens
    String cleanValue = value.replaceAll(RegExp(r'[\s\-]'), '');
    
    if (!RegExp(r'^\d{13,19}$').hasMatch(cleanValue)) {
      return 'Please enter a valid credit card number';
    }
    
    // Luhn algorithm validation
    if (!_isValidLuhn(cleanValue)) {
      return 'Please enter a valid credit card number';
    }
    
    return null;
  }

  // CVV validation
  static String? cvv(String? value) {
    if (value == null || value.isEmpty) {
      return 'CVV is required';
    }
    
    if (!RegExp(r'^\d{3,4}$').hasMatch(value)) {
      return 'CVV must be 3 or 4 digits';
    }
    
    return null;
  }

  // Expiry date validation (MM/YY format)
  static String? expiryDate(String? value) {
    if (value == null || value.isEmpty) {
      return 'Expiry date is required';
    }
    
    if (!RegExp(r'^\d{2}/\d{2}$').hasMatch(value)) {
      return 'Please enter date in MM/YY format';
    }
    
    final parts = value.split('/');
    final month = int.tryParse(parts[0]);
    final year = int.tryParse(parts[1]);
    
    if (month == null || year == null || month < 1 || month > 12) {
      return 'Please enter a valid expiry date';
    }
    
    final now = DateTime.now();
    final expiryDate = DateTime(2000 + year, month);
    
    if (expiryDate.isBefore(DateTime(now.year, now.month))) {
      return 'Card has expired';
    }
    
    return null;
  }

  // Luhn algorithm for credit card validation
  static bool _isValidLuhn(String cardNumber) {
    int sum = 0;
    bool alternate = false;
    
    for (int i = cardNumber.length - 1; i >= 0; i--) {
      int digit = int.parse(cardNumber[i]);
      
      if (alternate) {
        digit *= 2;
        if (digit > 9) {
          digit = (digit % 10) + 1;
        }
      }
      
      sum += digit;
      alternate = !alternate;
    }
    
    return sum % 10 == 0;
  }

  // Combine multiple validators
  static String? Function(String?) combine(List<String? Function(String?)> validators) {
    return (String? value) {
      for (final validator in validators) {
        final result = validator(value);
        if (result != null) return result;
      }
      return null;
    };
  }

  // Conditional validator
  static String? Function(String?) conditional(
    bool condition,
    String? Function(String?) validator,
  ) {
    return (String? value) {
      if (condition) {
        return validator(value);
      }
      return null;
    };
  }
}