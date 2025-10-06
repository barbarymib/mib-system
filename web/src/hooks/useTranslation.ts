import { useRouter } from 'next/router';
import { useCallback } from 'react';

// Translation keys and their values
const translations = {
  en: {
    // Common
    loading: 'Loading...',
    error: 'Error',
    success: 'Success',
    cancel: 'Cancel',
    save: 'Save',
    delete: 'Delete',
    edit: 'Edit',
    add: 'Add',
    search: 'Search',
    filter: 'Filter',
    
    // Navigation
    dashboard: 'Dashboard',
    tickets: 'Tickets',
    invoices: 'Invoices',
    companies: 'Companies',
    users: 'Users',
    reports: 'Reports',
    settings: 'Settings',
    notifications: 'Notifications',
    
    // Auth
    login: 'Login',
    logout: 'Logout',
    email: 'Email',
    password: 'Password',
    
    // Dashboard
    welcome: 'Welcome to MiB Technology',
    totalTickets: 'Total Tickets',
    openTickets: 'Open Tickets',
    totalInvoices: 'Total Invoices',
    pendingPayments: 'Pending Payments',
    
    // Notifications
    newNotification: 'New Notification',
    markAsRead: 'Mark as Read',
    markAllAsRead: 'Mark All as Read',
    noNotifications: 'No notifications',
    
    // Billing
    billing: 'Billing',
    invoice: 'Invoice',
    invoices: 'Invoices',
    newInvoice: 'New Invoice',
    createInvoice: 'Create Invoice',
    editInvoice: 'Edit Invoice',
    viewInvoice: 'View Invoice',
    deleteInvoice: 'Delete Invoice',
    sendInvoice: 'Send Invoice',
    markAsPaid: 'Mark as Paid',
    client: 'Client',
    clients: 'Clients',
    amount: 'Amount',
    dueDate: 'Due Date',
    issueDate: 'Issue Date',
    paidDate: 'Paid Date',
    status: 'Status',
    draft: 'Draft',
    sent: 'Sent',
    paid: 'Paid',
    overdue: 'Overdue',
    cancelled: 'Cancelled',
    subtotal: 'Subtotal',
    discount: 'Discount',
    tax: 'Tax',
    total: 'Total',
    outstanding: 'Outstanding',
    balance: 'Balance',
    payment: 'Payment',
    payments: 'Payments',
    revenue: 'Revenue',
    description: 'Description',
    quantity: 'Quantity',
    rate: 'Rate',
    notes: 'Notes',
    terms: 'Terms & Conditions',
  },
  ar: {
    // Common
    loading: 'جاري التحميل...',
    error: 'خطأ',
    success: 'نجح',
    cancel: 'إلغاء',
    save: 'حفظ',
    delete: 'حذف',
    edit: 'تعديل',
    add: 'إضافة',
    search: 'بحث',
    filter: 'تصفية',
    
    // Navigation
    dashboard: 'لوحة التحكم',
    tickets: 'التذاكر',
    invoices: 'الفواتير',
    companies: 'الشركات',
    users: 'المستخدمون',
    reports: 'التقارير',
    settings: 'الإعدادات',
    notifications: 'الإشعارات',
    
    // Auth
    login: 'تسجيل الدخول',
    logout: 'تسجيل الخروج',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    
    // Dashboard
    welcome: 'مرحباً بك في تقنية MiB',
    totalTickets: 'إجمالي التذاكر',
    openTickets: 'التذاكر المفتوحة',
    totalInvoices: 'إجمالي الفواتير',
    pendingPayments: 'المدفوعات المعلقة',
    
    // Notifications
    newNotification: 'إشعار جديد',
    markAsRead: 'تحديد كمقروء',
    markAllAsRead: 'تحديد الكل كمقروء',
    noNotifications: 'لا توجد إشعارات',
    
    // Billing
    billing: 'الفوترة',
    invoice: 'فاتورة',
    invoices: 'الفواتير',
    newInvoice: 'فاتورة جديدة',
    createInvoice: 'إنشاء فاتورة',
    editInvoice: 'تعديل الفاتورة',
    viewInvoice: 'عرض الفاتورة',
    deleteInvoice: 'حذف الفاتورة',
    sendInvoice: 'إرسال الفاتورة',
    markAsPaid: 'تحديد كمدفوعة',
    client: 'العميل',
    clients: 'العملاء',
    amount: 'المبلغ',
    dueDate: 'تاريخ الاستحقاق',
    issueDate: 'تاريخ الإصدار',
    paidDate: 'تاريخ الدفع',
    status: 'الحالة',
    draft: 'مسودة',
    sent: 'مرسلة',
    paid: 'مدفوعة',
    overdue: 'متأخرة',
    cancelled: 'ملغية',
    subtotal: 'المجموع الفرعي',
    discount: 'الخصم',
    tax: 'الضريبة',
    total: 'الإجمالي',
    outstanding: 'المستحق',
    balance: 'الرصيد',
    payment: 'دفعة',
    payments: 'المدفوعات',
    revenue: 'الإيرادات',
    description: 'الوصف',
    quantity: 'الكمية',
    rate: 'السعر',
    notes: 'ملاحظات',
    terms: 'الشروط والأحكام',
  },
};

export const useTranslation = () => {
  const router = useRouter();
  const { locale = 'en' } = router;

  const t = useCallback(
    (key: string, fallback?: string): string => {
      const currentTranslations = translations[locale as keyof typeof translations] || translations.en;
      return currentTranslations[key as keyof typeof currentTranslations] || fallback || key;
    },
    [locale]
  );

  const changeLanguage = useCallback(
    (newLocale: string) => {
      router.push(router.pathname, router.asPath, { locale: newLocale });
    },
    [router]
  );

  return {
    t,
    locale,
    changeLanguage,
    isRTL: locale === 'ar',
  };
};

export default useTranslation;