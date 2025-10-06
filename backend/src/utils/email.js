const nodemailer = require('nodemailer');
const fs = require('fs').promises;
const path = require('path');

// Create transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  tls: {
    rejectUnauthorized: false
  }
});

/**
 * Send email
 * @param {Object} options - Email options
 * @param {string} options.to - Recipient email
 * @param {string} options.subject - Email subject
 * @param {string} options.template - Template name
 * @param {Object} options.data - Template data
 * @param {Array} options.attachments - Email attachments
 */
async function sendEmail({ to, subject, template, data = {}, attachments = [] }) {
  try {
    let html = '';
    
    if (template) {
      html = await renderTemplate(template, data);
    } else if (data.html) {
      html = data.html;
    } else {
      html = data.message || '';
    }

    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to,
      subject,
      html,
      attachments
    };

    const result = await transporter.sendMail(mailOptions);
    console.log(`Email sent to ${to}: ${result.messageId}`);
    return result;

  } catch (error) {
    console.error('Send email error:', error);
    throw error;
  }
}

/**
 * Render email template
 * @param {string} templateName - Template name
 * @param {Object} data - Template data
 * @returns {Promise<string>} Rendered HTML
 */
async function renderTemplate(templateName, data) {
  try {
    const templatePath = path.join(__dirname, '../templates/email', `${templateName}.html`);
    let template = await fs.readFile(templatePath, 'utf8');

    // Simple template replacement
    Object.keys(data).forEach(key => {
      const regex = new RegExp(`{{${key}}}`, 'g');
      template = template.replace(regex, data[key] || '');
    });

    return template;

  } catch (error) {
    console.error('Render template error:', error);
    // Return basic template if file not found
    return getBasicTemplate(data);
  }
}

/**
 * Get basic email template
 * @param {Object} data - Template data
 * @returns {string} Basic HTML template
 */
function getBasicTemplate(data) {
  return `
    <!DOCTYPE html>
    <html dir="${data.language === 'ar' ? 'rtl' : 'ltr'}" lang="${data.language || 'en'}">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${data.title || 'MiB Technology'}</title>
      <style>
        body {
          font-family: ${data.language === 'ar' ? 'Tahoma, Arial' : 'Arial, sans-serif'};
          line-height: 1.6;
          color: #333;
          max-width: 600px;
          margin: 0 auto;
          padding: 20px;
          background-color: #f4f4f4;
        }
        .container {
          background-color: white;
          padding: 30px;
          border-radius: 10px;
          box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
          text-align: center;
          border-bottom: 2px solid #2196F3;
          padding-bottom: 20px;
          margin-bottom: 30px;
        }
        .logo {
          font-size: 24px;
          font-weight: bold;
          color: #2196F3;
          margin-bottom: 10px;
        }
        .title {
          font-size: 20px;
          color: #333;
          margin-bottom: 20px;
        }
        .message {
          font-size: 16px;
          margin-bottom: 20px;
          line-height: 1.8;
        }
        .button {
          display: inline-block;
          background-color: #2196F3;
          color: white;
          padding: 12px 24px;
          text-decoration: none;
          border-radius: 5px;
          margin: 20px 0;
        }
        .footer {
          margin-top: 30px;
          padding-top: 20px;
          border-top: 1px solid #eee;
          font-size: 14px;
          color: #666;
          text-align: center;
        }
        .data-table {
          width: 100%;
          border-collapse: collapse;
          margin: 20px 0;
        }
        .data-table th,
        .data-table td {
          padding: 10px;
          border: 1px solid #ddd;
          text-align: ${data.language === 'ar' ? 'right' : 'left'};
        }
        .data-table th {
          background-color: #f8f9fa;
          font-weight: bold;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <div class="logo">MiB Technology</div>
          ${data.company_name ? `<div style="font-size: 16px; color: #666;">${data.company_name}</div>` : ''}
        </div>
        
        ${data.title ? `<h2 class="title">${data.title}</h2>` : ''}
        
        ${data.greeting ? `<p><strong>${data.greeting}</strong></p>` : ''}
        
        ${data.message ? `<div class="message">${data.message}</div>` : ''}
        
        ${data.action_url ? `<a href="${data.action_url}" class="button">${data.action_text || 'View Details'}</a>` : ''}
        
        ${data.additional_info ? `<div style="margin: 20px 0; padding: 15px; background-color: #f8f9fa; border-radius: 5px;">${data.additional_info}</div>` : ''}
        
        <div class="footer">
          <p>${data.language === 'ar' ? 'شكراً لاستخدامكم نظام MiB Technology' : 'Thank you for using MiB Technology System'}</p>
          ${data.company_contact ? `<p>${data.company_contact}</p>` : ''}
        </div>
      </div>
    </body>
    </html>
  `;
}

/**
 * Send welcome email to new user
 * @param {Object} user - User object
 * @param {string} password - Temporary password
 * @param {Object} company - Company object
 */
