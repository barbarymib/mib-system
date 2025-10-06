import { apiClient } from './apiClient';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  clientId: string;
  clientName: string;
  clientEmail: string;
  issueDate: string;
  dueDate: string;
  paidDate?: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  notes?: string;
  terms?: string;
  items: InvoiceItem[];
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  phone?: string;
  address?: string;
  totalInvoiced: number;
  totalPaid: number;
  outstanding: number;
  overdue: number;
  lastInvoiceDate?: string;
  lastPaymentDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  paymentDate: string;
  method: 'cash' | 'bank_transfer' | 'credit_card' | 'check' | 'other';
  reference?: string;
  notes?: string;
  createdAt: string;
}

export interface BillingStats {
  totalInvoiced: number;
  totalPaid: number;
  outstanding: number;
  overdue: number;
  thisMonthRevenue: number;
  lastMonthRevenue: number;
  revenueGrowth: number;
  totalClients: number;
  activeClients: number;
  averageInvoiceValue: number;
}

export interface InvoiceFilters {
  status?: string;
  clientId?: string;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface ClientFilters {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

class BillingService {
  // Invoice methods
  async getInvoices(filters?: InvoiceFilters): Promise<{ invoices: Invoice[]; total: number }> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params.append(key, value.toString());
        }
      });
    }
    
    const response = await apiClient.get(`/billing/invoices?${params.toString()}`);
    return response.data;
  }

  async getInvoice(id: string): Promise<Invoice> {
    const response = await apiClient.get(`/billing/invoices/${id}`);
    return response.data;
  }

  async createInvoice(invoice: Omit<Invoice, 'id' | 'createdAt' | 'updatedAt'>): Promise<Invoice> {
    const response = await apiClient.post('/billing/invoices', invoice);
    return response.data;
  }

  async updateInvoice(id: string, invoice: Partial<Invoice>): Promise<Invoice> {
    const response = await apiClient.put(`/billing/invoices/${id}`, invoice);
    return response.data;
  }

  async deleteInvoice(id: string): Promise<void> {
    await apiClient.delete(`/billing/invoices/${id}`);
  }

  async sendInvoice(id: string, email?: string): Promise<void> {
    await apiClient.post(`/billing/invoices/${id}/send`, { email });
  }

  async markInvoiceAsPaid(id: string, payment: Omit<Payment, 'id' | 'invoiceId' | 'createdAt'>): Promise<Invoice> {
    const response = await apiClient.post(`/billing/invoices/${id}/mark-paid`, payment);
    return response.data;
  }

  async downloadInvoice(id: string): Promise<Blob> {
    const response = await apiClient.get(`/billing/invoices/${id}/download`, {
      responseType: 'blob'
    });
    return response.data;
  }

  // Client methods
  async getClients(filters?: ClientFilters): Promise<{ clients: Client[]; total: number }> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params.append(key, value.toString());
        }
      });
    }
    
    const response = await apiClient.get(`/billing/clients?${params.toString()}`);
    return response.data;
  }

  async getClient(id: string): Promise<Client> {
    const response = await apiClient.get(`/billing/clients/${id}`);
    return response.data;
  }

  async createClient(client: Omit<Client, 'id' | 'totalInvoiced' | 'totalPaid' | 'outstanding' | 'overdue' | 'createdAt' | 'updatedAt'>): Promise<Client> {
    const response = await apiClient.post('/billing/clients', client);
    return response.data;
  }

  async updateClient(id: string, client: Partial<Client>): Promise<Client> {
    const response = await apiClient.put(`/billing/clients/${id}`, client);
    return response.data;
  }

  async deleteClient(id: string): Promise<void> {
    await apiClient.delete(`/billing/clients/${id}`);
  }

  async getClientInvoices(clientId: string, filters?: InvoiceFilters): Promise<{ invoices: Invoice[]; total: number }> {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
          params.append(key, value.toString());
        }
      });
    }
    
    const response = await apiClient.get(`/billing/clients/${clientId}/invoices?${params.toString()}`);
    return response.data;
  }

  async getClientPayments(clientId: string): Promise<Payment[]> {
    const response = await apiClient.get(`/billing/clients/${clientId}/payments`);
    return response.data;
  }

  // Payment methods
  async getPayments(invoiceId?: string): Promise<Payment[]> {
    const url = invoiceId ? `/billing/payments?invoiceId=${invoiceId}` : '/billing/payments';
    const response = await apiClient.get(url);
    return response.data;
  }

  async createPayment(payment: Omit<Payment, 'id' | 'createdAt'>): Promise<Payment> {
    const response = await apiClient.post('/billing/payments', payment);
    return response.data;
  }

  async updatePayment(id: string, payment: Partial<Payment>): Promise<Payment> {
    const response = await apiClient.put(`/billing/payments/${id}`, payment);
    return response.data;
  }

  async deletePayment(id: string): Promise<void> {
    await apiClient.delete(`/billing/payments/${id}`);
  }

  // Statistics methods
  async getBillingStats(): Promise<BillingStats> {
    const response = await apiClient.get('/billing/stats');
    return response.data;
  }

  async getRevenueChart(period: 'week' | 'month' | 'quarter' | 'year'): Promise<{ labels: string[]; data: number[] }> {
    const response = await apiClient.get(`/billing/stats/revenue?period=${period}`);
    return response.data;
  }

  // Utility methods
  async generateInvoiceNumber(): Promise<string> {
    const response = await apiClient.get('/billing/invoices/generate-number');
    return response.data.invoiceNumber;
  }

  async validateInvoice(invoice: Partial<Invoice>): Promise<{ valid: boolean; errors: string[] }> {
    const response = await apiClient.post('/billing/invoices/validate', invoice);
    return response.data;
  }
}

export const billingService = new BillingService();