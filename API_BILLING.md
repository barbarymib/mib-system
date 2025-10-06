# Billing API Documentation

This document provides comprehensive documentation for the MiB Technology System billing API endpoints.

## Base URL

```
http://localhost:3001/api/v1/billing
```

## Authentication

All billing endpoints require authentication. Include the JWT token in the Authorization header:

```
Authorization: Bearer <your_jwt_token>
```

## Permissions

The following permissions are required for billing operations:

- `billing.read` - View billing information
- `billing.create` - Create invoices and payments
- `billing.update` - Update billing information
- `billing.delete` - Delete billing records

## Endpoints

### 1. Get Invoices

**GET** `/invoices`

Retrieve invoices with filtering and pagination.

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| page | integer | No | Page number (default: 1) |
| limit | integer | No | Items per page (default: 10, max: 100) |
| status | string | No | Filter by status: `paid`, `partially_paid`, `unpaid`, `overdue` |
| client_id | integer | No | Filter by client ID |
| date_from | string | No | Start date (ISO 8601 format) |
| date_to | string | No | End date (ISO 8601 format) |
| search | string | No | Search in invoice number, description, or client name |
| company_id | integer | No | Filter by company (Super Admin only) |

#### Response

```json
{
  "success": true,
  "data": {
    "invoices": [
      {
        "id": 1,
        "invoice_number": "INV-2024-001",
        "client_id": 5,
        "client_name": "John Doe",
        "description": "Web development services",
        "total_amount": 1500.00,
        "paid_amount": 750.00,
        "status": "partially_paid",
        "invoice_date": "2024-01-15",
        "due_date": "2024-02-15",
        "created_at": "2024-01-15T10:30:00Z"
      }
    ],
    "pagination": {
      "current_page": 1,
      "total_pages": 5,
      "total_items": 50,
      "items_per_page": 10
    }
  }
}
```

### 2. Get Invoice Details

**GET** `/invoices/:id`

Retrieve detailed information for a specific invoice.

#### Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | integer | Yes | Invoice ID |

#### Response

```json
{
  "success": true,
  "data": {
    "id": 1,
    "invoice_number": "INV-2024-001",
    "client_id": 5,
    "client_name": "John Doe",
    "client_email": "john@example.com",
    "description": "Web development services",
    "total_amount": 1500.00,
    "paid_amount": 750.00,
    "outstanding_amount": 750.00,
    "status": "partially_paid",
    "invoice_date": "2024-01-15",
    "due_date": "2024-02-15",
    "items": [
      {
        "description": "Frontend Development",
        "quantity": 40,
        "unit_price": 25.00,
        "total": 1000.00
      },
      {
        "description": "Backend Development",
        "quantity": 20,
        "unit_price": 25.00,
        "total": 500.00
      }
    ],
    "payments": [
      {
        "id": 1,
        "amount": 750.00,
        "payment_method": "bank_transfer",
        "payment_date": "2024-01-20",
        "reference_number": "TXN123456"
      }
    ]
  }
}
```

### 3. Create Invoice

**POST** `/invoices`

Create a new invoice.

#### Request Body

```json
{
  "client_id": 5,
  "description": "Web development services",
  "total_amount": 1500.00,
  "ticket_id": 10,
  "due_date": "2024-02-15",
  "items": [
    {
      "description": "Frontend Development",
      "quantity": 40,
      "unit_price": 25.00
    },
    {
      "description": "Backend Development", 
      "quantity": 20,
      "unit_price": 25.00
    }
  ]
}
```

#### Response

```json
{
  "success": true,
  "message": "Invoice created successfully",
  "message_ar": "تم إنشاء الفاتورة بنجاح",
  "data": {
    "id": 1,
    "invoice_number": "INV-2024-001",
    "total_amount": 1500.00,
    "status": "unpaid"
  }
}
```

### 4. Record Payment

**POST** `/payments`