async function sendWelcomeEmail(user, password, company) {
  const isArabic = user.language === 'ar';
  
  const data = {
    language: user.language || 'en',
    title: isArabic ? 'مرحباً بك في نظام MiB Technology' : 'Welcome to MiB Technology System',
    greeting: isArabic 
      ? `مرحباً ${user.first_name_ar || user.first_name}`
      : `Hello ${user.first_name}`,
    message: isArabic
      ? `تم إنشاء حسابك بنجاح في نظام ${company.name_ar || company.name}. يمكنك الآن تسجيل الدخول باستخدام البيانات التالية:`
      : `Your account has been successfully created in ${company.name} system. You can now login using the following credentials:`,
    company_name: isArabic ? company.name_ar || company.name : company.name,
    additional_info: `
      <table class="data-table">
        <tr>
          <th>${isArabic ? 'البريد الإلكتروني' : 'Email'}</th>
          <td>${user.email}</td>
        </tr>
        <tr>
          <th>${isArabic ? 'كلمة المرور المؤقتة' : 'Temporary Password'}</th>
          <td><strong>${password}</strong></td>
        </tr>
      </table>
      <p style="color: #e74c3c; font-weight: bold;">
        ${isArabic 
          ? 'يرجى تغيير كلمة المرور عند أول تسجيل دخول لأسباب أمنية.'
          : 'Please change your password upon first login for security reasons.'
        }
      </p>
    `,
    action_url: process.env.WEB_APP_URL,
    action_text: isArabic ? 'تسجيل الدخول' : 'Login Now',
    company_contact: company.email || company.phone
  };

  await sendEmail({
    to: user.email,
    subject: data.title,
    template: 'welcome',
    data
  });
}

/**
 * Send ticket notification email
 * @param {Object} ticket - Ticket object
 * @param {Object} user - User object
 * @param {string} action - Action type (created, updated, assigned, etc.)
 * @param {Object} company - Company object
 */
async function sendTicketNotification(ticket, user, action, company) {
  const isArabic = user.language === 'ar';
  
  let title, message;
  
  switch (action) {
    case 'created':
      title = isArabic ? 'تم إنشاء طلب جديد' : 'New Ticket Created';
      message = isArabic
        ? `تم إنشاء طلب جديد برقم ${ticket.ticket_number}`
        : `A new ticket has been created with number ${ticket.ticket_number}`;
      break;
    case 'updated':
      title = isArabic ? 'تم تحديث الطلب' : 'Ticket Updated';
      message = isArabic
        ? `تم تحديث الطلب رقم ${ticket.ticket_number}`
        : `Ticket ${ticket.ticket_number} has been updated`;
      break;
    case 'assigned':
      title = isArabic ? 'تم تعيين طلب لك' : 'Ticket Assigned to You';
      message = isArabic
        ? `تم تعيين الطلب رقم ${ticket.ticket_number} لك`
        : `Ticket ${ticket.ticket_number} has been assigned to you`;
      break;
    default:
      title = isArabic ? 'إشعار طلب' : 'Ticket Notification';
      message = isArabic
        ? `تحديث على الطلب رقم ${ticket.ticket_number}`
        : `Update on ticket ${ticket.ticket_number}`;
  }

  const data = {
    language: user.language || 'en',
    title,
    greeting: isArabic 
      ? `مرحباً ${user.first_name_ar || user.first_name}`
      : `Hello ${user.first_name}`,
    message,
    company_name: isArabic ? company.name_ar || company.name : company.name,
    additional_info: `
      <table class="data-table">
        <tr>
          <th>${isArabic ? 'رقم الطلب' : 'Ticket Number'}</th>
          <td>${ticket.ticket_number}</td>
        </tr>
        <tr>
          <th>${isArabic ? 'العنوان' : 'Title'}</th>
          <td>${isArabic && ticket.title_ar ? ticket.title_ar : ticket.title}</td>
        </tr>
        <tr>
          <th>${isArabic ? 'الحالة' : 'Status'}</th>
          <td>${ticket.status}</td>
        </tr>
        <tr>
          <th>${isArabic ? 'الأولوية' : 'Priority'}</th>
          <td>${ticket.priority}</td>
        </tr>
      </table>
    `,
    action_url: `${process.env.WEB_APP_URL}/tickets/${ticket.id}`,
    action_text: isArabic ? 'عرض الطلب' : 'View Ticket'
  };

  await sendEmail({
    to: user.email,
    subject: title,
    template: 'ticket_notification',
    data
  });
}

/**
 * Send invoice notification email
 * @param {Object} invoice - Invoice object
 * @param {Object} user - User object
 * @param {Object} company - Company object
 */
