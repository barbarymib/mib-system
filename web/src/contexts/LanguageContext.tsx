import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/router';

type Language = 'en' | 'ar';

interface LanguageContextType {
  language: Language;
  setLanguage: (language: Language) => void;
  isRTL: boolean;
  t: (key: string, params?: Record<string, string | number>) => string;
}

interface Translations {
  [key: string]: {
    [key: string]: string;
  };
}

// Translation keys and values
const translations: Translations = {
  en: {
    // Common
    'common.loading': 'Loading...',
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.view': 'View',
    'common.search': 'Search',
    'common.filter': 'Filter',
    'common.export': 'Export',
    'common.import': 'Import',
    'common.back': 'Back',
    'common.next': 'Next',
    'common.previous': 'Previous',
    'common.submit': 'Submit',
    'common.reset': 'Reset',
    'common.close': 'Close',
    'common.open': 'Open',
    'common.yes': 'Yes',
    'common.no': 'No',
    'common.ok': 'OK',
    'common.error': 'Error',
    'common.success': 'Success',
    'common.warning': 'Warning',
    'common.info': 'Information',

    // Authentication
    'auth.signIn': 'Sign In',
    'auth.signUp': 'Sign Up',
    'auth.signOut': 'Sign Out',
    'auth.email': 'Email',
    'auth.password': 'Password',
    'auth.confirmPassword': 'Confirm Password',
    'auth.companyCode': 'Company Code',
    'auth.companyName': 'Company Name',
    'auth.companyEmail': 'Company Email',
    'auth.companyPhone': 'Company Phone',
    'auth.companyAddress': 'Company Address',
    'auth.firstName': 'First Name',
    'auth.lastName': 'Last Name',
    'auth.phone': 'Phone',
    'auth.rememberMe': 'Remember Me',
    'auth.forgotPassword': 'Forgot Password?',
    'auth.noAccount': "Don't have an account?",
    'auth.haveAccount': 'Already have an account?',
    'auth.createAccount': 'Create Account',
    'auth.loginSuccess': 'Login successful',
    'auth.loginError': 'Login failed. Please check your credentials.',
    'auth.registrationSuccess': 'Registration successful. Please sign in.',
    'auth.registrationError': 'Registration failed. Please try again.',
    'auth.signInSubtitle': 'Enter your credentials to access your account',
    'auth.signUpSubtitle': 'Create a new account for your company',
    'auth.or': 'OR',
    'auth.emailPlaceholder': 'Enter your email',
    'auth.passwordPlaceholder': 'Enter your password',
    'auth.confirmPasswordPlaceholder': 'Confirm your password',
    'auth.companyCodePlaceholder': 'Enter company code',
    'auth.companyNamePlaceholder': 'Enter company name',
    'auth.companyEmailPlaceholder': 'Enter company email',
    'auth.companyPhonePlaceholder': 'Enter company phone',
    'auth.companyAddressPlaceholder': 'Enter company address',
    'auth.firstNamePlaceholder': 'Enter first name',
    'auth.lastNamePlaceholder': 'Enter last name',
    'auth.phonePlaceholder': 'Enter phone number',
    'auth.confirmRegistration': 'Confirm Registration',
    'auth.confirmRegistrationSubtitle': 'Please review your information before creating the account',
    'auth.companyInformation': 'Company Information',
    'auth.adminUser': 'Admin User',
    'auth.acceptTerms': 'I accept the',
    'auth.termsAndConditions': 'Terms and Conditions',

    // Navigation
    'nav.dashboard': 'Dashboard',
    'nav.tickets': 'Tickets',
    'nav.billing': 'Billing',
    'nav.users': 'Users',
    'nav.companies': 'Companies',
    'nav.reports': 'Reports',
    'nav.settings': 'Settings',
    'nav.profile': 'Profile',
    'nav.notifications': 'Notifications',

    // Dashboard
    'dashboard.overview': 'Overview',
    'dashboard.totalTickets': 'Total Tickets',
    'dashboard.openTickets': 'Open Tickets',
    'dashboard.resolvedTickets': 'Resolved Tickets',
    'dashboard.pendingInvoices': 'Pending Invoices',
    'dashboard.recentActivity': 'Recent Activity',
    'dashboard.quickActions': 'Quick Actions',
    'dashboard.createTicket': 'Create Ticket',
    'dashboard.viewReports': 'View Reports',

    // Tickets
    'tickets.title': 'Support Tickets',
    'tickets.create': 'Create Ticket',
    'tickets.subject': 'Subject',
    'tickets.description': 'Description',
    'tickets.priority': 'Priority',
    'tickets.status': 'Status',
    'tickets.assignee': 'Assignee',
    'tickets.category': 'Category',
    'tickets.createdAt': 'Created At',
    'tickets.updatedAt': 'Updated At',

    // Billing
    'billing.invoices': 'Invoices',
    'billing.payments': 'Payments',
    'billing.amount': 'Amount',
    'billing.dueDate': 'Due Date',
    'billing.status': 'Status',
    'billing.paid': 'Paid',
    'billing.pending': 'Pending',
    'billing.overdue': 'Overdue',

    // Settings
    'settings.general': 'General Settings',
    'settings.security': 'Security',
    'settings.notifications': 'Notification Settings',
    'settings.language': 'Language',
    'settings.theme': 'Theme',
    'settings.lightMode': 'Light Mode',
    'settings.darkMode': 'Dark Mode',
  },
  ar: {
    // Common
    'common.loading': 'جاري التحميل...',
    'common.save': 'حفظ',
    'common.cancel': 'إلغاء',
    'common.delete': 'حذف',
    'common.edit': 'تعديل',
    'common.view': 'عرض',
    'common.search': 'بحث',
    'common.filter': 'تصفية',
    'common.export': 'تصدير',
    'common.import': 'استيراد',
    'common.back': 'رجوع',
    'common.next': 'التالي',
    'common.previous': 'السابق',
    'common.submit': 'إرسال',
    'common.reset': 'إعادة تعيين',
    'common.close': 'إغلاق',
    'common.open': 'فتح',
    'common.yes': 'نعم',
    'common.no': 'لا',
    'common.ok': 'موافق',
    'common.error': 'خطأ',
    'common.success': 'نجح',
    'common.warning': 'تحذير',
    'common.info': 'معلومات',

    // Authentication
    'auth.signIn': 'تسجيل الدخول',
    'auth.signUp': 'إنشاء حساب',
    'auth.signOut': 'تسجيل الخروج',
    'auth.email': 'البريد الإلكتروني',
    'auth.password': 'كلمة المرور',
    'auth.confirmPassword': 'تأكيد كلمة المرور',
    'auth.companyCode': 'رمز الشركة',
    'auth.companyName': 'اسم الشركة',
    'auth.companyEmail': 'بريد الشركة الإلكتروني',
    'auth.companyPhone': 'هاتف الشركة',
    'auth.companyAddress': 'عنوان الشركة',
    'auth.firstName': 'الاسم الأول',
    'auth.lastName': 'اسم العائلة',
    'auth.phone': 'الهاتف',
    'auth.rememberMe': 'تذكرني',
    'auth.forgotPassword': 'نسيت كلمة المرور؟',
    'auth.noAccount': 'ليس لديك حساب؟',
    'auth.haveAccount': 'لديك حساب بالفعل؟',
    'auth.createAccount': 'إنشاء حساب',
    'auth.loginSuccess': 'تم تسجيل الدخول بنجاح',
    'auth.loginError': 'فشل تسجيل الدخول. يرجى التحقق من بياناتك.',
    'auth.registrationSuccess': 'تم التسجيل بنجاح. يرجى تسجيل الدخول.',
    'auth.registrationError': 'فشل التسجيل. يرجى المحاولة مرة أخرى.',
    'auth.signInSubtitle': 'أدخل بياناتك للوصول إلى حسابك',
    'auth.signUpSubtitle': 'إنشاء حساب جديد لشركتك',
    'auth.or': 'أو',
    'auth.emailPlaceholder': 'أدخل بريدك الإلكتروني',
    'auth.passwordPlaceholder': 'أدخل كلمة المرور',
    'auth.confirmPasswordPlaceholder': 'أكد كلمة المرور',
    'auth.companyCodePlaceholder': 'أدخل رمز الشركة',
    'auth.companyNamePlaceholder': 'أدخل اسم الشركة',
    'auth.companyEmailPlaceholder': 'أدخل بريد الشركة الإلكتروني',
    'auth.companyPhonePlaceholder': 'أدخل هاتف الشركة',
    'auth.companyAddressPlaceholder': 'أدخل عنوان الشركة',
    'auth.firstNamePlaceholder': 'أدخل الاسم الأول',
    'auth.lastNamePlaceholder': 'أدخل اسم العائلة',
    'auth.phonePlaceholder': 'أدخل رقم الهاتف',
    'auth.confirmRegistration': 'تأكيد التسجيل',
    'auth.confirmRegistrationSubtitle': 'يرجى مراجعة معلوماتك قبل إنشاء الحساب',
    'auth.companyInformation': 'معلومات الشركة',
    'auth.adminUser': 'المستخدم المدير',
    'auth.acceptTerms': 'أوافق على',
    'auth.termsAndConditions': 'الشروط والأحكام',

    // Navigation
    'nav.dashboard': 'لوحة التحكم',
    'nav.tickets': 'التذاكر',
    'nav.billing': 'الفواتير',
    'nav.users': 'المستخدمون',
    'nav.companies': 'الشركات',
    'nav.reports': 'التقارير',
    'nav.settings': 'الإعدادات',
    'nav.profile': 'الملف الشخصي',
    'nav.notifications': 'الإشعارات',

    // Dashboard
    'dashboard.overview': 'نظرة عامة',
    'dashboard.totalTickets': 'إجمالي التذاكر',
    'dashboard.openTickets': 'التذاكر المفتوحة',
    'dashboard.resolvedTickets': 'التذاكر المحلولة',
    'dashboard.pendingInvoices': 'الفواتير المعلقة',
    'dashboard.recentActivity': 'النشاط الأخير',
    'dashboard.quickActions': 'إجراءات سريعة',
    'dashboard.createTicket': 'إنشاء تذكرة',
    'dashboard.viewReports': 'عرض التقارير',

    // Tickets
    'tickets.title': 'تذاكر الدعم',
    'tickets.create': 'إنشاء تذكرة',
    'tickets.subject': 'الموضوع',
    'tickets.description': 'الوصف',
    'tickets.priority': 'الأولوية',
    'tickets.status': 'الحالة',
    'tickets.assignee': 'المكلف',
    'tickets.category': 'الفئة',
    'tickets.createdAt': 'تاريخ الإنشاء',
    'tickets.updatedAt': 'تاريخ التحديث',

    // Billing
    'billing.invoices': 'الفواتير',
    'billing.payments': 'المدفوعات',
    'billing.amount': 'المبلغ',
    'billing.dueDate': 'تاريخ الاستحقاق',
    'billing.status': 'الحالة',
    'billing.paid': 'مدفوع',
    'billing.pending': 'معلق',
    'billing.overdue': 'متأخر',

    // Settings
    'settings.general': 'الإعدادات العامة',
    'settings.security': 'الأمان',
    'settings.notifications': 'إعدادات الإشعارات',
    'settings.language': 'اللغة',
    'settings.theme': 'المظهر',
    'settings.lightMode': 'المظهر الفاتح',
    'settings.darkMode': 'المظهر الداكن',
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

interface LanguageProviderProps {
  children: ReactNode;
}

export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>('en');
  const router = useRouter();

  useEffect(() => {
    // Get language from localStorage or router locale
    const savedLanguage = localStorage.getItem('language') as Language;
    const routerLocale = router.locale as Language;
    
    if (savedLanguage && ['en', 'ar'].includes(savedLanguage)) {
      setLanguageState(savedLanguage);
    } else if (routerLocale && ['en', 'ar'].includes(routerLocale)) {
      setLanguageState(routerLocale);
    }
  }, [router.locale]);

  const setLanguage = (newLanguage: Language) => {
    setLanguageState(newLanguage);
    localStorage.setItem('language', newLanguage);
    
    // Update router locale
    router.push(router.pathname, router.asPath, { locale: newLanguage });
  };

  const isRTL = language === 'ar';

  const t = (key: string, params?: Record<string, string | number>): string => {
    let translation = translations[language]?.[key] || translations.en[key] || key;
    
    // Replace parameters in translation
    if (params) {
      Object.entries(params).forEach(([paramKey, paramValue]) => {
        translation = translation.replace(`{{${paramKey}}}`, String(paramValue));
      });
    }
    
    return translation;
  };

  const value: LanguageContextType = {
    language,
    setLanguage,
    isRTL,
    t,
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};