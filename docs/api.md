# MiB Technology System API Documentation

## Overview

The MiB Technology System provides a comprehensive REST API for managing IT requests, billing, and multi-company operations. This API supports bilingual content (English/Arabic) and implements role-based access control.

**Base URL:** `http://localhost:3001/api/v1`

**API Version:** v1

**Content-Type:** `application/json`

## Authentication

The API uses JWT (JSON Web Token) authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

### Authentication Endpoints

#### POST /auth/login
User login with email and password.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "company_slug": "company-name",
  "fcm_token": "optional_firebase_token"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "message_ar": "تم تسجيل الدخول بنجاح",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "role_name": "Client",
    "company": {
      "id": 1,
      "name": "Company Name",
      "logo_url": "https://example.com/logo.png"
    }
  },
  "access_token": "jwt_token_here",
  "refresh_token": "refresh_token_here",
  "expires_in": "7d"
}
```

#### POST /auth/register
User registration for clients.

**Request Body:**
```json
{
  "email": "newuser@example.com",
  "password": "password123",
  "first_name": "John",
  "last_name": "Doe",
  "first_name_ar": "جون",
  "last_name_ar": "دو",
  "phone": "+1234567890",
  "company_slug": "company-name",
  "language": "en"
}
```

#### GET /auth/me
Get current user information.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "user": {
    "id": 1,
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "role_name": "Client",
    "permissions": ["tickets.create", "tickets.read"],
    "company": {
      "id": 1,
      "name": "Company Name"
    }
  }
}
```

#### GET /auth/companies
Get list of available companies for login.

**Response:**
```json
{
  "companies": [
    {
      "id": 1,
      "name": "Company Name",
      "name_ar": "اسم الشركة",
      "logo_url": "https://example.com/logo.png",
      "primary_color": "#007bff",
      "secondary_color": "#6c757d"
    }
  ]
}
```

## Tickets Management

### GET /tickets
Get tickets with filtering and pagination.

**Headers:** `Authorization: Bearer <token>`

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10, max: 100)
- `status` (optional): open, in_progress, on_hold, resolved, closed
- `priority` (optional): low, medium, high, urgent
- `client_id` (optional): Filter by client ID
- `technician_id` (optional): Filter by technician ID
- `search` (optional): Search in title and description

**Response:**
```json
{
  "tickets": [
    {
      "id": 1,
      "ticket_number": "TKT-2024-001",
      "title": "Computer not working",
      "title_ar": "الكمبيوتر لا يعمل",
      "description": "Computer won't start",
      "status": "open",
      "priority": "high",
      "client_name": "John Doe",
      "technician_name": "Jane Smith",
      "created_at": "2024-01-15T10:30:00Z",
      "due_date": "2024-01-20T17:00:00Z"
    }
  ],
  "pagination": {
    "current_page": 1,
    "total_pages": 5,
    "total_items": 50,
    "items_per_page": 10
  }
}
```

### GET /tickets/:id
Get single ticket with details.

**Headers:** `Authorization: Bearer <token>`

**Response:**
```json
{
  "ticket": {
    "id": 1,
    "ticket_number": "TKT-2024-001",
    "title": "Computer not working",
    "description": "Computer won't start",
    "status": "open",
    "priority": "high",
    "client_id": 1,
    "technician_id": 2,
    "created_at": "2024-01-15T10:30:00Z",
    "updated_at": "2024-01-15T10:30:00Z"
  },
  "updates": [
    {
      "id": 1,
      "update_text": "Investigating the issue",
      "created_by": "Jane Smith",
      "created_at": "2024-01-15T11:00:00Z"
    }
  ],
  "attachments": [
    {
      "id": 1,
      "filename": "error_screenshot.png",
      "original_filename": "Screenshot 2024-01-15.png",
      "file_size": 1024000,
      "uploaded_by": "John Doe"
    }
  ]
}
```

### POST /tickets
Create new ticket.

**Headers:** `Authorization: Bearer <token>`

**Request Body:**
```json
{
  "title": "Computer not working",
  "title_ar": "الكمبيوتر لا يعمل",
  "description": "Computer won't start when I press the power button",
  "description_ar": "الكمبيوتر لا يبدأ عندما أضغط على زر التشغيل",
  "priority": "high",
  "category": "Hardware",
  "due_date": "2024-01-20T17:00:00Z"
}
```

