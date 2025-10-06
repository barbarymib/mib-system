const crypto = require('crypto');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const { query, queryOne } = require('../config/database');

/**
 * Generate a secure random password
 * @param {number} length - Password length (default: 12)
 * @returns {string} Generated password
 */
function generatePassword(length = 12) {
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
  let password = '';
  
  for (let i = 0; i < length; i++) {
    const randomIndex = crypto.randomInt(0, charset.length);
    password += charset[randomIndex];
  }
  
  return password;
}

/**
 * Generate unique ticket number for a company
 * @param {number} companyId - Company ID
 * @returns {Promise<string>} Generated ticket number
 */
async function generateTicketNumber(companyId) {
  try {
    // Get company prefix
    const company = await queryOne(
      'SELECT ticket_prefix FROM companies WHERE id = ?',
      [companyId]
    );
    
    const prefix = company?.ticket_prefix || 'TKT';
    
    // Get next sequence number for this company
    const result = await queryOne(`
      SELECT COALESCE(MAX(CAST(SUBSTRING(ticket_number, LENGTH(?) + 2) AS UNSIGNED)), 0) + 1 as next_number
      FROM tickets 
      WHERE company_id = ? AND ticket_number LIKE CONCAT(?, '-%')
    `, [prefix, companyId, prefix]);
    
    const nextNumber = result.next_number;
    return `${prefix}-${nextNumber.toString().padStart(6, '0')}`;
    
  } catch (error) {
    console.error('Generate ticket number error:', error);
    // Fallback to timestamp-based number
    const timestamp = Date.now().toString().slice(-6);
    return `TKT-${timestamp}`;
  }
}

/**
 * Generate unique invoice number for a company
 * @param {number} companyId - Company ID
 * @returns {Promise<string>} Generated invoice number
 */
async function generateInvoiceNumber(companyId) {
  try {
    // Get company prefix
    const company = await queryOne(
      'SELECT invoice_prefix FROM companies WHERE id = ?',
      [companyId]
    );
    
    const prefix = company?.invoice_prefix || 'INV';
    const year = new Date().getFullYear();
    
    // Get next sequence number for this company and year
    const result = await queryOne(`
      SELECT COALESCE(MAX(CAST(SUBSTRING(invoice_number, LENGTH(?) + 6) AS UNSIGNED)), 0) + 1 as next_number
      FROM invoices 
      WHERE company_id = ? AND invoice_number LIKE CONCAT(?, '-', ?, '-%')
    `, [prefix, companyId, prefix, year]);
    
    const nextNumber = result.next_number;
    return `${prefix}-${year}-${nextNumber.toString().padStart(4, '0')}`;
    
  } catch (error) {
    console.error('Generate invoice number error:', error);
    // Fallback to timestamp-based number
    const timestamp = Date.now().toString().slice(-6);
    const year = new Date().getFullYear();
    return `INV-${year}-${timestamp}`;
  }
}

/**
 * Generate PDF for invoice
 * @param {Object} data - Invoice data
 * @param {Object} data.invoice - Invoice details
 * @param {Array} data.items - Invoice items
 * @returns {Promise<Buffer>} PDF buffer
 */
