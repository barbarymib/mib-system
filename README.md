# MiB Technology System

A comprehensive multi-company IT request and billing management system with web interface, mobile app, and central backend.

## 🏗️ Project Structure

```
MiB-Technology-System/
├── backend/                 # Node.js/Express API server
│   ├── src/
│   ├── config/
│   ├── migrations/
│   └── package.json
├── web/                     # React web application
│   ├── src/
│   ├── public/
│   └── package.json
├── mobile/                  # Flutter mobile application
│   ├── lib/
│   ├── android/
│   ├── ios/
│   └── pubspec.yaml
├── database/               # MySQL schema and migrations
│   ├── schema.sql
│   └── migrations/
├── deployment/             # VPS deployment configuration
│   ├── docker-compose.yml
│   ├── nginx.conf
│   └── deploy.sh
└── docs/                   # Documentation
    ├── api.md
    ├── setup.md
    └── user-guide.md
```

## 🚀 Features

### Core Modules
- **Multi-Company Architecture**: Support for multiple companies with isolated data
- **Role-Based Access Control**: Super Admin, Company Admin, Technician, Client roles
- **Ticket Management**: Complete request lifecycle management
- **Billing & Accounting**: Invoice generation, payment tracking, balance management
- **Bilingual Support**: Arabic and English with RTL support
- **Modern UI**: Responsive design with light/dark mode
- **Mobile App**: Cross-platform Flutter application
- **Notifications**: Email and push notification system

### Technology Stack
- **Backend**: Node.js with Express.js
- **Database**: MySQL
- **Web Frontend**: React with Next.js
- **Mobile**: Flutter (iOS & Android)
- **Authentication**: JWT-based security
- **Deployment**: VPS with Docker and NGINX

## 🔧 Quick Start

1. **Backend Setup**
   ```bash
   cd backend
   npm install
   npm run dev
   ```

2. **Web Application**
   ```bash
   cd web
   npm install
   npm run dev
   ```

3. **Mobile Application**
   ```bash
   cd mobile
   flutter pub get
   flutter run
   ```

4. **Database Setup**
   ```bash
   mysql -u root -p < database/schema.sql
   ```

## 📱 Supported Platforms

- **Web**: All modern browsers (Chrome, Firefox, Safari, Edge)
- **Mobile**: iOS 12+ and Android 6.0+
- **Server**: Linux VPS with Docker support

## 🌍 Localization

- Arabic (العربية) with RTL support
- English (EN) with LTR support
- Dynamic language switching
- Company-specific branding

## 📄 License

Proprietary - MiB Technology System