**Response:**
```json
{
  "message": "Ticket created successfully",
  "message_ar": "تم إنشاء التذكرة بنجاح",
  "ticket": {
    "id": 1,
    "ticket_number": "TKT-2024-001",
    "title": "Computer not working",
    "status": "open",
    "priority": "high"
  }
}
```

## User Management

### GET /users
Get users with filtering and pagination.

**Headers:** `Authorization: Bearer <token>`
**Permissions Required:** `users.read`

**Query Parameters:**
- `page` (optional): Page number
- `limit` (optional): Items per page
- `role` (optional): Filter by role name
- `status` (optional): active, inactive
- `search` (optional): Search in name, email, phone

### GET /users/:id
Get single user details.

**Headers:** `Authorization: Bearer <token>`
**Permissions Required:** `users.read`

### POST /users
Create new user.

**Headers:** `Authorization: Bearer <token>`
**Permissions Required:** `users.create`

**Request Body:**
```json
{
  "first_name": "John",
  "last_name": "Doe",
  "first_name_ar": "جون",
  "last_name_ar": "دو",
  "email": "john.doe@example.com",
  "phone": "+1234567890",
  "role_id": 3,
  "password": "securepassword123",
  "send_welcome_email": true
}
```

### PUT /users/:id
Update user information.

**Headers:** `Authorization: Bearer <token>`
**Permissions Required:** `users.update`

### DELETE /users/:id
Delete user.

**Headers:** `Authorization: Bearer <token>`
**Permissions Required:** `users.delete`

### GET /users/roles
Get available user roles.

**Headers:** `Authorization: Bearer <token>`
**Permissions Required:** `users.read`

## Company Management

### GET /companies
Get companies list (Super Admin only).

**Headers:** `Authorization: Bearer <token>`
**Role Required:** Super Admin

**Query Parameters:**
- `page` (optional): Page number
- `limit` (optional): Items per page
- `search` (optional): Search in company name, email
- `status` (optional): active, inactive

### GET /companies/:id
Get company details.

**Headers:** `Authorization: Bearer <token>`
**Role Required:** Super Admin

### POST /companies
Create new company.

**Headers:** `Authorization: Bearer <token>`
**Role Required:** Super Admin

**Request Body:**
```json
{
  "name": "New Company",
  "name_ar": "شركة جديدة",
  "email": "contact@newcompany.com",
  "phone": "+1234567890",
  "address": "123 Business St",
  "address_ar": "123 شارع الأعمال",
  "primary_color": "#007bff",
  "secondary_color": "#6c757d",
  "admin_email": "admin@newcompany.com",
  "admin_first_name": "Admin",
  "admin_last_name": "User"
}
```

### PUT /companies/:id
Update company information.

### DELETE /companies/:id
Delete company.

### GET /companies/:id/statistics
Get company statistics.

## Billing & Invoices

### GET /billing/invoices
Get invoices with filtering.

**Headers:** `Authorization: Bearer <token>`
**Permissions Required:** `billing.read`

**Query Parameters:**
- `page`, `limit`: Pagination
- `status`: paid, partially_paid, unpaid, overdue
- `client_id`: Filter by client
- `date_from`, `date_to`: Date range filter
- `search`: Search in invoice number, description

### GET /billing/invoices/:id
Get single invoice details.

### POST /billing/invoices
Create new invoice.

**Request Body:**
```json
{
  "client_id": 1,
  "description": "IT Support Services",
  "total_amount": 500.00,
  "ticket_id": 1,
  "due_date": "2024-02-15",
  "items": [
    {
      "description": "Computer repair",
      "quantity": 1,
      "unit_price": 300.00
    },
    {
      "description": "Software installation",
      "quantity": 2,
      "unit_price": 100.00
    }
  ]
}
```

### GET /billing/invoices/:id/pdf
Download invoice as PDF.

**Headers:** `Authorization: Bearer <token>`

**Response:** PDF file download

### POST /billing/payments
Record new payment.

**Request Body:**
```json
{
  "client_id": 1,
  "amount": 500.00,
  "payment_method": "bank_transfer",
  "invoice_id": 1,
  "reference_number": "TXN123456",
  "notes": "Payment received via bank transfer"
}
```

### GET /billing/clients/:id/balance
Get client account balance.

### GET /billing/dashboard
Get billing dashboard data.

### GET /billing/reports/revenue
Get revenue reports.

**Query Parameters:**
- `start_date`, `end_date`: Date range (required)
- `group_by`: day, week, month
- `client_id`: Filter by client

### GET /billing/clients/:id/statement
Get client account statement.

