# Billing API Testing Guide

This guide provides comprehensive testing procedures for the MiB Technology System billing functionality.

## Prerequisites

Before testing the billing API, ensure:

1. **Database Setup**: MySQL database is running with proper schema
2. **Server Running**: Backend server is running on port 3001
3. **Authentication**: Valid JWT tokens for different user roles
4. **Test Data**: Sample clients, companies, and user accounts

## Test Environment Setup

### 1. Start the Development Environment

```bash
# Start all services
docker compose -f docker-compose.yml --env-file .env.development up -d

# Or start individual services
docker compose up -d mysql
docker compose up -d redis
```

### 2. Verify Services

```bash
# Check service status
docker compose ps

# Check logs
docker compose logs backend
docker compose logs mysql
```

### 3. Database Initialization

Ensure the following tables exist:
- `users`
- `companies` 
- `roles`
- `invoices`
- `invoice_items`
- `payments`
- `tickets`

## Authentication Setup

### 1. Get Authentication Token

```bash
# Login to get JWT token
curl -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "password123"
  }'
```

### 2. Store Token for Testing

```bash
# Export token for use in subsequent requests
export JWT_TOKEN="your_jwt_token_here"
```

## Test Cases

### 1. Invoice Management Tests

#### Test 1.1: Create Invoice

**Objective**: Verify invoice creation functionality

```bash
curl -X POST http://localhost:3001/api/v1/billing/invoices \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": 1,
    "description": "Test invoice for web development",
    "total_amount": 1500.00,
    "due_date": "2024-03-15",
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
  }'
```

**Expected Result**:
- Status: 201 Created
- Response contains invoice ID and number
- Database record created

#### Test 1.2: Get Invoices List

**Objective**: Verify invoice retrieval with pagination

```bash
# Get all invoices
curl -X GET "http://localhost:3001/api/v1/billing/invoices" \
  -H "Authorization: Bearer $JWT_TOKEN"

# Get invoices with filters
curl -X GET "http://localhost:3001/api/v1/billing/invoices?status=unpaid&page=1&limit=5" \
  -H "Authorization: Bearer $JWT_TOKEN"

# Search invoices
curl -X GET "http://localhost:3001/api/v1/billing/invoices?search=web%20development" \
  -H "Authorization: Bearer $JWT_TOKEN"
```

**Expected Result**:
- Status: 200 OK
- Paginated invoice list
- Proper filtering applied

#### Test 1.3: Get Invoice Details

**Objective**: Verify single invoice retrieval

```bash
curl -X GET "http://localhost:3001/api/v1/billing/invoices/1" \
  -H "Authorization: Bearer $JWT_TOKEN"
```

**Expected Result**:
- Status: 200 OK
- Complete invoice details including items and payments
- Client information included

#### Test 1.4: Generate Invoice PDF

**Objective**: Verify PDF generation

```bash
curl -X GET "http://localhost:3001/api/v1/billing/invoices/1/pdf" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  --output invoice_1.pdf
```

**Expected Result**:
- Status: 200 OK
- PDF file downloaded
- Proper content-type headers

### 2. Payment Management Tests

#### Test 2.1: Record Payment

**Objective**: Verify payment recording functionality

```bash
curl -X POST http://localhost:3001/api/v1/billing/payments \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": 1,
    "amount": 750.00,
    "payment_method": "bank_transfer",
    "invoice_id": 1,
    "reference_number": "TEST123456",
    "notes": "Test payment for invoice"
  }'
```

**Expected Result**:
- Status: 201 Created
- Payment record created
- Invoice status updated if fully paid

#### Test 2.2: Record Overpayment

**Objective**: Verify handling of overpayments

```bash
curl -X POST http://localhost:3001/api/v1/billing/payments \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": 1,
    "amount": 2000.00,
    "payment_method": "bank_transfer",
    "invoice_id": 1,
    "reference_number": "OVER123456"
  }'
```

**Expected Result**:
- Status: 201 Created
- Payment recorded
- Client credit balance created

### 3. Client Balance Tests

#### Test 3.1: Get Client Balance

**Objective**: Verify client balance calculation

