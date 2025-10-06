import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { billingService, Invoice, Client, Payment, BillingStats } from '../services/billingService';

interface BillingState {
  invoices: Invoice[];
  clients: Client[];
  payments: Payment[];
  stats: BillingStats | null;
  loading: boolean;
  error: string | null;
  selectedInvoice: Invoice | null;
  selectedClient: Client | null;
}

type BillingAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_INVOICES'; payload: Invoice[] }
  | { type: 'SET_CLIENTS'; payload: Client[] }
  | { type: 'SET_PAYMENTS'; payload: Payment[] }
  | { type: 'SET_STATS'; payload: BillingStats }
  | { type: 'SET_SELECTED_INVOICE'; payload: Invoice | null }
  | { type: 'SET_SELECTED_CLIENT'; payload: Client | null }
  | { type: 'ADD_INVOICE'; payload: Invoice }
  | { type: 'UPDATE_INVOICE'; payload: Invoice }
  | { type: 'DELETE_INVOICE'; payload: string }
  | { type: 'ADD_CLIENT'; payload: Client }
  | { type: 'UPDATE_CLIENT'; payload: Client }
  | { type: 'DELETE_CLIENT'; payload: string }
  | { type: 'ADD_PAYMENT'; payload: Payment }
  | { type: 'UPDATE_PAYMENT'; payload: Payment }
  | { type: 'DELETE_PAYMENT'; payload: string };

const initialState: BillingState = {
  invoices: [],
  clients: [],
  payments: [],
  stats: null,
  loading: false,
  error: null,
  selectedInvoice: null,
  selectedClient: null,
};

function billingReducer(state: BillingState, action: BillingAction): BillingState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload, loading: false };
    case 'SET_INVOICES':
      return { ...state, invoices: action.payload, loading: false };
    case 'SET_CLIENTS':
      return { ...state, clients: action.payload, loading: false };
    case 'SET_PAYMENTS':
      return { ...state, payments: action.payload, loading: false };
    case 'SET_STATS':
      return { ...state, stats: action.payload, loading: false };
    case 'SET_SELECTED_INVOICE':
      return { ...state, selectedInvoice: action.payload };
    case 'SET_SELECTED_CLIENT':
      return { ...state, selectedClient: action.payload };
    case 'ADD_INVOICE':
      return { ...state, invoices: [action.payload, ...state.invoices] };
    case 'UPDATE_INVOICE':
      return {
        ...state,
        invoices: state.invoices.map(invoice =>
          invoice.id === action.payload.id ? action.payload : invoice
        ),
        selectedInvoice: state.selectedInvoice?.id === action.payload.id ? action.payload : state.selectedInvoice,
      };
    case 'DELETE_INVOICE':
      return {
        ...state,
        invoices: state.invoices.filter(invoice => invoice.id !== action.payload),
        selectedInvoice: state.selectedInvoice?.id === action.payload ? null : state.selectedInvoice,
      };
    case 'ADD_CLIENT':
      return { ...state, clients: [action.payload, ...state.clients] };
    case 'UPDATE_CLIENT':
      return {
        ...state,
        clients: state.clients.map(client =>
          client.id === action.payload.id ? action.payload : client
        ),
        selectedClient: state.selectedClient?.id === action.payload.id ? action.payload : state.selectedClient,
      };
    case 'DELETE_CLIENT':
      return {
        ...state,
        clients: state.clients.filter(client => client.id !== action.payload),
        selectedClient: state.selectedClient?.id === action.payload ? null : state.selectedClient,
      };
    case 'ADD_PAYMENT':
      return { ...state, payments: [action.payload, ...state.payments] };
    case 'UPDATE_PAYMENT':
      return {
        ...state,
        payments: state.payments.map(payment =>
          payment.id === action.payload.id ? action.payload : payment
        ),
      };
    case 'DELETE_PAYMENT':
      return {
        ...state,
        payments: state.payments.filter(payment => payment.id !== action.payload),
      };
    default:
      return state;
  }
}

