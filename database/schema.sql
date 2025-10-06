-- MiB Technology System Database Schema
-- Multi-Company IT Request and Billing Management System

SET FOREIGN_KEY_CHECKS = 0;
DROP DATABASE IF EXISTS mib_technology_system;
CREATE DATABASE mib_technology_system CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mib_technology_system;

-- =============================================
-- COMPANIES TABLE
-- =============================================
CREATE TABLE companies (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    name_ar VARCHAR(255),
    slug VARCHAR(100) UNIQUE NOT NULL,
    logo_url VARCHAR(500),
    primary_color VARCHAR(7) DEFAULT '#1976d2',
    secondary_color VARCHAR(7) DEFAULT '#dc004e',
    address TEXT,
    address_ar TEXT,
    phone VARCHAR(20),
    email VARCHAR(255),
    website VARCHAR(255),
    tax_number VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    settings JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_companies_slug (slug),
    INDEX idx_companies_active (is_active)
);

-- =============================================
-- ROLES TABLE
-- =============================================
CREATE TABLE roles (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL,
    name_ar VARCHAR(50),
    description TEXT,
    description_ar TEXT,
    permissions JSON,
    is_system_role BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_role_name (name)
);

-- =============================================
-- USERS TABLE
-- =============================================
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT,
    role_id INT NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    first_name_ar VARCHAR(100),
    last_name_ar VARCHAR(100),
    phone VARCHAR(20),
    avatar_url VARCHAR(500),
    language ENUM('en', 'ar') DEFAULT 'en',
    timezone VARCHAR(50) DEFAULT 'UTC',
    is_active BOOLEAN DEFAULT TRUE,
    email_verified_at TIMESTAMP NULL,
    last_login_at TIMESTAMP NULL,
    fcm_token VARCHAR(255),
    preferences JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT,
    INDEX idx_users_company (company_id),
    INDEX idx_users_role (role_id),
    INDEX idx_users_email (email),
    INDEX idx_users_active (is_active)
);