```bash
curl -X GET "http://localhost:3001/api/v1/billing/clients/1/balance" \
  -H "Authorization: Bearer $JWT_TOKEN"
```

**Expected Result**:
- Status: 200 OK
- Accurate balance calculation
- Payment history summary

#### Test 3.2: Client Account Statement

**Objective**: Verify account statement generation

```bash
# Default period (3 months)
curl -X GET "http://localhost:3001/api/v1/billing/clients/1/statement" \
  -H "Authorization: Bearer $JWT_TOKEN"

# Custom date range
curl -X GET "http://localhost:3001/api/v1/billing/clients/1/statement?start_date=2024-01-01&end_date=2024-01-31" \
  -H "Authorization: Bearer $JWT_TOKEN"
```

**Expected Result**:
- Status: 200 OK
- Complete transaction history
- Running balance calculations

### 4. Dashboard and Reporting Tests

#### Test 4.1: Billing Dashboard

**Objective**: Verify dashboard statistics

```bash
curl -X GET "http://localhost:3001/api/v1/billing/dashboard" \
  -H "Authorization: Bearer $JWT_TOKEN"
```

**Expected Result**:
- Status: 200 OK
- Current month statistics
- Recent payments list
- Top clients data
- Monthly trends

#### Test 4.2: Revenue Reports

**Objective**: Verify revenue reporting functionality

```bash
# Monthly revenue report
curl -X GET "http://localhost:3001/api/v1/billing/reports/revenue?start_date=2024-01-01&end_date=2024-01-31&group_by=month" \
  -H "Authorization: Bearer $JWT_TOKEN"

# Daily revenue report
curl -X GET "http://localhost:3001/api/v1/billing/reports/revenue?start_date=2024-01-01&end_date=2024-01-07&group_by=day" \
  -H "Authorization: Bearer $JWT_TOKEN"

# Client-specific report
curl -X GET "http://localhost:3001/api/v1/billing/reports/revenue?start_date=2024-01-01&end_date=2024-01-31&client_id=1" \
  -H "Authorization: Bearer $JWT_TOKEN"
```

**Expected Result**:
- Status: 200 OK
- Accurate revenue calculations
- Proper grouping applied
- Filtering works correctly

### 5. Error Handling Tests

#### Test 5.1: Invalid Authentication

**Objective**: Verify authentication requirements

```bash
# No token
curl -X GET "http://localhost:3001/api/v1/billing/invoices"

# Invalid token
curl -X GET "http://localhost:3001/api/v1/billing/invoices" \
  -H "Authorization: Bearer invalid_token"
```

**Expected Result**:
- Status: 401 Unauthorized
- Proper error message

#### Test 5.2: Invalid Data

**Objective**: Verify input validation

```bash
# Missing required fields
curl -X POST http://localhost:3001/api/v1/billing/invoices \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "description": "Test invoice"
  }'

# Invalid amount
curl -X POST http://localhost:3001/api/v1/billing/payments \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "client_id": 1,
    "amount": -100.00,
    "payment_method": "cash"
  }'
```

**Expected Result**:
- Status: 400 Bad Request
- Detailed validation errors

#### Test 5.3: Resource Not Found

**Objective**: Verify 404 handling

```bash
# Non-existent invoice
curl -X GET "http://localhost:3001/api/v1/billing/invoices/99999" \
  -H "Authorization: Bearer $JWT_TOKEN"

# Non-existent client
curl -X GET "http://localhost:3001/api/v1/billing/clients/99999/balance" \
  -H "Authorization: Bearer $JWT_TOKEN"
```

**Expected Result**:
- Status: 404 Not Found
- Appropriate error message

### 6. Permission Tests

#### Test 6.1: Role-Based Access

**Objective**: Verify permission enforcement

```bash
# Test with different user roles
# Admin user (should have full access)
# Regular user (limited access)
# Client user (own data only)
```

**Test Steps**:
1. Login with different user roles
2. Attempt to access various endpoints
3. Verify appropriate access control

### 7. Performance Tests

#### Test 7.1: Large Dataset

**Objective**: Verify performance with large datasets