async function sendInvoiceNotification(invoice, user, company) {
  const isArabic = user.language === 'ar';
  
  const data = {
    language: user.language || 'en',
    title: isArabic ? 'فاتورة جديدة' : 'New Invoice',
    greeting: isArabic 
      ? `مرحباً ${user.first_name_ar || user.first_name}`
      : `Hello ${user.first_name}`,
    message: isArabic
      ? `تم إصدار فاتورة جديدة برقم ${invoice.invoice_number}`
      : `A new invoice has been generated with number ${invoice.invoice_number}`,
    company_name: isArabic ? company.name_ar || company.name : company.name,
    additional_info: `
      <table class="data-table">
        <tr>
          <th>${isArabic ? 'رقم الفاتورة' : 'Invoice Number'}</th>
          <td>${invoice.invoice_number}</td>
        </tr>
        <tr>
          <th>${isArabic ? 'التاريخ' : 'Date'}</th>
          <td>${new Date(invoice.invoice_date).toLocaleDateString()}</td>
        </tr>
        <tr>
          <th>${isArabic ? 'المبلغ' : 'Amount'}</th>
          <td><strong>${invoice.total_amount} ${invoice.currency || 'USD'}</strong></td>
        </tr>
        <tr>
          <th>${isArabic ? 'تاريخ الاستحقاق' : 'Due Date'}</th>
          <td>${new Date(invoice.due_date).toLocaleDateString()}</td>
        </tr>
      </table>
    `,
    action_url: `${process.env.WEB_APP_URL}/invoices/${invoice.id}`,
    action_text: isArabic ? 'عرض الفاتورة' : 'View Invoice'
  };

  await sendEmail({
    to: user.email,
    subject: data.title,
    template: 'invoice_notification',
    data
  });
}

/**
 * Send payment confirmation email
 * @param {Object} payment - Payment object
 * @param {Object} user - User object
 * @param {Object} company - Company object
 */
async function sendPaymentConfirmation(payment, user, company) {
  const isArabic = user.language === 'ar';
  
  const data = {
    language: user.language || 'en',
    title: isArabic ? 'تأكيد استلام الدفعة' : 'Payment Confirmation',
    greeting: isArabic 
      ? `مرحباً ${user.first_name_ar || user.first_name}`
      : `Hello ${user.first_name}`,
    message: isArabic
      ? `تم استلام دفعتك بنجاح`
      : `Your payment has been received successfully`,
    company_name: isArabic ? company.name_ar || company.name : company.name,
    additional_info: `
      <table class="data-table">
        <tr>
          <th>${isArabic ? 'المبلغ المدفوع' : 'Amount Paid'}</th>
          <td><strong>${payment.amount} ${payment.currency || 'USD'}</strong></td>
        </tr>
        <tr>
          <th>${isArabic ? 'تاريخ الدفع' : 'Payment Date'}</th>
          <td>${new Date(payment.payment_date).toLocaleDateString()}</td>
        </tr>
        <tr>
          <th>${isArabic ? 'طريقة الدفع' : 'Payment Method'}</th>
          <td>${payment.payment_method}</td>
        </tr>
        ${payment.reference_number ? `
        <tr>
          <th>${isArabic ? 'رقم المرجع' : 'Reference Number'}</th>
          <td>${payment.reference_number}</td>
        </tr>
        ` : ''}
      </table>
    `,
    action_url: `${process.env.WEB_APP_URL}/payments`,
    action_text: isArabic ? 'عرض المدفوعات' : 'View Payments'
  };

  await sendEmail({
    to: user.email,
    subject: data.title,
    template: 'payment_confirmation',
    data
  });
}

/**
 * Send password reset email
 * @param {Object} user - User object
 * @param {string} resetToken - Reset token
 * @param {Object} company - Company object
 */
async function sendPasswordResetEmail(user, resetToken, company) {
  const isArabic = user.language === 'ar';
  
  const data = {
    language: user.language || 'en',
    title: isArabic ? 'إعادة تعيين كلمة المرور' : 'Password Reset',
    greeting: isArabic 
      ? `مرحباً ${user.first_name_ar || user.first_name}`
      : `Hello ${user.first_name}`,
    message: isArabic
      ? `تم طلب إعادة تعيين كلمة المرور لحسابك. انقر على الرابط أدناه لإعادة تعيين كلمة المرور:`
      : `A password reset has been requested for your account. Click the link below to reset your password:`,
    company_name: isArabic ? company.name_ar || company.name : company.name,
    additional_info: `
      <p style="color: #e74c3c; font-weight: bold;">
        ${isArabic 
          ? 'هذا الرابط صالح لمدة ساعة واحدة فقط.'
          : 'This link is valid for 1 hour only.'
        }
      </p>
      <p style="color: #666;">
        ${isArabic 
          ? 'إذا لم تطلب إعادة تعيين كلمة المرور، يرجى تجاهل هذا البريد الإلكتروني.'
          : 'If you did not request a password reset, please ignore this email.'
        }
      </p>
    `,
    action_url: `${process.env.WEB_APP_URL}/reset-password?token=${resetToken}`,
    action_text: isArabic ? 'إعادة تعيين كلمة المرور' : 'Reset Password'
  };

  await sendEmail({
    to: user.email,
    subject: data.title,
    template: 'password_reset',
    data
  });
}

/**
 * Test email configuration
 */
async function testEmailConfiguration() {
  try {
    await transporter.verify();
    console.log('Email configuration is valid');
    return true;
  } catch (error) {
    console.error('Email configuration error:', error);
    return false;
  }
}

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendTicketNotification,
  sendInvoiceNotification,
  sendPaymentConfirmation,
  sendPasswordResetEmail,
  testEmailConfiguration
};