# Mobile Application Deployment Guide

## Overview

This guide covers the deployment of the MiB Technology Mobile Application, a Flutter-based cross-platform mobile app that provides native iOS and Android experiences for the multi-company IT request and billing management system.

## Table of Contents

1. [Application Architecture](#application-architecture)
2. [Development Setup](#development-setup)
3. [Build Configuration](#build-configuration)
4. [Android Deployment](#android-deployment)
5. [iOS Deployment](#ios-deployment)
6. [App Store Distribution](#app-store-distribution)
7. [Environment Configuration](#environment-configuration)
8. [Testing & Quality Assurance](#testing--quality-assurance)
9. [Monitoring & Analytics](#monitoring--analytics)
10. [Troubleshooting](#troubleshooting)

## Application Architecture

### Technology Stack

- **Framework**: Flutter 3.16+
- **Language**: Dart 3.0+
- **State Management**: Provider/Riverpod
- **HTTP Client**: Dio for API communication
- **Local Storage**: SharedPreferences & Hive
- **Authentication**: JWT with secure storage
- **Internationalization**: Flutter Intl
- **Push Notifications**: Firebase Cloud Messaging
- **Real-time**: Socket.IO client

### Key Features

- **Cross-Platform**: Single codebase for iOS and Android
- **Bilingual Support**: English and Arabic with RTL layout
- **Offline Capability**: Local data caching and sync
- **Push Notifications**: Real-time updates and alerts
- **Biometric Authentication**: Fingerprint and Face ID support
- **Dark/Light Theme**: System and user preference-based theming
- **Material Design**: Following Material 3 design principles

### Project Structure

```
mobile/
├── lib/
│   ├── core/
│   │   ├── config/
│   │   ├── constants/
│   │   ├── services/
│   │   └── utils/
│   ├── screens/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── tickets/
│   │   ├── billing/
│   │   └── profile/
│   ├── widgets/
│   ├── models/
│   ├── providers/
│   └── main.dart
├── android/
├── ios/
├── assets/
│   ├── images/
│   ├── icons/
│   └── translations/
├── pubspec.yaml
└── README.md
```

## Development Setup

### Prerequisites

- **Flutter SDK**: Version 3.16 or higher
- **Dart SDK**: Version 3.0 or higher
- **Android Studio**: Latest stable version
- **Xcode**: Version 14+ (for iOS development, macOS only)
- **Git**: For version control

### Installation

**1. Install Flutter:**

**Windows:**
```powershell
# Download Flutter SDK
Invoke-WebRequest -Uri "https://storage.googleapis.com/flutter_infra_release/releases/stable/windows/flutter_windows_3.16.0-stable.zip" -OutFile "flutter.zip"
Expand-Archive flutter.zip -DestinationPath C:\
[Environment]::SetEnvironmentVariable("Path", $env:Path + ";C:\flutter\bin", "User")
```

**macOS:**
```bash
# Using Homebrew
brew install flutter

# Or download manually
curl -O https://storage.googleapis.com/flutter_infra_release/releases/stable/macos/flutter_macos_3.16.0-stable.zip
unzip flutter_macos_3.16.0-stable.zip
export PATH="$PATH:`pwd`/flutter/bin"
```

**Linux:**
```bash
# Download and extract
wget https://storage.googleapis.com/flutter_infra_release/releases/stable/linux/flutter_linux_3.16.0-stable.tar.xz
tar xf flutter_linux_3.16.0-stable.tar.xz
export PATH="$PATH:`pwd`/flutter/bin"
```

**2. Verify Installation:**
```bash
flutter doctor
```

**3. Setup Development Environment:**
```bash
# Clone repository
git clone https://github.com/YOUR_USERNAME/mib-technology-system.git
cd mib-technology-system/mobile

# Get dependencies
flutter pub get

# Run code generation (if needed)
flutter packages pub run build_runner build
```

### Environment Configuration

**1. Create Environment Files:**
```bash
# Development environment
cp .env.example .env.development

# Production environment
cp .env.example .env.production
```

**2. Configure Environment Variables:**
```dart
// lib/core/config/app_config.dart
class AppConfig {
  static const String apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://localhost:3001/api/v1',
  );
  
  static const String appName = String.fromEnvironment(
    'APP_NAME',
    defaultValue: 'MiB Technology',
  );
  
  static const String defaultLanguage = String.fromEnvironment(
    'DEFAULT_LANGUAGE',
    defaultValue: 'en',
  );
  
  static const List<String> supportedLanguages = ['en', 'ar'];
  
  static const bool enableAnalytics = bool.fromEnvironment(
    'ENABLE_ANALYTICS',
    defaultValue: false,
  );
}
```

**3. Development Configuration:**
```yaml
# .env.development
API_BASE_URL=http://localhost:3001/api/v1
APP_NAME=MiB Technology (Dev)
DEFAULT_LANGUAGE=en
ENABLE_ANALYTICS=false
ENABLE_LOGGING=true
```

**4. Production Configuration:**
```yaml
# .env.production
API_BASE_URL=https://api.yourdomain.com/api/v1
APP_NAME=MiB Technology
DEFAULT_LANGUAGE=en
ENABLE_ANALYTICS=true
ENABLE_LOGGING=false
```

## Build Configuration

### pubspec.yaml Configuration

```yaml
name: mib_technology
description: Multi-company IT request and billing management system
version: 1.0.0+1

environment:
  sdk: '>=3.0.0 <4.0.0'
  flutter: ">=3.16.0"

dependencies:
  flutter:
    sdk: flutter
  flutter_localizations:
    sdk: flutter
  
  # State Management
  provider: ^6.1.1
  
  # HTTP & API
  dio: ^5.3.2
  retrofit: ^4.0.3
  json_annotation: ^4.8.1
  
  # Local Storage
  shared_preferences: ^2.2.2
  hive: ^2.2.3
  hive_flutter: ^1.1.0
  
  # Authentication & Security
  flutter_secure_storage: ^9.0.0
  local_auth: ^2.1.6
  crypto: ^3.0.3
  
  # UI & Design
  material_color_utilities: ^0.5.0
  flutter_svg: ^2.0.9
  cached_network_image: ^3.3.0
  
  # Internationalization
  intl: ^0.18.1
  
  # Push Notifications
  firebase_core: ^2.24.2
  firebase_messaging: ^14.7.9
  flutter_local_notifications: ^16.3.0
  
  # Real-time Communication
  socket_io_client: ^2.0.3+1
  
  # File Handling
  file_picker: ^6.1.1
  image_picker: ^1.0.4
  path_provider: ^2.1.1
  
  # Utilities
  url_launcher: ^6.2.1
  package_info_plus: ^4.2.0
  device_info_plus: ^9.1.1
  connectivity_plus: ^5.0.2

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^3.0.1
  
  # Code Generation
  build_runner: ^2.4.7
  retrofit_generator: ^8.0.4
  json_serializable: ^6.7.1
  hive_generator: ^2.0.1

flutter:
  uses-material-design: true
  generate: true
  
  assets:
    - assets/images/
    - assets/icons/
    - assets/translations/
  
  fonts:
    - family: Roboto
      fonts:
        - asset: assets/fonts/Roboto-Regular.ttf
        - asset: assets/fonts/Roboto-Bold.ttf
          weight: 700
```

### Build Scripts

**1. Create Build Scripts:**
```bash
# scripts/build.sh
#!/bin/bash

set -e

ENVIRONMENT=${1:-development}
PLATFORM=${2:-android}

echo "Building for $ENVIRONMENT environment on $PLATFORM platform..."

# Clean previous builds
flutter clean
flutter pub get

# Generate code
flutter packages pub run build_runner build --delete-conflicting-outputs

# Build based on platform
case $PLATFORM in
  android)
    if [ "$ENVIRONMENT" = "production" ]; then
      flutter build apk --release --dart-define-from-file=.env.production
      flutter build appbundle --release --dart-define-from-file=.env.production
    else
      flutter build apk --debug --dart-define-from-file=.env.development
    fi
    ;;
  ios)
    if [ "$ENVIRONMENT" = "production" ]; then
      flutter build ios --release --dart-define-from-file=.env.production
    else
      flutter build ios --debug --dart-define-from-file=.env.development
    fi
    ;;
  *)
    echo "Unknown platform: $PLATFORM"
    exit 1
    ;;
esac

echo "Build completed successfully!"
```

**2. PowerShell Build Script (Windows):**
```powershell
# scripts/build.ps1
param(
    [string]$Environment = "development",
    [string]$Platform = "android"
)

Write-Host "Building for $Environment environment on $Platform platform..."

# Clean and prepare
flutter clean
flutter pub get

# Generate code
flutter packages pub run build_runner build --delete-conflicting-outputs

# Build based on platform
switch ($Platform) {
    "android" {
        if ($Environment -eq "production") {
            flutter build apk --release --dart-define-from-file=.env.production
            flutter build appbundle --release --dart-define-from-file=.env.production
        } else {
            flutter build apk --debug --dart-define-from-file=.env.development
        }
    }
    "ios" {
        if ($Environment -eq "production") {
            flutter build ios --release --dart-define-from-file=.env.production
        } else {
            flutter build ios --debug --dart-define-from-file=.env.development
        }
    }
    default {
        Write-Error "Unknown platform: $Platform"
        exit 1
    }
}

Write-Host "Build completed successfully!"
```

## Android Deployment

### Android Configuration

**1. Configure android/app/build.gradle:**
```gradle
android {
    namespace "com.mibtechnology.app"
    compileSdkVersion 34
    ndkVersion flutter.ndkVersion

    compileOptions {
        sourceCompatibility JavaVersion.VERSION_1_8
        targetCompatibility JavaVersion.VERSION_1_8
    }

    kotlinOptions {
        jvmTarget = '1.8'
    }

    sourceSets {
        main.java.srcDirs += 'src/main/kotlin'
    }

    defaultConfig {
        applicationId "com.mibtechnology.app"
        minSdkVersion 21
        targetSdkVersion 34
        versionCode flutterVersionCode.toInteger()
        versionName flutterVersionName
        multiDexEnabled true
    }

    signingConfigs {
        release {
            keyAlias keystoreProperties['keyAlias']
            keyPassword keystoreProperties['keyPassword']
            storeFile keystoreProperties['storeFile'] ? file(keystoreProperties['storeFile']) : null
            storePassword keystoreProperties['storePassword']
        }
    }

    buildTypes {
        release {
            signingConfig signingConfigs.release
            minifyEnabled true
            shrinkResources true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
        }
        debug {
            signingConfig signingConfigs.debug
            debuggable true
        }
    }
}
```

**2. Create Signing Key:**
```bash
# Generate keystore
keytool -genkey -v -keystore ~/upload-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload

# Create key.properties
echo "storePassword=your_store_password" > android/key.properties
echo "keyPassword=your_key_password" >> android/key.properties
echo "keyAlias=upload" >> android/key.properties
echo "storeFile=../upload-keystore.jks" >> android/key.properties
```

**3. Configure Permissions (android/app/src/main/AndroidManifest.xml):**
```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <!-- Internet permissions -->
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    
    <!-- File permissions -->
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />
    
    <!-- Camera permissions -->
    <uses-permission android:name="android.permission.CAMERA" />
    
    <!-- Biometric permissions -->
    <uses-permission android:name="android.permission.USE_FINGERPRINT" />
    <uses-permission android:name="android.permission.USE_BIOMETRIC" />
    
    <!-- Notification permissions -->
    <uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED"/>
    <uses-permission android:name="android.permission.VIBRATE" />
    
    <application
        android:label="MiB Technology"
        android:name="${applicationName}"
        android:icon="@mipmap/ic_launcher"
        android:theme="@style/LaunchTheme"
        android:exported="true"
        android:usesCleartextTraffic="true">
        
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:theme="@style/LaunchTheme"
            android:configChanges="orientation|keyboardHidden|keyboard|screenSize|smallestScreenSize|locale|layoutDirection|fontScale|screenLayout|density|uiMode"
            android:hardwareAccelerated="true"
            android:windowSoftInputMode="adjustResize">
            
            <meta-data
              android:name="io.flutter.embedding.android.NormalTheme"
              android:resource="@style/NormalTheme" />
              
            <intent-filter android:autoVerify="true">
                <action android:name="android.intent.action.MAIN"/>
                <category android:name="android.intent.category.LAUNCHER"/>
            </intent-filter>
        </activity>
        
        <!-- Firebase Messaging Service -->
        <service
            android:name=".MyFirebaseMessagingService"
            android:exported="false">
            <intent-filter>
                <action android:name="com.google.firebase.MESSAGING_EVENT" />
            </intent-filter>
        </service>
    </application>
</manifest>
```

### Building for Android

**1. Debug Build:**
```bash
# Build APK for testing
flutter build apk --debug --dart-define-from-file=.env.development

# Install on connected device
flutter install
```

**2. Release Build:**
```bash
# Build release APK
flutter build apk --release --dart-define-from-file=.env.production

# Build App Bundle for Play Store
flutter build appbundle --release --dart-define-from-file=.env.production
```

**3. Build Output Locations:**
```
build/app/outputs/flutter-apk/app-release.apk
build/app/outputs/bundle/release/app-release.aab
```

### Google Play Store Deployment

**1. Prepare for Play Store:**
```bash
# Build App Bundle
flutter build appbundle --release --dart-define-from-file=.env.production

# Verify bundle
bundletool build-apks --bundle=build/app/outputs/bundle/release/app-release.aab --output=app.apks
```

**2. Play Console Configuration:**
- **App Information**: Name, description, category
- **Store Listing**: Screenshots, feature graphic, description
- **Content Rating**: Complete questionnaire
- **Pricing & Distribution**: Countries, pricing
- **App Content**: Privacy policy, target audience

**3. Release Management:**
```bash
# Internal Testing
# Upload AAB to Internal Testing track

# Closed Testing (Alpha/Beta)
# Create test groups and distribute

# Production Release
# Promote from testing or upload directly
```

## iOS Deployment

### iOS Configuration

**1. Configure ios/Runner/Info.plist:**
```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleDevelopmentRegion</key>
    <string>$(DEVELOPMENT_LANGUAGE)</string>
    <key>CFBundleDisplayName</key>
    <string>MiB Technology</string>
    <key>CFBundleExecutable</key>
    <string>$(EXECUTABLE_NAME)</string>
    <key>CFBundleIdentifier</key>
    <string>$(PRODUCT_BUNDLE_IDENTIFIER)</string>
    <key>CFBundleInfoDictionaryVersion</key>
    <string>6.0</string>
    <key>CFBundleName</key>
    <string>mib_technology</string>
    <key>CFBundlePackageType</key>
    <string>APPL</string>
    <key>CFBundleShortVersionString</key>
    <string>$(FLUTTER_BUILD_NAME)</string>
    <key>CFBundleSignature</key>
    <string>????</string>
    <key>CFBundleVersion</key>
    <string>$(FLUTTER_BUILD_NUMBER)</string>
    <key>LSRequiresIPhoneOS</key>
    <true/>
    <key>UILaunchStoryboardName</key>
    <string>LaunchScreen</string>
    <key>UIMainStoryboardFile</key>
    <string>Main</string>
    <key>UISupportedInterfaceOrientations</key>
    <array>
        <string>UIInterfaceOrientationPortrait</string>
        <string>UIInterfaceOrientationLandscapeLeft</string>
        <string>UIInterfaceOrientationLandscapeRight</string>
    </array>
    <key>UISupportedInterfaceOrientations~ipad</key>
    <array>
        <string>UIInterfaceOrientationPortrait</string>
        <string>UIInterfaceOrientationPortraitUpsideDown</string>
        <string>UIInterfaceOrientationLandscapeLeft</string>
        <string>UIInterfaceOrientationLandscapeRight</string>
    </array>
    
    <!-- Permissions -->
    <key>NSCameraUsageDescription</key>
    <string>This app needs access to camera to capture photos for tickets</string>
    <key>NSPhotoLibraryUsageDescription</key>
    <string>This app needs access to photo library to select images for tickets</string>
    <key>NSMicrophoneUsageDescription</key>
    <string>This app needs access to microphone for voice notes</string>
    <key>NSLocationWhenInUseUsageDescription</key>
    <string>This app needs location access for location-based services</string>
    <key>NSFaceIDUsageDescription</key>
    <string>Use Face ID to authenticate securely</string>
    
    <!-- App Transport Security -->
    <key>NSAppTransportSecurity</key>
    <dict>
        <key>NSAllowsArbitraryLoads</key>
        <false/>
        <key>NSExceptionDomains</key>
        <dict>
            <key>yourdomain.com</key>
            <dict>
                <key>NSExceptionAllowsInsecureHTTPLoads</key>
                <false/>
                <key>NSExceptionMinimumTLSVersion</key>
                <string>TLSv1.2</string>
            </dict>
        </dict>
    </dict>
</dict>
</plist>
```

**2. Configure Xcode Project:**
```bash
# Open iOS project in Xcode
open ios/Runner.xcworkspace

# Configure in Xcode:
# - Bundle Identifier: com.mibtechnology.app
# - Team: Your Apple Developer Team
# - Deployment Target: iOS 12.0+
# - Signing & Capabilities: Automatic signing
```

**3. Configure Capabilities:**
- **Push Notifications**: Enable in Capabilities tab
- **Background Modes**: Background fetch, Remote notifications
- **App Groups**: If using shared data
- **Associated Domains**: For deep linking

### Building for iOS

**1. Debug Build:**
```bash
# Build for iOS Simulator
flutter build ios --debug --simulator --dart-define-from-file=.env.development

# Build for iOS Device
flutter build ios --debug --dart-define-from-file=.env.development
```

**2. Release Build:**
```bash
# Build for release
flutter build ios --release --dart-define-from-file=.env.production

# Build and archive in Xcode
# Product > Archive
```

**3. Build Output:**
```
build/ios/iphoneos/Runner.app
build/ios/archive/Runner.xcarchive
```

### App Store Connect Deployment

**1. Prepare for App Store:**
```bash
# Build release version
flutter build ios --release --dart-define-from-file=.env.production

# Open Xcode and archive
open ios/Runner.xcworkspace
# Product > Archive > Distribute App
```

**2. App Store Connect Configuration:**
- **App Information**: Name, bundle ID, SKU
- **Pricing and Availability**: Pricing tier, territories
- **App Information**: Category, content rights
- **Version Information**: Version number, build number

**3. TestFlight Distribution:**
```bash
# Upload to TestFlight via Xcode
# Organizer > Archives > Distribute App > App Store Connect

# Or use command line
xcrun altool --upload-app -f Runner.ipa -u your-apple-id -p your-app-password
```

## App Store Distribution

### Pre-Submission Checklist

**Technical Requirements:**
- [ ] App builds and runs without crashes
- [ ] All features work as expected
- [ ] Performance is optimized
- [ ] Memory usage is reasonable
- [ ] Network requests handle errors gracefully
- [ ] Offline functionality works
- [ ] Push notifications work correctly
- [ ] Biometric authentication works
- [ ] Internationalization is complete

**Content Requirements:**
- [ ] App description is accurate and complete
- [ ] Screenshots represent current app version
- [ ] Privacy policy is accessible and up-to-date
- [ ] Terms of service are available
- [ ] Content rating is appropriate
- [ ] Age rating is correct

**Store Listing Assets:**

**Android (Google Play):**
- App icon: 512x512 PNG
- Feature graphic: 1024x500 PNG
- Screenshots: 16:9 or 9:16 aspect ratio
- Short description: 80 characters max
- Full description: 4000 characters max

**iOS (App Store):**
- App icon: 1024x1024 PNG
- Screenshots: Device-specific sizes
- App preview videos: Optional but recommended
- App description: No character limit
- Keywords: 100 characters max

### Submission Process

**Google Play Store:**
1. **Create Release:**
   - Upload AAB file
   - Add release notes
   - Set rollout percentage

2. **Review Process:**
   - Automated review: Few hours
   - Manual review: 1-3 days if flagged
   - Policy compliance check

3. **Release Management:**
   - Staged rollout: 1%, 5%, 10%, 20%, 50%, 100%
   - Monitor crash reports and ratings
   - Update as needed

**Apple App Store:**
1. **Submit for Review:**
   - Upload build via Xcode or Application Loader
   - Complete App Store Connect information
   - Submit for review

2. **Review Process:**
   - App Review: 24-48 hours typically
   - Rejection reasons: Technical issues, guideline violations
   - Appeal process available

3. **Release Options:**
   - Manual release: Control release timing
   - Automatic release: Release immediately after approval
   - Scheduled release: Release at specific date/time

### Post-Launch Monitoring

**Key Metrics to Monitor:**
- Download and install rates
- Crash-free sessions percentage
- App store ratings and reviews
- User retention rates
- Feature usage analytics
- Performance metrics

**Monitoring Tools:**
- **Firebase Crashlytics**: Crash reporting
- **Firebase Analytics**: User behavior
- **Google Play Console**: Android metrics
- **App Store Connect**: iOS metrics

## Environment Configuration

### Configuration Management

**1. Environment-Specific Builds:**
```dart
// lib/core/config/environment.dart
enum Environment {
  development,
  staging,
  production,
}

class EnvironmentConfig {
  static Environment get environment {
    const env = String.fromEnvironment('ENVIRONMENT', defaultValue: 'development');
    switch (env) {
      case 'production':
        return Environment.production;
      case 'staging':
        return Environment.staging;
      default:
        return Environment.development;
    }
  }
  
  static String get apiBaseUrl {
    switch (environment) {
      case Environment.production:
        return 'https://api.yourdomain.com/api/v1';
      case Environment.staging:
        return 'https://staging-api.yourdomain.com/api/v1';
      case Environment.development:
        return 'http://localhost:3001/api/v1';
    }
  }
  
  static bool get enableLogging {
    return environment != Environment.production;
  }
}
```

**2. Build Flavors:**
```yaml
# pubspec.yaml
flutter:
  assets:
    - assets/config/development/
    - assets/config/staging/
    - assets/config/production/
```

**3. Firebase Configuration:**
```bash
# Install Firebase CLI
npm install -g firebase-tools

# Configure Firebase projects
firebase projects:list

# Add Firebase configuration files
# android/app/src/development/google-services.json
# android/app/src/staging/google-services.json
# android/app/src/production/google-services.json

# ios/Runner/GoogleService-Info-Development.plist
# ios/Runner/GoogleService-Info-Staging.plist
# ios/Runner/GoogleService-Info-Production.plist
```

### Security Configuration

**1. API Security:**
```dart
// lib/core/services/api_service.dart
class ApiService {
  static const String _apiKey = String.fromEnvironment('API_KEY');
  static const String _baseUrl = String.fromEnvironment('API_BASE_URL');
  
  static Dio createDio() {
    final dio = Dio(BaseOptions(
      baseUrl: _baseUrl,
      connectTimeout: const Duration(seconds: 30),
      receiveTimeout: const Duration(seconds: 30),
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': _apiKey,
      },
    ));
    
    // Add interceptors
    dio.interceptors.add(AuthInterceptor());
    dio.interceptors.add(LoggingInterceptor());
    
    return dio;
  }
}
```

**2. Secure Storage:**
```dart
// lib/core/services/secure_storage_service.dart
class SecureStorageService {
  static const _storage = FlutterSecureStorage(
    aOptions: AndroidOptions(
      encryptedSharedPreferences: true,
    ),
    iOptions: IOSOptions(
      accessibility: IOSAccessibility.first_unlock_this_device,
    ),
  );
  
  static Future<void> storeToken(String token) async {
    await _storage.write(key: 'auth_token', value: token);
  }
  
  static Future<String?> getToken() async {
    return await _storage.read(key: 'auth_token');
  }
  
  static Future<void> clearAll() async {
    await _storage.deleteAll();
  }
}
```

## Testing & Quality Assurance

### Testing Strategy

**1. Unit Tests:**
```dart
// test/unit/services/auth_service_test.dart
import 'package:flutter_test/flutter_test.dart';
import 'package:mockito/mockito.dart';
import 'package:mib_technology/core/services/auth_service.dart';

void main() {
  group('AuthService', () {
    late AuthService authService;
    
    setUp(() {
      authService = AuthService();
    });
    
    test('should login successfully with valid credentials', () async {
      // Arrange
      const email = 'test@example.com';
      const password = 'password123';
      
      // Act
      final result = await authService.login(email, password);
      
      // Assert
      expect(result.isSuccess, true);
      expect(result.data?.token, isNotNull);
    });
  });
}
```

**2. Widget Tests:**
```dart
// test/widget/login_screen_test.dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mib_technology/screens/auth/login_screen.dart';

void main() {
  testWidgets('Login screen should display email and password fields', (tester) async {
    // Arrange
    await tester.pumpWidget(
      MaterialApp(
        home: LoginScreen(),
      ),
    );
    
    // Act & Assert
    expect(find.byType(TextFormField), findsNWidgets(2));
    expect(find.text('Email'), findsOneWidget);
    expect(find.text('Password'), findsOneWidget);
    expect(find.byType(ElevatedButton), findsOneWidget);
  });
}
```

**3. Integration Tests:**
```dart
// integration_test/app_test.dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:mib_technology/main.dart' as app;

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  
  group('App Integration Tests', () {
    testWidgets('Complete login flow', (tester) async {
      app.main();
      await tester.pumpAndSettle();
      
      // Navigate to login
      await tester.tap(find.text('Login'));
      await tester.pumpAndSettle();
      
      // Enter credentials
      await tester.enterText(find.byKey(Key('email_field')), 'test@example.com');
      await tester.enterText(find.byKey(Key('password_field')), 'password123');
      
      // Submit login
      await tester.tap(find.byKey(Key('login_button')));
      await tester.pumpAndSettle();
      
      // Verify navigation to dashboard
      expect(find.text('Dashboard'), findsOneWidget);
    });
  });
}
```

### Automated Testing

**1. Test Automation Scripts:**
```bash
#!/bin/bash
# scripts/run_tests.sh

echo "Running Flutter tests..."

# Unit tests
echo "Running unit tests..."
flutter test test/unit/

# Widget tests
echo "Running widget tests..."
flutter test test/widget/

# Integration tests
echo "Running integration tests..."
flutter test integration_test/

# Generate coverage report
echo "Generating coverage report..."
flutter test --coverage
genhtml coverage/lcov.info -o coverage/html

echo "Tests completed. Coverage report available in coverage/html/index.html"
```

**2. CI/CD Pipeline (GitHub Actions):**
```yaml
# .github/workflows/mobile_ci.yml
name: Mobile CI/CD

on:
  push:
    branches: [ main, develop ]
    paths: [ 'mobile/**' ]
  pull_request:
    branches: [ main ]
    paths: [ 'mobile/**' ]

jobs:
  test:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: mobile
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Flutter
      uses: subosito/flutter-action@v2
      with:
        flutter-version: '3.16.0'
        channel: 'stable'
    
    - name: Get dependencies
      run: flutter pub get
    
    - name: Run tests
      run: flutter test --coverage
    
    - name: Upload coverage
      uses: codecov/codecov-action@v3
      with:
        file: mobile/coverage/lcov.info
  
  build_android:
    needs: test
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: mobile
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Flutter
      uses: subosito/flutter-action@v2
      with:
        flutter-version: '3.16.0'
    
    - name: Setup Java
      uses: actions/setup-java@v3
      with:
        distribution: 'zulu'
        java-version: '11'
    
    - name: Get dependencies
      run: flutter pub get
    
    - name: Build APK
      run: flutter build apk --release
    
    - name: Upload APK
      uses: actions/upload-artifact@v3
      with:
        name: release-apk
        path: mobile/build/app/outputs/flutter-apk/app-release.apk
  
  build_ios:
    needs: test
    runs-on: macos-latest
    defaults:
      run:
        working-directory: mobile
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Flutter
      uses: subosito/flutter-action@v2
      with:
        flutter-version: '3.16.0'
    
    - name: Get dependencies
      run: flutter pub get
    
    - name: Build iOS
      run: flutter build ios --release --no-codesign
```

## Monitoring & Analytics

### Analytics Implementation

**1. Firebase Analytics:**
```dart
// lib/core/services/analytics_service.dart
import 'package:firebase_analytics/firebase_analytics.dart';

class AnalyticsService {
  static final FirebaseAnalytics _analytics = FirebaseAnalytics.instance;
  
  static Future<void> logEvent(String name, Map<String, dynamic> parameters) async {
    if (AppConfig.enableAnalytics) {
      await _analytics.logEvent(name: name, parameters: parameters);
    }
  }
  
  static Future<void> setUserId(String userId) async {
    await _analytics.setUserId(id: userId);
  }
  
  static Future<void> setUserProperty(String name, String value) async {
    await _analytics.setUserProperty(name: name, value: value);
  }
  
  // Custom events
  static Future<void> logLogin(String method) async {
    await logEvent('login', {'login_method': method});
  }
  
  static Future<void> logTicketCreated(String ticketType) async {
    await logEvent('ticket_created', {'ticket_type': ticketType});
  }
  
  static Future<void> logScreenView(String screenName) async {
    await _analytics.logScreenView(screenName: screenName);
  }
}
```

**2. Crash Reporting:**
```dart
// lib/core/services/crash_reporting_service.dart
import 'package:firebase_crashlytics/firebase_crashlytics.dart';

class CrashReportingService {
  static Future<void> initialize() async {
    // Pass all uncaught errors to Crashlytics
    FlutterError.onError = FirebaseCrashlytics.instance.recordFlutterFatalError;
    
    // Pass all uncaught asynchronous errors to Crashlytics
    PlatformDispatcher.instance.onError = (error, stack) {
      FirebaseCrashlytics.instance.recordError(error, stack, fatal: true);
      return true;
    };
  }
  
  static Future<void> recordError(
    dynamic exception,
    StackTrace? stack, {
    String? reason,
    bool fatal = false,
  }) async {
    await FirebaseCrashlytics.instance.recordError(
      exception,
      stack,
      reason: reason,
      fatal: fatal,
    );
  }
  
  static Future<void> log(String message) async {
    await FirebaseCrashlytics.instance.log(message);
  }
  
  static Future<void> setUserId(String userId) async {
    await FirebaseCrashlytics.instance.setUserIdentifier(userId);
  }
}
```

### Performance Monitoring

**1. Performance Tracking:**
```dart
// lib/core/services/performance_service.dart
import 'package:firebase_performance/firebase_performance.dart';

class PerformanceService {
  static Future<void> startTrace(String traceName) async {
    final trace = FirebasePerformance.instance.newTrace(traceName);
    await trace.start();
  }
  
  static Future<void> stopTrace(String traceName) async {
    final trace = FirebasePerformance.instance.newTrace(traceName);
    await trace.stop();
  }
  
  static Future<T> measureAsync<T>(
    String traceName,
    Future<T> Function() operation,
  ) async {
    final trace = FirebasePerformance.instance.newTrace(traceName);
    await trace.start();
    
    try {
      final result = await operation();
      return result;
    } finally {
      await trace.stop();
    }
  }
}
```

**2. Network Monitoring:**
```dart
// lib/core/interceptors/performance_interceptor.dart
class PerformanceInterceptor extends Interceptor {
  @override
  void onRequest(RequestOptions options, RequestInterceptorHandler handler) {
    final trace = FirebasePerformance.instance.newHttpTrace(
      options.method,
      options.uri.toString(),
    );
    options.extra['trace'] = trace;
    trace.start();
    
    super.onRequest(options, handler);
  }
  
  @override
  void onResponse(Response response, ResponseInterceptorHandler handler) {
    final trace = response.requestOptions.extra['trace'] as HttpTrace?;
    if (trace != null) {
      trace.setHttpResponseCode(response.statusCode);
      trace.setResponseContentType(response.headers['content-type']?.first);
      trace.setResponsePayloadSize(response.data?.toString().length ?? 0);
      trace.stop();
    }
    
    super.onResponse(response, handler);
  }
  
  @override
  void onError(DioException err, ErrorInterceptorHandler handler) {
    final trace = err.requestOptions.extra['trace'] as HttpTrace?;
    if (trace != null) {
      trace.setHttpResponseCode(err.response?.statusCode);
      trace.stop();
    }
    
    super.onError(err, handler);
  }
}
```

## Troubleshooting

### Common Build Issues

**1. Dependency Conflicts:**
```bash
# Clear pub cache
flutter pub cache clean

# Clean project
flutter clean

# Get dependencies
flutter pub get

# Update dependencies
flutter pub upgrade
```

**2. Android Build Issues:**
```bash
# Gradle issues
cd android
./gradlew clean

# Clear Gradle cache
rm -rf ~/.gradle/caches/

# Update Gradle wrapper
./gradlew wrapper --gradle-version=7.6.1
```

**3. iOS Build Issues:**
```bash
# Clean iOS build
flutter clean
cd ios
rm -rf Pods/
rm Podfile.lock
pod install

# Update CocoaPods
pod repo update
pod install
```

### Runtime Issues

**1. Network Connectivity:**
```dart
// lib/core/services/connectivity_service.dart
class ConnectivityService {
  static Future<bool> hasConnection() async {
    final connectivityResult = await Connectivity().checkConnectivity();
    return connectivityResult != ConnectivityResult.none;
  }
  
  static Stream<ConnectivityResult> get onConnectivityChanged {
    return Connectivity().onConnectivityChanged;
  }
}
```

**2. Error Handling:**
```dart
// lib/core/utils/error_handler.dart
class ErrorHandler {
  static void handleError(dynamic error, StackTrace stackTrace) {
    if (error is DioException) {
      _handleDioError(error);
    } else {
      _handleGenericError(error, stackTrace);
    }
  }
  
  static void _handleDioError(DioException error) {
    switch (error.type) {
      case DioExceptionType.connectionTimeout:
        _showError('Connection timeout. Please check your internet connection.');
        break;
      case DioExceptionType.receiveTimeout:
        _showError('Server response timeout. Please try again.');
        break;
      case DioExceptionType.badResponse:
        _showError('Server error: ${error.response?.statusCode}');
        break;
      default:
        _showError('Network error. Please try again.');
    }
  }
  
  static void _handleGenericError(dynamic error, StackTrace stackTrace) {
    CrashReportingService.recordError(error, stackTrace);
    _showError('An unexpected error occurred. Please try again.');
  }
  
  static void _showError(String message) {
    // Show error to user (SnackBar, Dialog, etc.)
  }
}
```

### Performance Issues

**1. Memory Leaks:**
```dart
// Proper disposal of resources
class MyWidget extends StatefulWidget {
  @override
  _MyWidgetState createState() => _MyWidgetState();
}

class _MyWidgetState extends State<MyWidget> {
  StreamSubscription? _subscription;
  Timer? _timer;
  
  @override
  void initState() {
    super.initState();
    _subscription = someStream.listen((data) {
      // Handle data
    });
  }
  
  @override
  void dispose() {
    _subscription?.cancel();
    _timer?.cancel();
    super.dispose();
  }
}
```

**2. Image Optimization:**
```dart
// Use cached network images
CachedNetworkImage(
  imageUrl: imageUrl,
  placeholder: (context, url) => CircularProgressIndicator(),
  errorWidget: (context, url, error) => Icon(Icons.error),
  memCacheWidth: 300, // Resize for memory efficiency
  memCacheHeight: 300,
)
```

### Debugging Tools

**1. Flutter Inspector:**
```bash
# Enable Flutter Inspector
flutter run --debug

# Open DevTools
flutter pub global activate devtools
flutter pub global run devtools
```

**2. Performance Profiling:**
```bash
# Profile app performance
flutter run --profile

# Generate performance report
flutter drive --target=test_driver/app.dart --profile
```

**3. Memory Profiling:**
```bash
# Monitor memory usage
flutter run --debug --enable-software-rendering

# Use Observatory for detailed analysis
flutter run --debug --observatory-port=8888
```

---

**Last Updated**: January 2024  
**Version**: 1.0.0  
**Maintainer**: MiB Technology Team