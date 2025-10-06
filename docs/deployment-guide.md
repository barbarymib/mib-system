# MiB Technology System - Deployment Guide

## Overview

This guide provides comprehensive instructions for deploying the MiB Technology System in different environments. The system supports Docker-based deployment with automated scripts for Windows and Linux platforms.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Database Setup](#database-setup)
4. [Application Deployment](#application-deployment)
5. [Production Deployment](#production-deployment)
6. [Environment Configuration](#environment-configuration)
7. [Health Checks & Monitoring](#health-checks--monitoring)
8. [Troubleshooting](#troubleshooting)
9. [Backup & Recovery](#backup--recovery)

## Prerequisites

### System Requirements

**Minimum Requirements:**
- **CPU**: 2 cores
- **RAM**: 4GB
- **Storage**: 20GB free space
- **Network**: Internet connection for initial setup

**Recommended for Production:**
- **CPU**: 4+ cores
- **RAM**: 8GB+
- **Storage**: 50GB+ SSD
- **Network**: Stable internet connection

### Software Dependencies

**Required Software:**
- **Docker**: Version 20.10 or higher
- **Docker Compose**: Version 2.0 or higher
- **Git**: For cloning the repository

**For Windows:**
- **PowerShell**: Version 5.1 or higher
- **Docker Desktop**: Latest version

**For Linux:**
- **Bash**: Version 4.0 or higher
- **Docker Engine**: Latest stable version

### Installation Commands

**Windows (PowerShell as Administrator):**
```powershell
# Install Docker Desktop
winget install Docker.DockerDesktop

# Install Git
winget install Git.Git

# Verify installations
docker --version
docker-compose --version
git --version
```

**Linux (Ubuntu/Debian):**
```bash
# Update package index
sudo apt update

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Install Git
sudo apt install git

# Add user to docker group
sudo usermod -aG docker $USER
newgrp docker

# Verify installations
docker --version
docker-compose --version
git --version
```

## Environment Setup

### 1. Clone Repository

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/mib-technology-system.git
cd mib-technology-system

# Or if using SSH
git clone git@github.com:YOUR_USERNAME/mib-technology-system.git
cd mib-technology-system
```

> **Note**: Replace `YOUR_USERNAME` with your actual GitHub username. The repository contains the complete MiB Technology System including backend API, web application, mobile app, and all deployment configurations.

### 2. Environment Configuration

Copy and configure environment files:

```bash
# Backend environment
cp backend/.env.example backend/.env

# Web environment  
cp web/.env.example web/.env

# Database environment
cp database/.env.example database/.env
```

### 3. Configure Environment Variables

**Backend (.env):**
```env
# Database Configuration
DB_HOST=mysql
DB_PORT=3306
DB_NAME=mib_technology
DB_USER=mib_user
DB_PASSWORD=secure_password_here

# JWT Configuration
JWT_SECRET=your_super_secure_jwt_secret_key_here
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

# Email Configuration (SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# File Upload Configuration
MAX_FILE_SIZE=10485760
ALLOWED_FILE_TYPES=jpg,jpeg,png,gif,pdf,doc,docx,xls,xlsx,txt

# Application Configuration
NODE_ENV=production
PORT=3001
CORS_ORIGIN=http://localhost:3000

# Company Configuration
DEFAULT_COMPANY_NAME=MiB Technology
DEFAULT_ADMIN_EMAIL=admin@mib-technology.com
DEFAULT_ADMIN_PASSWORD=admin123
```

**Web (.env):**
```env
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:3001/api/v1
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Internationalization
NEXT_PUBLIC_DEFAULT_LOCALE=en
NEXT_PUBLIC_SUPPORTED_LOCALES=en,ar

# Application Configuration
NEXT_PUBLIC_APP_NAME=MiB Technology
NEXT_PUBLIC_APP_DESCRIPTION=Multi-company IT request and billing management system

# File Upload Configuration
NEXT_PUBLIC_MAX_FILE_SIZE=10485760
NEXT_PUBLIC_ALLOWED_FILE_TYPES=jpg,jpeg,png,gif,pdf,doc,docx,xls,xlsx,txt
```

**Database (.env):**
```env
# MySQL Configuration
MYSQL_ROOT_PASSWORD=root_password_here
MYSQL_DATABASE=mib_technology
MYSQL_USER=mib_user
MYSQL_PASSWORD=secure_password_here

# phpMyAdmin Configuration
PMA_HOST=mysql
PMA_PORT=3306
PMA_USER=mib_user
PMA_PASSWORD=secure_password_here
```

## Database Setup

### Option 1: Docker Setup (Recommended)

The database will be automatically set up when running the deployment script. The MySQL container includes:

- **Database**: `mib_technology`
- **User**: `mib_user` with full permissions
- **phpMyAdmin**: Web interface at `http://localhost:8080`

### Option 2: Manual MySQL Setup

If you prefer to use an existing MySQL installation:

1. **Create Database:**
```sql
CREATE DATABASE mib_technology CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'mib_user'@'%' IDENTIFIED BY 'secure_password_here';
GRANT ALL PRIVILEGES ON mib_technology.* TO 'mib_user'@'%';
FLUSH PRIVILEGES;
```

2. **Import Schema:**
```bash
mysql -u mib_user -p mib_technology < database/schema.sql
mysql -u mib_user -p mib_technology < database/seed.sql
```

3. **Update Backend .env:**
```env
DB_HOST=localhost  # or your MySQL server IP
DB_PORT=3306
```

### Database Schema Overview

The system includes the following main tables:
- **companies**: Multi-company support
- **users**: User management with roles
- **roles**: Role-based permissions
- **tickets**: IT request management
- **invoices**: Billing and invoicing
- **payments**: Payment tracking
- **attachments**: File uploads
- **notifications**: System notifications

## Application Deployment

### Development Environment

**Windows:**
```powershell
# Navigate to project directory
cd "D:\Systems\MiB Technology"

# Run development deployment
.\deploy.ps1 -Environment development -Action start

# Check status
.\deploy.ps1 -Environment development -Action status

# View logs
.\deploy.ps1 -Environment development -Action logs
```

**Linux:**
```bash
# Navigate to project directory
cd /path/to/mib-technology-system

# Make script executable
chmod +x deploy.sh

# Run development deployment
./deploy.sh development start

# Check status
./deploy.sh development status

# View logs
./deploy.sh development logs
```

### Staging Environment

**Windows:**
```powershell
# Deploy to staging
.\deploy.ps1 -Environment staging -Action start

# Run health checks
.\deploy.ps1 -Environment staging -Action health-check
```

**Linux:**
```bash
# Deploy to staging
./deploy.sh staging start

# Run health checks
./deploy.sh staging health-check
```

## Production Deployment

### Pre-Production Checklist

- [ ] All environment variables configured
- [ ] SSL certificates obtained and configured
- [ ] Database backups configured
- [ ] Monitoring and logging set up
- [ ] Security hardening completed
- [ ] Load balancer configured (if applicable)
- [ ] DNS records configured
- [ ] Firewall rules configured

### Production Deployment Steps

1. **Prepare Production Environment:**
```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Configure firewall
sudo ufw allow 22    # SSH
sudo ufw allow 80    # HTTP
sudo ufw allow 443   # HTTPS
sudo ufw enable
```

2. **Deploy Application:**
```bash
# Clone repository
git clone https://github.com/YOUR_USERNAME/mib-technology-system.git
cd mib-technology-system

# Configure production environment
cp backend/.env.example backend/.env
cp web/.env.example web/.env
cp database/.env.example database/.env
# Edit .env files with production values

# Deploy
./deploy.sh production start
```

3. **Configure SSL (Let's Encrypt):**
```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Obtain SSL certificate
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# Test auto-renewal
sudo certbot renew --dry-run
```

4. **Configure Nginx (Production):**
```nginx
# /etc/nginx/sites-available/mib-technology
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # Security headers
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains";

    # Frontend
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # API
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # File uploads
    client_max_body_size 50M;
}
```

### Production Environment Variables

**Backend Production .env:**
```env
NODE_ENV=production
PORT=3001
CORS_ORIGIN=https://yourdomain.com

# Database (use managed database service in production)
DB_HOST=your-db-host.com
DB_PORT=3306
DB_NAME=mib_technology_prod
DB_USER=mib_prod_user
DB_PASSWORD=very_secure_production_password

# JWT (use strong secrets)
JWT_SECRET=your_super_secure_production_jwt_secret_key_here
JWT_EXPIRES_IN=7d

# Email (use production SMTP service)
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=your_sendgrid_api_key

# File Storage (consider using cloud storage)
UPLOAD_PATH=/var/www/uploads
MAX_FILE_SIZE=52428800  # 50MB
```

**Web Production .env:**
```env
NEXT_PUBLIC_API_URL=https://yourdomain.com/api/v1
NEXT_PUBLIC_APP_URL=https://yourdomain.com
NEXT_PUBLIC_APP_NAME=MiB Technology
```

## Environment Configuration

### Docker Compose Services

The system includes the following services:

1. **Backend** (Node.js/Express)
   - Port: 3001
   - Health check: `/api/v1/health`

2. **Web** (Next.js)
   - Port: 3000
   - Health check: `/api/health`

3. **MySQL Database**
   - Port: 3306
   - Data persistence: `mysql_data` volume

4. **phpMyAdmin**
   - Port: 8080
   - Database management interface

5. **Nginx** (Production)
   - Port: 80/443
   - Reverse proxy and load balancer

### Service Configuration

**docker-compose.yml** includes:
- Health checks for all services
- Automatic restart policies
- Volume mounts for data persistence
- Network isolation
- Environment variable injection

## Health Checks & Monitoring

### Built-in Health Checks

**Backend Health Check:**
```bash
curl http://localhost:3001/api/v1/health
```

**Web Health Check:**
```bash
curl http://localhost:3000/api/health
```

**Database Health Check:**
```bash
docker exec mib-mysql mysqladmin ping -h localhost -u mib_user -p
```

### Monitoring Setup

**1. Application Logs:**
```bash
# View all service logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f backend
docker-compose logs -f web
docker-compose logs -f mysql
```

**2. System Monitoring:**
```bash
# Monitor resource usage
docker stats

# Monitor disk usage
df -h
du -sh /var/lib/docker/volumes/
```

**3. Database Monitoring:**
```sql
-- Check database size
SELECT 
    table_schema AS 'Database',
    ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS 'Size (MB)'
FROM information_schema.tables 
WHERE table_schema = 'mib_technology'
GROUP BY table_schema;

-- Check active connections
SHOW PROCESSLIST;

-- Check database status
SHOW STATUS LIKE 'Threads_connected';
```

### Log Management

**Configure Log Rotation:**
```bash
# Create logrotate configuration
sudo tee /etc/logrotate.d/docker-containers << EOF
/var/lib/docker/containers/*/*.log {
    rotate 7
    daily
    compress
    size=1M
    missingok
    delaycompress
    copytruncate
}
EOF
```

## Troubleshooting

### Common Issues

**1. Port Already in Use:**
```bash
# Check what's using the port
sudo netstat -tulpn | grep :3001

# Kill process using port
sudo kill -9 <PID>

# Or change port in docker-compose.yml
```

**2. Database Connection Issues:**
```bash
# Check MySQL container status
docker-compose ps mysql

# Check MySQL logs
docker-compose logs mysql

# Test database connection
docker exec -it mib-mysql mysql -u mib_user -p mib_technology
```

**3. File Permission Issues:**
```bash
# Fix upload directory permissions
sudo chown -R www-data:www-data uploads/
sudo chmod -R 755 uploads/
```

**4. Memory Issues:**
```bash
# Check available memory
free -h

# Check Docker memory usage
docker system df

# Clean up unused Docker resources
docker system prune -a
```

### Debug Mode

**Enable Debug Logging:**
```env
# Backend .env
NODE_ENV=development
DEBUG=app:*
LOG_LEVEL=debug

# Web .env
NEXT_PUBLIC_DEBUG=true
```

**View Debug Logs:**
```bash
# Backend debug logs
docker-compose logs -f backend | grep DEBUG

# Web debug logs
docker-compose logs -f web | grep debug
```

### Performance Optimization

**1. Database Optimization:**
```sql
-- Optimize tables
OPTIMIZE TABLE tickets, invoices, users, companies;

-- Check slow queries
SHOW VARIABLES LIKE 'slow_query_log';
SET GLOBAL slow_query_log = 'ON';
SET GLOBAL long_query_time = 2;
```

**2. Application Optimization:**
```bash
# Enable production optimizations
NODE_ENV=production
NEXT_TELEMETRY_DISABLED=1

# Use PM2 for process management
npm install -g pm2
pm2 start ecosystem.config.js
```

## Backup & Recovery

### Database Backup

**Automated Backup Script:**
```bash
#!/bin/bash
# backup-database.sh

BACKUP_DIR="/var/backups/mib-technology"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="mib_technology_backup_$DATE.sql"

# Create backup directory
mkdir -p $BACKUP_DIR

# Create database backup
docker exec mib-mysql mysqldump -u mib_user -p$DB_PASSWORD mib_technology > $BACKUP_DIR/$BACKUP_FILE

# Compress backup
gzip $BACKUP_DIR/$BACKUP_FILE

# Keep only last 7 days of backups
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete

echo "Backup completed: $BACKUP_DIR/$BACKUP_FILE.gz"
```

**Schedule Automated Backups:**
```bash
# Add to crontab
crontab -e

# Add this line for daily backups at 2 AM
0 2 * * * /path/to/backup-database.sh
```

### Application Backup

**Backup Script:**
```bash
#!/bin/bash
# backup-application.sh

BACKUP_DIR="/var/backups/mib-technology"
DATE=$(date +%Y%m%d_%H%M%S)
APP_DIR="/path/to/mib-technology-system"

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup application files
tar -czf $BACKUP_DIR/app_backup_$DATE.tar.gz \
    --exclude='node_modules' \
    --exclude='.git' \
    --exclude='uploads' \
    $APP_DIR

# Backup uploads separately
tar -czf $BACKUP_DIR/uploads_backup_$DATE.tar.gz $APP_DIR/uploads

echo "Application backup completed"
```

### Recovery Procedures

**Database Recovery:**
```bash
# Stop application
docker-compose down

# Restore database
gunzip -c /var/backups/mib-technology/mib_technology_backup_YYYYMMDD_HHMMSS.sql.gz | \
docker exec -i mib-mysql mysql -u mib_user -p$DB_PASSWORD mib_technology

# Start application
docker-compose up -d
```

**Application Recovery:**
```bash
# Stop application
docker-compose down

# Restore application files
cd /path/to/
tar -xzf /var/backups/mib-technology/app_backup_YYYYMMDD_HHMMSS.tar.gz

# Restore uploads
tar -xzf /var/backups/mib-technology/uploads_backup_YYYYMMDD_HHMMSS.tar.gz

# Start application
cd mib-technology-system
docker-compose up -d
```

## Security Considerations

### Production Security Checklist

- [ ] Change all default passwords
- [ ] Use strong JWT secrets
- [ ] Enable HTTPS with valid SSL certificates
- [ ] Configure proper firewall rules
- [ ] Regular security updates
- [ ] Database access restrictions
- [ ] File upload restrictions
- [ ] Rate limiting enabled
- [ ] Security headers configured
- [ ] Regular security audits

### Security Hardening

**1. System Hardening:**
```bash
# Disable root login
sudo sed -i 's/PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config

# Configure fail2ban
sudo apt install fail2ban
sudo systemctl enable fail2ban
```

**2. Docker Security:**
```bash
# Run containers as non-root user
USER node
WORKDIR /app

# Use specific image versions
FROM node:18-alpine

# Scan images for vulnerabilities
docker scan mib-technology/backend:latest
```

**3. Application Security:**
```env
# Use secure session configuration
SESSION_SECRET=very_long_random_string_here
SECURE_COOKIES=true
SAME_SITE_COOKIES=strict

# Enable security middleware
HELMET_ENABLED=true
RATE_LIMIT_ENABLED=true
```

## Maintenance

### Regular Maintenance Tasks

**Daily:**
- Monitor application logs
- Check system resources
- Verify backup completion

**Weekly:**
- Update system packages
- Review security logs
- Clean up old log files
- Check disk space

**Monthly:**
- Update Docker images
- Review and rotate secrets
- Performance optimization
- Security audit

### Update Procedures

**Application Updates:**
```bash
# Pull latest changes
git pull origin main

# Rebuild and restart services
docker-compose build --no-cache
docker-compose up -d

# Run database migrations if needed
docker-compose exec backend npm run migrate
```

**System Updates:**
```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Update Docker
sudo apt install docker-ce docker-ce-cli containerd.io

# Restart services
docker-compose restart
```

## Support & Documentation

### Additional Resources

- **API Documentation**: `/docs/api.md`
- **Database Schema**: `/database/README-Database.md`
- **Development Guide**: `/README.md`
- **Postman Collection**: `/docs/mib-technology-api.postman_collection.json`

### Getting Help

**Community Support:**
- GitHub Issues: [Repository Issues](https://github.com/YOUR_USERNAME/mib-technology-system/issues)
- Documentation: [Wiki](https://github.com/YOUR_USERNAME/mib-technology-system/wiki)
- Repository: [GitHub Repository](https://github.com/YOUR_USERNAME/mib-technology-system)

**Commercial Support:**
- Email: support@mib-technology.com
- Phone: +1-XXX-XXX-XXXX

### Contributing

Please read our [Contributing Guidelines](CONTRIBUTING.md) before submitting pull requests or reporting issues.

---

**Last Updated**: January 2024  
**Version**: 1.0.0  
**Maintainer**: MiB Technology Team