interface BillingContextType extends BillingState {
  // Invoice actions
  loadInvoices: (filters?: any) => Promise<void>;
  loadInvoice: (id: string) => Promise<void>;
  createInvoice: (invoice: Omit<Invoice, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Invoice>;
  updateInvoice: (id: string, invoice: Partial<Invoice>) => Promise<Invoice>;
  deleteInvoice: (id: string) => Promise<void>;
  sendInvoice: (id: string, email?: string) => Promise<void>;
  markInvoiceAsPaid: (id: string, payment: any) => Promise<Invoice>;
  downloadInvoice: (id: string) => Promise<void>;
  
  // Client actions
  loadClients: (filters?: any) => Promise<void>;
  loadClient: (id: string) => Promise<void>;
  createClient: (client: any) => Promise<Client>;
  updateClient: (id: string, client: Partial<Client>) => Promise<Client>;
  deleteClient: (id: string) => Promise<void>;
  
  // Payment actions
  loadPayments: (invoiceId?: string) => Promise<void>;
  createPayment: (payment: any) => Promise<Payment>;
  updatePayment: (id: string, payment: Partial<Payment>) => Promise<Payment>;
  deletePayment: (id: string) => Promise<void>;
  
  // Stats actions
  loadStats: () => Promise<void>;
  
  // Utility actions
  clearError: () => void;
  setSelectedInvoice: (invoice: Invoice | null) => void;
  setSelectedClient: (client: Client | null) => void;
}

const BillingContext = createContext<BillingContextType | undefined>(undefined);

interface BillingProviderProps {
  children: ReactNode;
}

export function BillingProvider({ children }: BillingProviderProps) {
  const [state, dispatch] = useReducer(billingReducer, initialState);

  // Invoice actions
  const loadInvoices = async (filters?: any) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const { invoices } = await billingService.getInvoices(filters);
      dispatch({ type: 'SET_INVOICES', payload: invoices });
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message || 'Failed to load invoices' });
    }
  };

  const loadInvoice = async (id: string) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const invoice = await billingService.getInvoice(id);
      dispatch({ type: 'SET_SELECTED_INVOICE', payload: invoice });
      dispatch({ type: 'SET_LOADING', payload: false });
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message || 'Failed to load invoice' });
    }
  };

  const createInvoice = async (invoice: Omit<Invoice, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const newInvoice = await billingService.createInvoice(invoice);
      dispatch({ type: 'ADD_INVOICE', payload: newInvoice });
      dispatch({ type: 'SET_LOADING', payload: false });
      return newInvoice;
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message || 'Failed to create invoice' });
      throw error;
    }
  };

  const updateInvoice = async (id: string, invoice: Partial<Invoice>) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const updatedInvoice = await billingService.updateInvoice(id, invoice);
      dispatch({ type: 'UPDATE_INVOICE', payload: updatedInvoice });
      dispatch({ type: 'SET_LOADING', payload: false });
      return updatedInvoice;
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message || 'Failed to update invoice' });
      throw error;
    }
  };

  const deleteInvoice = async (id: string) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      await billingService.deleteInvoice(id);
      dispatch({ type: 'DELETE_INVOICE', payload: id });
      dispatch({ type: 'SET_LOADING', payload: false });
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message || 'Failed to delete invoice' });
    }
  };

  const sendInvoice = async (id: string, email?: string) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      await billingService.sendInvoice(id, email);
      // Update invoice status to 'sent'
      const invoice = state.invoices.find(inv => inv.id === id);
      if (invoice) {
        dispatch({ type: 'UPDATE_INVOICE', payload: { ...invoice, status: 'sent' } });
      }
      dispatch({ type: 'SET_LOADING', payload: false });
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message || 'Failed to send invoice' });
    }
  };

  const markInvoiceAsPaid = async (id: string, payment: any) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const updatedInvoice = await billingService.markInvoiceAsPaid(id, payment);
      dispatch({ type: 'UPDATE_INVOICE', payload: updatedInvoice });
      dispatch({ type: 'SET_LOADING', payload: false });
      return updatedInvoice;
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message || 'Failed to mark invoice as paid' });
      throw error;
    }
  };

  const downloadInvoice = async (id: string) => {
    try {
      const blob = await billingService.downloadInvoice(id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${id}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message || 'Failed to download invoice' });
    }
  };

  // Client actions
  const loadClients = async (filters?: any) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const { clients } = await billingService.getClients(filters);
      dispatch({ type: 'SET_CLIENTS', payload: clients });
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message || 'Failed to load clients' });
    }
  };

  const loadClient = async (id: string) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const client = await billingService.getClient(id);
      dispatch({ type: 'SET_SELECTED_CLIENT', payload: client });
      dispatch({ type: 'SET_LOADING', payload: false });
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message || 'Failed to load client' });
    }
  };

  const createClient = async (client: any) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const newClient = await billingService.createClient(client);
      dispatch({ type: 'ADD_CLIENT', payload: newClient });
      dispatch({ type: 'SET_LOADING', payload: false });
      return newClient;
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message || 'Failed to create client' });
      throw error;
    }
  };

  const updateClient = async (id: string, client: Partial<Client>) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const updatedClient = await billingService.updateClient(id, client);
      dispatch({ type: 'UPDATE_CLIENT', payload: updatedClient });
      dispatch({ type: 'SET_LOADING', payload: false });
      return updatedClient;
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message || 'Failed to update client' });
      throw error;
    }
  };

  const deleteClient = async (id: string) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      await billingService.deleteClient(id);
      dispatch({ type: 'DELETE_CLIENT', payload: id });
      dispatch({ type: 'SET_LOADING', payload: false });
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message || 'Failed to delete client' });
    }
  };

  // Payment actions
  const loadPayments = async (invoiceId?: string) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const payments = await billingService.getPayments(invoiceId);
      dispatch({ type: 'SET_PAYMENTS', payload: payments });
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message || 'Failed to load payments' });
    }
  };

  const createPayment = async (payment: any) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const newPayment = await billingService.createPayment(payment);
      dispatch({ type: 'ADD_PAYMENT', payload: newPayment });
      dispatch({ type: 'SET_LOADING', payload: false });
      return newPayment;
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message || 'Failed to create payment' });
      throw error;
    }
  };

  const updatePayment = async (id: string, payment: Partial<Payment>) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const updatedPayment = await billingService.updatePayment(id, payment);
      dispatch({ type: 'UPDATE_PAYMENT', payload: updatedPayment });
      dispatch({ type: 'SET_LOADING', payload: false });
      return updatedPayment;
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message || 'Failed to update payment' });
      throw error;
    }
  };

  const deletePayment = async (id: string) => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      await billingService.deletePayment(id);
      dispatch({ type: 'DELETE_PAYMENT', payload: id });
      dispatch({ type: 'SET_LOADING', payload: false });
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message || 'Failed to delete payment' });
    }
  };

  // Stats actions
  const loadStats = async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      const stats = await billingService.getBillingStats();
      dispatch({ type: 'SET_STATS', payload: stats });
    } catch (error: any) {
      dispatch({ type: 'SET_ERROR', payload: error.message || 'Failed to load stats' });
    }
  };

  // Utility actions
  const clearError = () => {
    dispatch({ type: 'SET_ERROR', payload: null });
  };

  const setSelectedInvoice = (invoice: Invoice | null) => {
    dispatch({ type: 'SET_SELECTED_INVOICE', payload: invoice });
  };

  const setSelectedClient = (client: Client | null) => {
    dispatch({ type: 'SET_SELECTED_CLIENT', payload: client });
  };

  const contextValue: BillingContextType = {
    ...state,
    loadInvoices,
    loadInvoice,
    createInvoice,
    updateInvoice,
    deleteInvoice,
    sendInvoice,
    markInvoiceAsPaid,
    downloadInvoice,
    loadClients,
    loadClient,
    createClient,
    updateClient,
    deleteClient,
    loadPayments,
    createPayment,
    updatePayment,
    deletePayment,
    loadStats,
    clearError,
    setSelectedInvoice,
    setSelectedClient,
  };

  return (
    <BillingContext.Provider value={contextValue}>
      {children}
    </BillingContext.Provider>
  );
}

export function useBilling() {
  const context = useContext(BillingContext);
  if (context === undefined) {
    throw new Error('useBilling must be used within a BillingProvider');
  }
  return context;
}