-- =============================================
-- TICKETS TABLE
-- =============================================
CREATE TABLE tickets (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT NOT NULL,
    client_id INT NOT NULL,
    technician_id INT NULL,
    assigned_by INT NULL,
    ticket_number VARCHAR(20) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    title_ar VARCHAR(255),
    description TEXT NOT NULL,
    description_ar TEXT,
    priority ENUM('low', 'medium', 'high', 'urgent') DEFAULT 'medium',
    status ENUM('open', 'in_progress', 'on_hold', 'resolved', 'closed') DEFAULT 'open',
    category VARCHAR(100),
    estimated_hours DECIMAL(5,2),
    actual_hours DECIMAL(5,2),
    due_date TIMESTAMP NULL,
    resolved_at TIMESTAMP NULL,
    closed_at TIMESTAMP NULL,
    client_rating TINYINT CHECK (client_rating >= 1 AND client_rating <= 5),
    client_feedback TEXT,
    internal_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (technician_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_tickets_company (company_id),
    INDEX idx_tickets_client (client_id),
    INDEX idx_tickets_technician (technician_id),
    INDEX idx_tickets_status (status),
    INDEX idx_tickets_priority (priority),
    INDEX idx_tickets_number (ticket_number),
    INDEX idx_tickets_created (created_at)
);

-- =============================================
-- TICKET UPDATES TABLE
-- =============================================
CREATE TABLE ticket_updates (
    id INT PRIMARY KEY AUTO_INCREMENT,
    ticket_id INT NOT NULL,
    user_id INT NOT NULL,
    update_type ENUM('status_change', 'assignment', 'comment', 'attachment', 'time_log') NOT NULL,
    old_value VARCHAR(255),
    new_value VARCHAR(255),
    comment TEXT,
    comment_ar TEXT,
    is_internal BOOLEAN DEFAULT FALSE,
    time_spent DECIMAL(5,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_ticket_updates_ticket (ticket_id),
    INDEX idx_ticket_updates_user (user_id),
    INDEX idx_ticket_updates_type (update_type),
    INDEX idx_ticket_updates_created (created_at)
);

-- =============================================
-- ATTACHMENTS TABLE
-- =============================================
CREATE TABLE attachments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    ticket_id INT,
    ticket_update_id INT,
    invoice_id INT,
    uploaded_by INT NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size INT NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    is_image BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE,
    FOREIGN KEY (ticket_update_id) REFERENCES ticket_updates(id) ON DELETE CASCADE,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_attachments_ticket (ticket_id),
    INDEX idx_attachments_update (ticket_update_id),
    INDEX idx_attachments_invoice (invoice_id),
    INDEX idx_attachments_uploader (uploaded_by)
);

-- =============================================
-- CLIENT BALANCES TABLE
-- =============================================
CREATE TABLE client_balances (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT NOT NULL,
    client_id INT NOT NULL,
    balance DECIMAL(10,2) DEFAULT 0.00,
    credit_limit DECIMAL(10,2) DEFAULT 0.00,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_client_balance (company_id, client_id),
    INDEX idx_client_balances_company (company_id),
    INDEX idx_client_balances_client (client_id)
);

-- =============================================
-- INVOICES TABLE
-- =============================================
CREATE TABLE invoices (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT NOT NULL,
    client_id INT NOT NULL,
    ticket_id INT NULL,
    created_by INT NOT NULL,
    invoice_number VARCHAR(50) UNIQUE NOT NULL,
    title VARCHAR(255) NOT NULL,
    title_ar VARCHAR(255),
    description TEXT,
    description_ar TEXT,
    subtotal DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    tax_rate DECIMAL(5,2) DEFAULT 0.00,
    tax_amount DECIMAL(10,2) DEFAULT 0.00,
    discount_amount DECIMAL(10,2) DEFAULT 0.00,
    total_amount DECIMAL(10,2) NOT NULL,
    paid_amount DECIMAL(10,2) DEFAULT 0.00,
    status ENUM('draft', 'sent', 'paid', 'partially_paid', 'overdue', 'cancelled') DEFAULT 'draft',
    due_date DATE,
    issued_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    paid_at TIMESTAMP NULL,
    notes TEXT,
    terms_conditions TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,
    INDEX idx_invoices_company (company_id),
    INDEX idx_invoices_client (client_id),
    INDEX idx_invoices_ticket (ticket_id),
    INDEX idx_invoices_number (invoice_number),
    INDEX idx_invoices_status (status),
    INDEX idx_invoices_due_date (due_date)
);

-- =============================================
-- INVOICE ITEMS TABLE
-- =============================================
CREATE TABLE invoice_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    invoice_id INT NOT NULL,
    description VARCHAR(255) NOT NULL,
    description_ar VARCHAR(255),
    quantity DECIMAL(8,2) DEFAULT 1.00,
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) NOT NULL,
    sort_order INT DEFAULT 0,
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
    INDEX idx_invoice_items_invoice (invoice_id)
);

-- =============================================
-- CLIENT PAYMENTS TABLE
-- =============================================
CREATE TABLE client_payments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT NOT NULL,
    client_id INT NOT NULL,
    invoice_id INT NULL,
    recorded_by INT NOT NULL,
    payment_number VARCHAR(50) UNIQUE NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method ENUM('cash', 'bank_transfer', 'credit_card', 'check', 'other') NOT NULL,
    reference_number VARCHAR(100),
    payment_date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE SET NULL,
    FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE RESTRICT,
    INDEX idx_client_payments_company (company_id),
    INDEX idx_client_payments_client (client_id),
    INDEX idx_client_payments_invoice (invoice_id),
    INDEX idx_client_payments_date (payment_date),
    INDEX idx_client_payments_number (payment_number)
);

-- =============================================
-- TECHNICIAN PAYMENTS TABLE
-- =============================================
CREATE TABLE technician_payments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT NOT NULL,
    technician_id INT NOT NULL,
    ticket_id INT NULL,
    paid_by INT NOT NULL,
    payment_number VARCHAR(50) UNIQUE NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    payment_method ENUM('cash', 'bank_transfer', 'check', 'other') NOT NULL,
    reference_number VARCHAR(100),
    payment_date DATE NOT NULL,
    description TEXT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (technician_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE SET NULL,
    FOREIGN KEY (paid_by) REFERENCES users(id) ON DELETE RESTRICT,
    INDEX idx_technician_payments_company (company_id),
    INDEX idx_technician_payments_technician (technician_id),
    INDEX idx_technician_payments_ticket (ticket_id),
    INDEX idx_technician_payments_date (payment_date),
    INDEX idx_technician_payments_number (payment_number)
);

