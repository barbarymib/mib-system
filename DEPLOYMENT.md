# MiB Technology System - Deployment Guide

This guide covers the deployment of the MiB Technology System using Docker, Docker Compose, and NGINX.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Docker Deployment](#docker-deployment)
4. [Production Deployment](#production-deployment)
5. [Monitoring and Maintenance](#monitoring-and-maintenance)
6. [Troubleshooting](#troubleshooting)
7. [Security Considerations](#security-considerations)

## Prerequisites

### System Requirements

- **Operating System**: Linux (Ubuntu 20.04+ recommended), macOS, or Windows 10/11
- **RAM**: Minimum 4GB, Recommended 8GB+
- **Storage**: Minimum 20GB free space
- **CPU**: 2+ cores recommended

### Software Requirements

- **Docker**: Version 20.10+
- **Docker Compose**: Version 2.0+
- **Git**: For cloning the repository
- **SSL Certificate**: For production HTTPS (optional)

### Installation

#### Ubuntu/Debian
```bash
# Update package index
sudo apt update

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo apt install docker-compose-plugin

# Add user to docker group
sudo usermod -aG docker $USER
```

#### Windows
1. Install [Docker Desktop for Windows](https://docs.docker.com/desktop/windows/install/)
2. Enable WSL 2 backend
3. Restart your computer

#### macOS
1. Install [Docker Desktop for Mac](https://docs.docker.com/desktop/mac/install/)
2. Start Docker Desktop

## Environment Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd mib-technology-system
```

### 2. Environment Configuration

Copy the appropriate environment file:

```bash
# For development
cp .env.development .env

# For staging
cp .env.staging .env

# For production
cp .env.production .env
```

### 3. Configure Environment Variables

Edit the `.env` file and update the following critical variables:

```bash
# Database Configuration
DB_PASSWORD=your_secure_database_password

# JWT Secrets (generate strong random strings)
JWT_SECRET=your_jwt_secret_minimum_32_characters_long
JWT_REFRESH_SECRET=your_jwt_refresh_secret_minimum_32_characters_long

# Email Configuration
SMTP_USER=your-email@domain.com
SMTP_PASS=your-email-password

# Redis Password
REDIS_PASSWORD=your_redis_password

# Domain Configuration (for production)
CORS_ORIGIN=https://yourdomain.com
```

### 4. Generate Secure Secrets

Use these commands to generate secure secrets:

```bash
# Generate JWT secrets
openssl rand -base64 32

# Generate session secret
openssl rand -hex 32
```

## Docker Deployment

### Quick Start

#### Development Environment

```bash
# Using deployment script (Linux/macOS)
./deploy.sh development up

# Using PowerShell (Windows)
.\deploy.ps1 development up

# Manual deployment
docker-compose up -d
```

#### Production Environment

```bash
# Using deployment script
./deploy.sh production deploy

# Manual deployment
cp .env.production .env
docker-compose build
docker-compose up -d
```

### Service Architecture

The deployment includes the following services:

- **NGINX**: Reverse proxy and load balancer (Port 80/443)
- **Web Frontend**: Next.js application (Internal: 3000)
- **Backend API**: Node.js/Express server (Internal: 3001)
- **MySQL**: Database server (Port 3306)
- **Redis**: Caching and session store (Internal: 6379)
- **PhpMyAdmin**: Database administration (Port 8080)

### Deployment Commands

```bash
# Build all images
./deploy.sh [environment] build

# Start all services
./deploy.sh [environment] up

# Stop all services
./deploy.sh [environment] down

# Restart services
./deploy.sh [environment] restart

# View logs
./deploy.sh [environment] logs

# Check service health
./deploy.sh [environment] health

# Create database backup
./deploy.sh [environment] backup

# Full deployment (backup + build + start)
./deploy.sh [environment] deploy
```

## Production Deployment

### 1. Server Setup

#### Recommended Server Specifications

- **CPU**: 4+ cores
- **RAM**: 8GB+
- **Storage**: 100GB+ SSD
- **Network**: 1Gbps connection

#### Security Hardening

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Configure firewall
sudo ufw enable
sudo ufw allow 22/tcp   # SSH
sudo ufw allow 80/tcp   # HTTP
sudo ufw allow 443/tcp  # HTTPS

# Install fail2ban
sudo apt install fail2ban
```

### 2. SSL Certificate Setup

#### Using Let's Encrypt (Recommended)

```bash
# Install Certbot
sudo apt install certbot

# Generate certificate
sudo certbot certonly --standalone -d yourdomain.com

# Update docker-compose.yml to mount certificates
# Uncomment SSL volume in nginx service:
# - ./ssl:/etc/ssl:ro
```

#### Using Custom Certificate

```bash
# Create SSL directory
mkdir ssl

# Copy your certificate files
cp your-cert.pem ssl/
cp your-key.pem ssl/

# Update NGINX configuration for SSL
```

### 3. Domain Configuration

Update your DNS records:

```
A    yourdomain.com        -> YOUR_SERVER_IP
A    www.yourdomain.com    -> YOUR_SERVER_IP
```

### 4. Production Environment Variables

```bash
# Update .env.production with your domain
CORS_ORIGIN=https://yourdomain.com
SOCKET_CORS_ORIGIN=https://yourdomain.com

# Use strong passwords
DB_PASSWORD=very_secure_database_password_here
REDIS_PASSWORD=very_secure_redis_password_here
```

### 5. Deploy to Production

```bash
# Deploy with backup
./deploy.sh production deploy

# Verify deployment
./deploy.sh production health
```

## Monitoring and Maintenance

### Health Checks

```bash
# Check all services
docker-compose ps

# Check service health
./deploy.sh [environment] health

# View service logs
docker-compose logs [service-name]
```

### Database Backup

```bash
# Manual backup
./deploy.sh production backup

# Automated backup (add to crontab)
0 2 * * * /path/to/deploy.sh production backup
```

### Log Management

```bash
# View application logs
docker-compose logs -f backend

# View NGINX logs
docker-compose logs -f nginx

# View all logs
docker-compose logs -f
```

### Performance Monitoring

```bash
# Monitor resource usage
docker stats

# Monitor disk usage
df -h
docker system df
```

### Updates and Maintenance

```bash
# Update application
git pull origin main
./deploy.sh production deploy

# Clean up unused resources
./deploy.sh production cleanup

# Update Docker images
docker-compose pull
docker-compose up -d
```

## Troubleshooting

### Common Issues

#### Services Not Starting

```bash
# Check service status
docker-compose ps

# Check logs for errors
docker-compose logs [service-name]

# Restart specific service
docker-compose restart [service-name]
```

#### Database Connection Issues

```bash
# Check MySQL service
docker-compose logs mysql

# Test database connection
docker-compose exec backend npm run test:db

# Reset database
docker-compose down
docker volume rm mib_mysql_data
docker-compose up -d
```

#### NGINX Configuration Issues

```bash
# Test NGINX configuration
docker-compose exec nginx nginx -t

# Reload NGINX configuration
docker-compose exec nginx nginx -s reload
```

#### SSL Certificate Issues

```bash
# Check certificate validity
openssl x509 -in ssl/your-cert.pem -text -noout

# Renew Let's Encrypt certificate
sudo certbot renew
docker-compose restart nginx
```

### Performance Issues

```bash
# Check resource usage
docker stats

# Optimize database
docker-compose exec mysql mysql -u root -p -e "OPTIMIZE TABLE table_name;"

# Clear Redis cache
docker-compose exec redis redis-cli FLUSHALL
```

### Log Analysis

```bash
# Search for errors in logs
docker-compose logs | grep -i error

# Monitor real-time logs
docker-compose logs -f --tail=100

# Export logs for analysis
docker-compose logs > application.log
```

## Security Considerations

### 1. Environment Variables

- Never commit `.env` files to version control
- Use strong, unique passwords for all services
- Rotate secrets regularly

### 2. Network Security

- Use HTTPS in production
- Configure proper CORS origins
- Implement rate limiting
- Use a Web Application Firewall (WAF)

### 3. Database Security

- Use strong database passwords
- Limit database access to application only
- Regular security updates
- Encrypt sensitive data

### 4. Container Security

- Use official Docker images
- Regular security updates
- Scan images for vulnerabilities
- Run containers as non-root users

### 5. Backup Security

- Encrypt database backups
- Store backups in secure locations
- Test backup restoration regularly
- Implement backup retention policies

## Support and Maintenance

### Regular Maintenance Tasks

1. **Weekly**:
   - Check service health
   - Review application logs
   - Monitor resource usage

2. **Monthly**:
   - Update Docker images
   - Security patches
   - Database optimization
   - Backup verification

3. **Quarterly**:
   - Security audit
   - Performance review
   - Disaster recovery testing
   - Documentation updates

### Getting Help

- Check the troubleshooting section
- Review application logs
- Contact system administrator
- Submit support tickets

---

For additional support or questions, please refer to the project documentation or contact the development team.