## Payments

### GET /payments/client
Get client payments with filtering.

**Query Parameters:**
- `page`, `limit`: Pagination
- `client_id`: Filter by client
- `invoice_id`: Filter by invoice
- `payment_method`: cash, bank_transfer, credit_card, check, other
- `date_from`, `date_to`: Date range

## File Uploads

### POST /uploads
Upload file.

**Headers:** 
- `Authorization: Bearer <token>`
- `Content-Type: multipart/form-data`

**Form Data:**
- `file`: File to upload
- `ticket_id` (optional): Associate with ticket

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "filename": "document_abc123.pdf",
    "original_filename": "document.pdf",
    "file_size": 1024000,
    "mime_type": "application/pdf",
    "file_url": "/uploads/document_abc123.pdf"
  }
}
```

### GET /uploads/:id/info
Get file information.

### GET /uploads/:id/download
Download file.

### DELETE /uploads/:id
Delete file.

## Reports

### GET /reports/dashboard
Get dashboard analytics.

**Headers:** `Authorization: Bearer <token>`
**Permissions Required:** `view_reports`

**Response:**
```json
{
  "success": true,
  "data": {
    "tickets": {
      "total_tickets": 150,
      "open_tickets": 25,
      "in_progress_tickets": 30,
      "resolved_tickets": 95
    },
    "invoices": {
      "total_invoices": 75,
      "paid_invoices": 60,
      "pending_invoices": 15,
      "total_revenue": 50000.00
    },
    "recent_tickets": [...],
    "monthly_trends": [...]
  }
}
```

### GET /reports/tickets
Get ticket reports.

**Query Parameters:**
- `start_date`, `end_date`: Date range
- `status`, `priority`: Filters
- `technician_id`, `client_id`: User filters

### GET /reports/billing
Get billing reports.

## Error Responses

All endpoints return consistent error responses:

```json
{
  "error": "Error message in English",
  "error_ar": "رسالة الخطأ بالعربية",
  "details": ["Additional error details if validation failed"]
}
```

**Common HTTP Status Codes:**
- `200`: Success
- `201`: Created
- `400`: Bad Request (validation errors)
- `401`: Unauthorized (invalid/missing token)
- `403`: Forbidden (insufficient permissions)
- `404`: Not Found
- `500`: Internal Server Error

## Rate Limiting

The API implements rate limiting to prevent abuse:
- **General endpoints**: 100 requests per minute per IP
- **Authentication endpoints**: 10 requests per minute per IP
- **File upload endpoints**: 20 requests per minute per user

## Pagination

List endpoints support pagination with these parameters:
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 10, max: 100)

Response includes pagination metadata:
```json
{
  "pagination": {
    "current_page": 1,
    "total_pages": 5,
    "total_items": 50,
    "items_per_page": 10,
    "has_next": true,
    "has_prev": false
  }
}
```

## Internationalization

The API supports bilingual content (English/Arabic):
- Request headers can include `Accept-Language: ar` for Arabic responses
- User language preference is stored and respected
- All user-facing messages include both English and Arabic versions
- RTL (Right-to-Left) support for Arabic content

## Permissions System

The API uses a role-based permission system:

**Roles:**
- **Super Admin**: Full system access
- **Company Admin**: Company-wide access
- **Technician**: Assigned tickets and related data
- **Client**: Own tickets and invoices only

**Common Permissions:**
- `tickets.create`, `tickets.read`, `tickets.update`, `tickets.delete`
- `users.create`, `users.read`, `users.update`, `users.delete`
- `billing.create`, `billing.read`, `billing.update`, `billing.delete`
- `view_reports`, `manage_company`, `manage_settings`

## Webhooks

The system supports webhooks for real-time notifications:

**Available Events:**
- `ticket.created`
- `ticket.updated`
- `ticket.closed`
- `invoice.created`
- `payment.received`

Configure webhook URLs in company settings to receive POST requests when events occur.

## SDK and Libraries

**JavaScript/Node.js:**
```javascript
const MiBAPI = require('@mib-technology/api-client');
const client = new MiBAPI({
  baseURL: 'http://localhost:3001/api/v1',
  token: 'your_jwt_token'
});

// Get tickets
const tickets = await client.tickets.list({ status: 'open' });

// Create ticket
const newTicket = await client.tickets.create({
  title: 'New Issue',
  description: 'Description here',
  priority: 'high'
});
```

For more examples and detailed integration guides, see the [Integration Examples](./integration-examples.md) documentation.