// Common API response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: ApiError;
  meta?: ResponseMeta;
}

export interface ApiError {
  code: string;
  message: string;
  field?: string;
  details?: any;
}

export interface ResponseMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  hasNext?: boolean;
  hasPrev?: boolean;
}

// Pagination types
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  search?: string;
  filters?: Record<string, any>;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: ResponseMeta;
}

// File upload types
export interface FileUpload {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

// Notification types
export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: any;
  userId: string;
  isRead: boolean;
  createdAt: string;
  readAt?: string;
  expiresAt?: string;
}

export type NotificationType = 
  | 'info'
  | 'success'
  | 'warning'
  | 'error'
  | 'ticket_created'
  | 'ticket_updated'
  | 'ticket_assigned'
  | 'ticket_completed'
  | 'invoice_created'
  | 'payment_received'
  | 'system_announcement'
  | 'maintenance_notice';

// Address types
export interface Address {
  street: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  coordinates?: {
    latitude: number;
    longitude: number;
  };
}

// Contact information types
export interface ContactInfo {
  email: string;
  phone: string;
  mobile?: string;
  fax?: string;
  website?: string;
}

// Audit trail types
export interface AuditLog {
  id: string;
  action: string;
  resource: string;
  resourceId: string;
  userId: string;
  userEmail: string;
  changes?: Record<string, any>;
  metadata?: Record<string, any>;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
}

// Search and filter types
export interface SearchFilter {
  field: string;
  operator: FilterOperator;
  value: any;
}

export type FilterOperator = 
  | 'eq'
  | 'ne'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'in'
  | 'nin'
  | 'like'
  | 'ilike'
  | 'between'
  | 'exists'
  | 'null';

// Date range types
export interface DateRange {
  start: string;
  end: string;
}

// Status types
export type Status = 'active' | 'inactive' | 'pending' | 'suspended' | 'deleted';

// Priority types
export type Priority = 'low' | 'medium' | 'high' | 'urgent' | 'critical';

// Currency types
export interface Currency {
  code: string;
  symbol: string;
  name: string;
  rate: number;
}

export interface Money {
  amount: number;
  currency: string;
}

// Language and localization types
export type Language = 'en' | 'ar';

export interface LocalizedText {
  en: string;
  ar: string;
}

// Theme types
export type ThemeMode = 'light' | 'dark' | 'system';
export type Direction = 'ltr' | 'rtl';

// Form types
export interface FormField {
  name: string;
  label: string;
  type: FormFieldType;
  required?: boolean;
  placeholder?: string;
  options?: FormFieldOption[];
  validation?: ValidationRule[];
}

export type FormFieldType = 
  | 'text'
  | 'email'
  | 'password'
  | 'number'
  | 'tel'
  | 'url'
  | 'textarea'
  | 'select'
  | 'multiselect'
  | 'checkbox'
  | 'radio'
  | 'date'
  | 'datetime'
  | 'time'
  | 'file'
  | 'image';

export interface FormFieldOption {
  value: any;
  label: string;
  disabled?: boolean;
}

export interface ValidationRule {
  type: ValidationType;
  value?: any;
  message: string;
}

export type ValidationType = 
  | 'required'
  | 'min'
  | 'max'
  | 'minLength'
  | 'maxLength'
  | 'pattern'
  | 'email'
  | 'url'
  | 'number'
  | 'integer'
  | 'positive'
  | 'negative'
  | 'custom';

// Chart and analytics types
export interface ChartData {
  labels: string[];
  datasets: ChartDataset[];
}

export interface ChartDataset {
  label: string;
  data: number[];
  backgroundColor?: string | string[];
  borderColor?: string | string[];
  borderWidth?: number;
}

export interface AnalyticsData {
  period: string;
  metrics: Record<string, number>;
  trends: Record<string, number>;
  comparisons?: Record<string, number>;
}

// Export/Import types
export interface ExportOptions {
  format: ExportFormat;
  fields?: string[];
  filters?: SearchFilter[];
  dateRange?: DateRange;
}

export type ExportFormat = 'csv' | 'xlsx' | 'pdf' | 'json';

export interface ImportResult {
  total: number;
  success: number;
  failed: number;
  errors: ImportError[];
}

export interface ImportError {
  row: number;
  field: string;
  value: any;
  message: string;
}

// WebSocket types
export interface SocketEvent {
  type: string;
  data: any;
  timestamp: string;
}

// Feature flag types
export interface FeatureFlag {
  name: string;
  enabled: boolean;
  description?: string;
  conditions?: FeatureFlagCondition[];
}

export interface FeatureFlagCondition {
  type: 'user' | 'company' | 'role' | 'percentage';
  operator: 'eq' | 'in' | 'gte' | 'lte';
  value: any;
}

// System health types
export interface SystemHealth {
  status: 'healthy' | 'degraded' | 'down';
  services: ServiceHealth[];
  timestamp: string;
}

export interface ServiceHealth {
  name: string;
  status: 'up' | 'down' | 'degraded';
  responseTime?: number;
  lastCheck: string;
  error?: string;
}