# Database Setup Guide

This guide provides multiple options to set up the MySQL database for the MiB Technology System.

## Option 1: Docker Setup (Recommended)

### Prerequisites
- Install Docker Desktop from: https://www.docker.com/products/docker-desktop/

### Steps
1. Open PowerShell in the project root directory
2. Run the following command:
   ```bash
   docker-compose up -d
   ```
3. Wait for the containers to start (this may take a few minutes on first run)
4. Access phpMyAdmin at: http://localhost:8080
   - Username: `root`
   - Password: `mib_root_password`

### Database Credentials
- Host: `localhost`
- Port: `3306`
- Database: `mib_technology_system`
- Username: `mib_user`
- Password: `mib_password`

## Option 2: Manual MySQL Installation

### Prerequisites
- Download MySQL Community Server from: https://dev.mysql.com/downloads/mysql/
- Or install via Chocolatey: `choco install mysql`

### Steps
1. Install MySQL with root password: `mib_root_password`
2. Open MySQL Command Line Client or MySQL Workbench
3. Run the schema file:
   ```sql
   source d:/Systems/MiB Technology/database/schema.sql
   ```
4. Create application user:
   ```sql
   CREATE USER 'mib_user'@'localhost' IDENTIFIED BY 'mib_password';
   GRANT ALL PRIVILEGES ON mib_technology_system.* TO 'mib_user'@'localhost';
   FLUSH PRIVILEGES;
   ```

## Option 3: XAMPP/WAMP Setup

### Prerequisites
- Install XAMPP from: https://www.apachefriends.org/
- Or install WAMP from: https://www.wampserver.com/

### Steps
1. Start Apache and MySQL services
2. Open phpMyAdmin at: http://localhost/phpmyadmin
3. Create database `mib_technology_system`
4. Import the schema file: `database/schema.sql`
5. Update `.env` file with XAMPP credentials (usually root with no password)

## Verification

After setting up the database, verify the connection by:

1. Starting the backend server:
   ```bash
   cd backend
   npm start
   ```

2. Check for successful database connection in the logs

## Default Login Credentials

After setup, you can login with:
- Email: `admin@mibtechnology.com`
- Password: `password` (default hash in schema)

**Important:** Change the default password immediately after first login!

## Troubleshooting

### Connection Issues
- Ensure MySQL service is running
- Check firewall settings for port 3306
- Verify credentials in `.env` file

### Schema Issues
- Ensure MySQL version 8.0+ for full compatibility
- Check character set is utf8mb4

### Docker Issues
- Ensure Docker Desktop is running
- Check port 3306 is not used by other services
- Run `docker-compose logs mysql` for error details