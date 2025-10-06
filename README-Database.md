# Database Setup for MiB Technology System

This document provides comprehensive instructions for setting up the MySQL database for the MiB Technology System.

## 🚀 Quick Start (Recommended)

### Option 1: Docker Setup
1. **Install Docker Desktop**: Download from [docker.com](https://www.docker.com/products/docker-desktop/)
2. **Start Database**: Run in project root:
   ```bash
   docker-compose up -d
   ```
3. **Verify Setup**: 
   ```bash
   cd backend
   node check-db.js
   ```

### Option 2: Manual MySQL Installation
1. **Install MySQL**: Download from [MySQL Community Server](https://dev.mysql.com/downloads/mysql/)
2. **Initialize Database**:
   ```bash
   cd database
   node init.js
   ```
3. **Verify Setup**:
   ```bash
   cd backend
   node check-db.js
   ```

## 📁 Database Files Overview

### Core Files
- `database/schema.sql` - Complete database schema with sample data
- `database/init.js` - Database initialization script
- `backend/check-db.js` - Database health check script
- `docker-compose.yml` - Docker setup for MySQL + phpMyAdmin

### Configuration
- `backend/.env` - Database connection settings
- `backend/src/config/database.js` - Database connection pool and utilities

## 🛠️ Available Scripts

### Database Health Check
```bash
cd backend
node check-db.js
```
**Purpose**: Verify database connection and test basic queries

### Database Initialization
```bash
cd database
node init.js
```
**Purpose**: Create database, tables, and default data from scratch

### Docker Management
```bash
# Start database
docker-compose up -d

# Stop database
docker-compose down

# View logs
docker-compose logs mysql

# Reset database (WARNING: Deletes all data)
docker-compose down -v
docker-compose up -d
```

## 🗄️ Database Schema Overview

### Core Tables
- **companies** - Multi-tenant company management
- **users** - User accounts with role-based access
- **roles** - Permission system
- **tickets** - IT support ticket system
- **invoices** - Billing and invoice management
- **notifications** - Real-time notification system

### Key Features
- Multi-language support (English/Arabic)
- Audit logging
- File attachment system
- Payment tracking
- Client balance management

## 🔐 Default Credentials

### Database Access
- **Host**: localhost:3306
- **Database**: mib_technology_system
- **Username**: mib_user
- **Password**: mib_password

### Application Login
- **Email**: admin@mibtechnology.com
- **Password**: password (change immediately!)

### phpMyAdmin (Docker only)
- **URL**: http://localhost:8080
- **Username**: root
- **Password**: mib_root_password

## 🔧 Configuration

### Environment Variables (.env)
```env
DB_HOST=localhost
DB_PORT=3306
DB_NAME=mib_technology_system
DB_USER=mib_user
DB_PASSWORD=mib_password
```

### Docker Environment
The Docker setup automatically:
- Creates the database and user
- Imports the schema
- Sets up phpMyAdmin for management
- Configures health checks

## 🚨 Troubleshooting

### Connection Refused
```
❌ ECONNREFUSED ::1:3306
```
**Solutions**:
1. Start MySQL: `docker-compose up -d`
2. Check if port 3306 is blocked
3. Verify MySQL service is running

### Access Denied
```
❌ ER_ACCESS_DENIED_ERROR
```
**Solutions**:
1. Check credentials in `.env` file
2. Run database initialization: `node database/init.js`
3. Verify user permissions

### Database Not Found
```
❌ ER_BAD_DB_ERROR
```
**Solutions**:
1. Run database initialization: `node database/init.js`
2. Check database name in `.env`

### Docker Issues
```bash
# Check container status
docker-compose ps

# View detailed logs
docker-compose logs mysql

# Restart containers
docker-compose restart

# Complete reset
docker-compose down -v && docker-compose up -d
```

## 📊 Database Statistics

After successful setup, you should see:
- **Companies**: 1 (MiB Technology)
- **Users**: 1 (System Administrator)
- **Roles**: 4 (Super Admin, Company Admin, Technician, Client)
- **Settings**: 9 default configuration entries

## 🔄 Next Steps

1. **Verify Connection**: Run `node backend/check-db.js`
2. **Start Backend**: `cd backend && npm start`
3. **Test API**: Backend should connect successfully
4. **Change Password**: Login and update default admin password
5. **Configure Settings**: Customize company and system settings

## 📞 Support

If you encounter issues:
1. Check the troubleshooting section above
2. Verify all prerequisites are installed
3. Ensure no other services are using port 3306
4. Check Docker Desktop is running (for Docker setup)

The database setup is designed to be robust and provide clear error messages to help diagnose any issues.