-- =============================================
-- NOTIFICATIONS TABLE
-- =============================================
CREATE TABLE notifications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT NOT NULL,
    user_id INT NOT NULL,
    type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    title_ar VARCHAR(255),
    message TEXT NOT NULL,
    message_ar TEXT,
    data JSON,
    is_read BOOLEAN DEFAULT FALSE,
    sent_at TIMESTAMP NULL,
    read_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_notifications_company (company_id),
    INDEX idx_notifications_user (user_id),
    INDEX idx_notifications_type (type),
    INDEX idx_notifications_read (is_read),
    INDEX idx_notifications_created (created_at)
);

-- =============================================
-- SETTINGS TABLE
-- =============================================
CREATE TABLE settings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT NULL,
    category VARCHAR(50) NOT NULL,
    key_name VARCHAR(100) NOT NULL,
    value TEXT,
    data_type ENUM('string', 'number', 'boolean', 'json') DEFAULT 'string',
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    UNIQUE KEY unique_setting (company_id, category, key_name),
    INDEX idx_settings_company (company_id),
    INDEX idx_settings_category (category)
);

-- =============================================
-- AUDIT LOGS TABLE
-- =============================================
CREATE TABLE audit_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT,
    user_id INT,
    action VARCHAR(100) NOT NULL,
    table_name VARCHAR(50) NOT NULL,
    record_id INT,
    old_values JSON,
    new_values JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_audit_logs_company (company_id),
    INDEX idx_audit_logs_user (user_id),
    INDEX idx_audit_logs_table (table_name),
    INDEX idx_audit_logs_action (action),
    INDEX idx_audit_logs_created (created_at)
);

-- =============================================
-- INSERT DEFAULT DATA
-- =============================================

-- Insert default roles
INSERT INTO roles (name, name_ar, description, description_ar, permissions, is_system_role) VALUES
('Super Admin', 'مدير النظام', 'Full system access across all companies', 'صلاحية كاملة على النظام وجميع الشركات', '["*"]', TRUE),
('Company Admin', 'مدير الشركة', 'Full access within company', 'صلاحية كاملة داخل الشركة', '["company.*"]', TRUE),
('Technician', 'فني', 'Access to assigned tickets and payments', 'الوصول للتذاكر المخصصة والمدفوعات', '["tickets.view", "tickets.update", "payments.view"]', TRUE),
('Client', 'عميل', 'Submit tickets and view invoices', 'إنشاء التذاكر وعرض الفواتير', '["tickets.create", "tickets.view", "invoices.view"]', TRUE);

-- Insert default company
INSERT INTO companies (name, name_ar, slug, email, phone, address, address_ar, primary_color, secondary_color) VALUES
('MiB Technology', 'تقنية MiB', 'mib-technology', 'info@mibtechnology.com', '+1234567890', '123 Tech Street, City, Country', '123 شارع التقنية، المدينة، البلد', '#1976d2', '#dc004e');

-- Insert Super Admin user
INSERT INTO users (company_id, role_id, email, password_hash, first_name, last_name, first_name_ar, last_name_ar, is_active, email_verified_at) VALUES
(1, 1, 'admin@mibtechnology.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'System', 'Administrator', 'مدير', 'النظام', TRUE, NOW());

-- Insert default settings
INSERT INTO settings (company_id, category, key_name, value, data_type) VALUES
(NULL, 'system', 'app_name', 'MiB Technology System', 'string'),
(NULL, 'system', 'app_version', '1.0.0', 'string'),
(NULL, 'system', 'maintenance_mode', 'false', 'boolean'),
(1, 'company', 'invoice_prefix', 'INV', 'string'),
(1, 'company', 'ticket_prefix', 'TKT', 'string'),
(1, 'company', 'payment_prefix', 'PAY', 'string'),
(1, 'company', 'default_tax_rate', '15', 'number'),
(1, 'notifications', 'email_enabled', 'true', 'boolean'),
(1, 'notifications', 'push_enabled', 'true', 'boolean');

SET FOREIGN_KEY_CHECKS = 1;