```bash
# Create multiple invoices
for i in {1..100}; do
  curl -X POST http://localhost:3001/api/v1/billing/invoices \
    -H "Authorization: Bearer $JWT_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
      \"client_id\": 1,
      \"description\": \"Test invoice $i\",
      \"total_amount\": 100.00,
      \"due_date\": \"2024-03-15\"
    }"
done

# Test pagination performance
curl -X GET "http://localhost:3001/api/v1/billing/invoices?page=1&limit=50" \
  -H "Authorization: Bearer $JWT_TOKEN"
```

#### Test 7.2: Concurrent Requests

**Objective**: Verify system handles concurrent requests

```bash
# Use tools like Apache Bench or wrk
ab -n 100 -c 10 -H "Authorization: Bearer $JWT_TOKEN" \
  http://localhost:3001/api/v1/billing/dashboard
```

## Automated Testing

### Jest Test Suite

Create automated tests using Jest:

```javascript
// tests/billing.test.js
describe('Billing API', () => {
  test('should create invoice', async () => {
    const response = await request(app)
      .post('/api/v1/billing/invoices')
      .set('Authorization', `Bearer ${token}`)
      .send({
        client_id: 1,
        description: 'Test invoice',
        total_amount: 100.00,
        due_date: '2024-03-15'
      });
    
    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
  });
});
```

### Postman Collection

Import the provided Postman collection for interactive testing:

1. Import `billing-api.postman_collection.json`
2. Set environment variables
3. Run collection tests

## Database Validation

### Verify Data Integrity

```sql
-- Check invoice totals
SELECT 
  i.id,
  i.total_amount,
  SUM(ii.quantity * ii.unit_price) as calculated_total
FROM invoices i
LEFT JOIN invoice_items ii ON i.id = ii.invoice_id
GROUP BY i.id
HAVING i.total_amount != calculated_total;

-- Check payment allocations
SELECT 
  i.id,
  i.total_amount,
  COALESCE(SUM(p.amount), 0) as total_paid,
  i.status
FROM invoices i
LEFT JOIN payments p ON i.id = p.invoice_id
GROUP BY i.id;

-- Check client balances
SELECT 
  c.id,
  c.name,
  COALESCE(SUM(i.total_amount), 0) as total_invoiced,
  COALESCE(SUM(p.amount), 0) as total_paid
FROM users c
LEFT JOIN invoices i ON c.id = i.client_id
LEFT JOIN payments p ON c.id = p.client_id
WHERE c.role = 'client'
GROUP BY c.id;
```

## Troubleshooting

### Common Issues

1. **Database Connection Errors**
   - Verify MySQL is running
   - Check connection credentials
   - Ensure database schema exists

2. **Authentication Failures**
   - Verify JWT token is valid
   - Check token expiration
   - Ensure proper permissions

3. **Validation Errors**
   - Check required fields
   - Verify data types
   - Ensure foreign key constraints

4. **Performance Issues**
   - Check database indexes
   - Monitor query execution times
   - Verify proper pagination

### Debug Commands

```bash
# Check server logs
docker compose logs backend

# Check database logs
docker compose logs mysql

# Monitor API requests
tail -f logs/api.log

# Check database connections
docker compose exec mysql mysql -u root -p -e "SHOW PROCESSLIST;"
```

## Test Data Cleanup

After testing, clean up test data:

```sql
-- Remove test invoices
DELETE FROM invoice_items WHERE invoice_id IN (
  SELECT id FROM invoices WHERE description LIKE 'Test%'
);
DELETE FROM payments WHERE invoice_id IN (
  SELECT id FROM invoices WHERE description LIKE 'Test%'
);
DELETE FROM invoices WHERE description LIKE 'Test%';

-- Reset auto-increment
ALTER TABLE invoices AUTO_INCREMENT = 1;
ALTER TABLE payments AUTO_INCREMENT = 1;
```

## Reporting Test Results

Document test results including:

1. **Test Coverage**: Percentage of endpoints tested
2. **Pass/Fail Status**: For each test case
3. **Performance Metrics**: Response times, throughput
4. **Issues Found**: Bugs or improvements needed
5. **Recommendations**: Optimization suggestions

---

**Last Updated**: January 2024  
**Version**: 1.0.0