async function generateInvoicePDF({ invoice, items = [] }) {
  try {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595, 842]); // A4 size
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    
    const { width, height } = page.getSize();
    let yPosition = height - 50;
    
    // Header
    page.drawText('INVOICE', {
      x: 50,
      y: yPosition,
      size: 24,
      font: boldFont,
      color: rgb(0.2, 0.2, 0.2)
    });
    
    page.drawText(`#${invoice.invoice_number}`, {
      x: width - 200,
      y: yPosition,
      size: 16,
      font: boldFont,
      color: rgb(0.2, 0.2, 0.2)
    });
    
    yPosition -= 40;
    
    // Company Info
    page.drawText(invoice.company_name, {
      x: 50,
      y: yPosition,
      size: 14,
      font: boldFont
    });
    
    yPosition -= 20;
    
    if (invoice.company_address) {
      page.drawText(invoice.company_address, {
        x: 50,
        y: yPosition,
        size: 10,
        font: font
      });
      yPosition -= 15;
    }
    
    if (invoice.company_phone) {
      page.drawText(`Phone: ${invoice.company_phone}`, {
        x: 50,
        y: yPosition,
        size: 10,
        font: font
      });
      yPosition -= 15;
    }
    
    if (invoice.company_email) {
      page.drawText(`Email: ${invoice.company_email}`, {
        x: 50,
        y: yPosition,
        size: 10,
        font: font
      });
      yPosition -= 30;
    }
    
    // Invoice Details
    const invoiceDate = new Date(invoice.invoice_date).toLocaleDateString();
    const dueDate = invoice.due_date ? new Date(invoice.due_date).toLocaleDateString() : 'N/A';
    
    page.drawText('Invoice Date:', {
      x: width - 200,
      y: yPosition,
      size: 10,
      font: boldFont
    });
    
    page.drawText(invoiceDate, {
      x: width - 100,
      y: yPosition,
      size: 10,
      font: font
    });
    
    yPosition -= 15;
    
    page.drawText('Due Date:', {
      x: width - 200,
      y: yPosition,
      size: 10,
      font: boldFont
    });
    
    page.drawText(dueDate, {
      x: width - 100,
      y: yPosition,
      size: 10,
      font: font
    });
    
    yPosition -= 30;
    
    // Client Info
    page.drawText('Bill To:', {
      x: 50,
      y: yPosition,
      size: 12,
      font: boldFont
    });
    
    yPosition -= 20;
    
    const clientName = `${invoice.client_first_name} ${invoice.client_last_name}`;
    page.drawText(clientName, {
      x: 50,
      y: yPosition,
      size: 11,
      font: font
    });
    
    yPosition -= 15;
    
    if (invoice.client_email) {
      page.drawText(invoice.client_email, {
        x: 50,
        y: yPosition,
        size: 10,
        font: font
      });
      yPosition -= 15;
    }
    
    if (invoice.client_phone) {
      page.drawText(invoice.client_phone, {
        x: 50,
        y: yPosition,
        size: 10,
        font: font
      });
      yPosition -= 15;
    }
    
    if (invoice.client_address) {
      page.drawText(invoice.client_address, {
        x: 50,
        y: yPosition,
        size: 10,
        font: font
      });
      yPosition -= 15;
    }
    
    yPosition -= 30;
    
    // Description
    page.drawText('Description:', {
      x: 50,
      y: yPosition,
      size: 12,
      font: boldFont
    });
    
    yPosition -= 20;
    
    page.drawText(invoice.description, {
      x: 50,
      y: yPosition,
      size: 10,
      font: font
    });
    
    yPosition -= 30;
    
    // Items table (if items exist)
    if (items.length > 0) {
      // Table header
      page.drawText('Description', {
        x: 50,
        y: yPosition,
        size: 10,
        font: boldFont
      });
      
      page.drawText('Qty', {
        x: 300,
        y: yPosition,
        size: 10,
        font: boldFont
      });
      
      page.drawText('Unit Price', {
        x: 350,
        y: yPosition,
        size: 10,
        font: boldFont
      });
      
      page.drawText('Total', {
        x: 450,
        y: yPosition,
        size: 10,
        font: boldFont
      });
      
      yPosition -= 20;
      
      // Draw line
      page.drawLine({
        start: { x: 50, y: yPosition },
        end: { x: width - 50, y: yPosition },
        thickness: 1,
        color: rgb(0.8, 0.8, 0.8)
      });
      
      yPosition -= 15;
      
      // Table rows
      items.forEach(item => {
        page.drawText(item.description.substring(0, 40), {
          x: 50,
          y: yPosition,
          size: 9,
          font: font
        });
        
        page.drawText(item.quantity.toString(), {
          x: 300,
          y: yPosition,
          size: 9,
          font: font
        });
        
        page.drawText(`$${item.unit_price.toFixed(2)}`, {
          x: 350,
          y: yPosition,
          size: 9,
          font: font
        });
        
        page.drawText(`$${item.total_price.toFixed(2)}`, {
          x: 450,
          y: yPosition,
          size: 9,
          font: font
        });
        
        yPosition -= 15;
      });
      
      yPosition -= 10;
    }
    
    // Total
    page.drawLine({
      start: { x: 350, y: yPosition },
      end: { x: width - 50, y: yPosition },
      thickness: 1,
      color: rgb(0.8, 0.8, 0.8)
    });
    
    yPosition -= 20;
    
    page.drawText('Total Amount:', {
      x: 350,
      y: yPosition,
      size: 12,
      font: boldFont
    });
    
    page.drawText(`$${invoice.total_amount.toFixed(2)}`, {
      x: 450,
      y: yPosition,
      size: 12,
      font: boldFont
    });
    
    // Footer
    yPosition = 100;
    page.drawText('Thank you for your business!', {
      x: 50,
      y: yPosition,
      size: 10,
      font: font,
      color: rgb(0.5, 0.5, 0.5)
    });
    
    const pdfBytes = await pdfDoc.save();
    return Buffer.from(pdfBytes);
    
  } catch (error) {
    console.error('Generate PDF error:', error);
    throw new Error('Failed to generate PDF');
  }
}