Record a payment for an invoice or client.

#### Request Body

```json
{
  "client_id": 5,
  "amount": 750.00,
  "payment_method": "bank_transfer",
  "invoice_id": 1,
  "reference_number": "TXN123456",
  "notes": "Partial payment for invoice INV-2024-001"
}
```

#### Response

```json
{
  "success": true,
  "message": "Payment recorded successfully",
  "message_ar": "تم تسجيل الدفعة بنجاح",
  "data": {
    "id": 1,
    "amount": 750.00,
    "payment_method": "bank_transfer",
    "payment_date": "2024-01-20"
  }
}
```

### 5. Get Client Balance

**GET** `/clients/:id/balance`

Get the current balance for a specific client.

#### Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | integer | Yes | Client ID |

#### Response

```json
{
  "success": true,
  "data": {
    "client_id": 5,
    "client_name": "John Doe",
    "total_invoiced": 5000.00,
    "total_paid": 3500.00,
    "outstanding_balance": 1500.00,
    "last_payment_date": "2024-01-20",
    "last_payment_amount": 750.00
  }
}
```

### 6. Generate Invoice PDF

**GET** `/invoices/:id/pdf`

Generate and download a PDF version of an invoice.

#### Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | integer | Yes | Invoice ID |

#### Response

Returns a PDF file with appropriate headers for download.

### 7. Billing Dashboard

**GET** `/dashboard`

Get comprehensive billing statistics for dashboard display.

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| company_id | integer | No | Filter by company (Super Admin only) |

#### Response

```json
{
  "success": true,
  "data": {
    "current_month": {
      "paid_revenue": 15000.00,
      "partial_revenue": 2500.00,
      "outstanding_amount": 8000.00,
      "total_revenue": 17500.00,
      "paid_invoices": 12,
      "partial_invoices": 3,
      "outstanding_invoices": 8
    },
    "recent_payments": [
      {
        "id": 1,
        "amount": 750.00,
        "payment_method": "bank_transfer",
        "payment_date": "2024-01-20",
        "client_name": "John Doe",
        "invoice_number": "INV-2024-001"
      }
    ],
    "top_clients": [
      {
        "id": 5,
        "client_name": "John Doe",
        "email": "john@example.com",
        "total_paid": 3500.00,
        "total_partial": 500.00,
        "total_invoices": 5
      }
    ],
    "monthly_trend": [
      {
        "month": "2024-01",
        "revenue": 17500.00,
        "invoice_count": 23
      }
    ]
  }
}
```

### 8. Revenue Report

**GET** `/reports/revenue`

Generate detailed revenue reports with date range and grouping options.

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| start_date | string | Yes | Start date (ISO 8601 format) |
| end_date | string | Yes | End date (ISO 8601 format) |
| group_by | string | No | Grouping: `day`, `week`, `month` (default: month) |
| client_id | integer | No | Filter by specific client |
| company_id | integer | No | Filter by company (Super Admin only) |

#### Response

```json
{
  "success": true,
  "data": {
    "period": {
      "start_date": "2024-01-01",
      "end_date": "2024-01-31",
      "group_by": "month"
    },
    "revenue_data": [
      {
        "period": "2024-01",
        "paid_revenue": 15000.00,
        "partial_revenue": 2500.00,
        "outstanding_amount": 8000.00,
        "total_revenue": 17500.00,
        "paid_count": 12,
        "partial_count": 3,
        "outstanding_count": 8,
        "total_invoices": 23
      }
    ],
    "totals": {
      "paid_revenue": 15000.00,
      "partial_revenue": 2500.00,
      "outstanding_amount": 8000.00,
      "total_revenue": 17500.00,
      "paid_count": 12,
      "partial_count": 3,
      "outstanding_count": 8,
      "total_invoices": 23
    }
  }
}
```

### 9. Client Account Statement

**GET** `/clients/:id/statement`

Generate a detailed account statement for a specific client.

#### Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| id | integer | Yes | Client ID |

#### Query Parameters

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| start_date | string | No | Start date (default: 3 months ago) |
| end_date | string | No | End date (default: today) |

#### Response

```json
{
  "success": true,
  "data": {
    "client": {
      "id": 5,
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "+1234567890",
      "address": "123 Main St, City, State"
    },
    "period": {
      "start_date": "2023-11-01",
      "end_date": "2024-01-31"
    },
    "summary": {
      "total_invoiced": 5000.00,
      "total_paid": 3500.00,
      "outstanding_balance": 1500.00,
      "invoice_count": 5,
      "payment_count": 7
    },
    "transactions": [
      {
        "type": "invoice",
        "id": 1,
        "reference": "INV-2024-001",
        "date": "2024-01-15",
        "description": "Web development services",
        "amount": 1500.00,
        "payment_amount": 0,
        "status": "partially_paid",
        "running_balance": 1500.00
      },
      {
        "type": "payment",
        "id": 1,
        "reference": "TXN123456",
        "date": "2024-01-20",
        "description": "Payment for Invoice #INV-2024-001",
        "amount": 0,
        "payment_amount": 750.00,
        "status": "paid",
        "payment_method": "bank_transfer",
        "running_balance": 750.00
      }
    ]
  }
}
```

## Error Responses

All endpoints return consistent error responses:

```json
{
  "error": "Error message in English",
  "error_ar": "رسالة الخطأ بالعربية",
  "details": [
    {
      "field": "field_name",
      "message": "Validation error message"
    }
  ]
}
```

### Common HTTP Status Codes

- `200` - Success
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (invalid or missing token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found (resource doesn't exist)
- `500` - Internal Server Error

## Payment Methods

The following payment methods are supported:

- `cash` - Cash payment
- `bank_transfer` - Bank transfer
- `credit_card` - Credit card payment
- `check` - Check payment
- `other` - Other payment method

## Invoice Statuses

- `paid` - Fully paid
- `partially_paid` - Partially paid
- `unpaid` - Not paid
- `overdue` - Past due date and unpaid

## Rate Limiting

API requests are rate-limited to prevent abuse:

- **Window**: 15 minutes
- **Max Requests**: 100 per IP address
- **Headers**: Rate limit information is included in response headers

## Examples

### Create Invoice with cURL

```bash
curl -X POST http://localhost:3001/api/v1/billing/invoices \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": 5,
    "description": "Web development services",
    "total_amount": 1500.00,
    "due_date": "2024-02-15",
    "items": [
      {
        "description": "Frontend Development",
        "quantity": 40,
        "unit_price": 25.00
      }
    ]
  }'
```

### Record Payment with cURL

```bash
curl -X POST http://localhost:3001/api/v1/billing/payments \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": 5,
    "amount": 750.00,
    "payment_method": "bank_transfer",
    "invoice_id": 1,
    "reference_number": "TXN123456"
  }'
```

### Get Dashboard Data with cURL

```bash
curl -X GET "http://localhost:3001/api/v1/billing/dashboard" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Integration Notes

1. **Frontend Integration**: The billing API is designed to work seamlessly with the React frontend components in `/web/src/components/billing/`.

2. **Database Schema**: Ensure your database has the required tables: `invoices`, `invoice_items`, `payments`, `users`, `companies`, and `roles`.

3. **Permissions**: Configure user roles and permissions properly to control access to billing features.

4. **Email Notifications**: The system can send email notifications for invoice creation and payment confirmations when configured.

5. **PDF Generation**: Invoice PDFs are generated server-side and can be customized by modifying the `generateInvoicePDF` utility function.

## Support

For technical support or questions about the billing API:

1. Check the error response for detailed information
2. Verify authentication and permissions
3. Ensure all required fields are provided
4. Check the server logs for additional debugging information

---

**Last Updated**: January 2024  
**API Version**: v1.0.0