/**
 * Validate file upload
 * @param {Object} file - Uploaded file object
 * @param {Array} allowedTypes - Allowed MIME types
 * @param {number} maxSize - Maximum file size in bytes
 * @returns {Object} Validation result
 */
function validateFileUpload(file, allowedTypes = [], maxSize = 10 * 1024 * 1024) {
  const errors = [];
  
  if (!file) {
    errors.push('No file provided');
    return { valid: false, errors };
  }
  
  // Check file size
  if (file.size > maxSize) {
    errors.push(`File size exceeds ${maxSize / (1024 * 1024)}MB limit`);
  }
  
  // Check file type
  if (allowedTypes.length > 0 && !allowedTypes.includes(file.mimetype)) {
    errors.push(`File type ${file.mimetype} not allowed`);
  }
  
  // Check for malicious file extensions
  const dangerousExtensions = ['.exe', '.bat', '.cmd', '.scr', '.pif', '.com'];
  const fileExtension = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
  
  if (dangerousExtensions.includes(fileExtension)) {
    errors.push('File type not allowed for security reasons');
  }
  
  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Generate secure filename
 * @param {string} originalName - Original filename
 * @returns {string} Secure filename
 */
function generateSecureFilename(originalName) {
  const timestamp = Date.now();
  const randomString = crypto.randomBytes(8).toString('hex');
  const extension = originalName.substring(originalName.lastIndexOf('.'));
  
  return `${timestamp}_${randomString}${extension}`;
}

/**
 * Format currency amount
 * @param {number} amount - Amount to format
 * @param {string} currency - Currency code (default: USD)
 * @param {string} locale - Locale for formatting (default: en-US)
 * @returns {string} Formatted currency string
 */
function formatCurrency(amount, currency = 'USD', locale = 'en-US') {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currency
  }).format(amount);
}

/**
 * Calculate pagination metadata
 * @param {number} total - Total number of records
 * @param {number} page - Current page number
 * @param {number} limit - Records per page
 * @returns {Object} Pagination metadata
 */
function calculatePagination(total, page, limit) {
  const totalPages = Math.ceil(total / limit);
  const hasNext = page < totalPages;
  const hasPrev = page > 1;
  
  return {
    total,
    page,
    limit,
    totalPages,
    hasNext,
    hasPrev,
    nextPage: hasNext ? page + 1 : null,
    prevPage: hasPrev ? page - 1 : null
  };
}

/**
 * Sanitize user input
 * @param {string} input - Input string to sanitize
 * @returns {string} Sanitized string
 */
function sanitizeInput(input) {
  if (typeof input !== 'string') return input;
  
  return input
    .trim()
    .replace(/[<>]/g, '') // Remove potential HTML tags
    .substring(0, 1000); // Limit length
}

/**
 * Generate API key
 * @returns {string} Generated API key
 */
function generateApiKey() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Hash API key for storage
 * @param {string} apiKey - API key to hash
 * @returns {string} Hashed API key
 */
function hashApiKey(apiKey) {
  return crypto.createHash('sha256').update(apiKey).digest('hex');
}

/**
 * Check if date is overdue
 * @param {Date|string} date - Date to check
 * @returns {boolean} True if date is overdue
 */
function isOverdue(date) {
  if (!date) return false;
  const checkDate = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return checkDate < today;
}

/**
 * Get time difference in human readable format
 * @param {Date|string} date - Date to compare
 * @returns {string} Human readable time difference
 */
function getTimeAgo(date) {
  const now = new Date();
  const diffInSeconds = Math.floor((now - new Date(date)) / 1000);
  
  if (diffInSeconds < 60) return 'just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  if (diffInSeconds < 31536000) return `${Math.floor(diffInSeconds / 2592000)} months ago`;
  return `${Math.floor(diffInSeconds / 31536000)} years ago`;
}

module.exports = {
  generatePassword,
  generateTicketNumber,
  generateInvoiceNumber,
  generateInvoicePDF,
  validateFileUpload,
  generateSecureFilename,
  formatCurrency,
  calculatePagination,
  sanitizeInput,
  generateApiKey,
  hashApiKey,
  isOverdue,
  getTimeAgo
};