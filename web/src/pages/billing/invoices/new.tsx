import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Grid,
  Autocomplete,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Paper,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Save as SaveIcon,
  Send as SendIcon,
  Preview as PreviewIcon,
  ArrowBack as ArrowBackIcon,
} from '@mui/icons-material';
import { useRouter } from 'next/router';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import Layout from '@/components/layout/Layout';
import { useTranslation } from '@/hooks/useTranslation';

interface Client {
  id: string;
  name: string;
  email: string;
  address: string;
  phone: string;
}

interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

interface InvoiceForm {
  clientId: string;
  invoiceNumber: string;
  issueDate: Date;
  dueDate: Date;
  items: InvoiceItem[];
  notes: string;
  terms: string;
  taxRate: number;
  discountRate: number;
}

const NewInvoice: React.FC = () => {
  const router = useRouter();
  const { t } = useTranslation();
  
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  const [form, setForm] = useState<InvoiceForm>({
    clientId: '',
    invoiceNumber: '',
    issueDate: new Date(),
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
    items: [
      {
        id: '1',
        description: '',
        quantity: 1,
        rate: 0,
        amount: 0,
      },
    ],
    notes: '',
    terms: 'Payment is due within 30 days of invoice date.',
    taxRate: 0,
    discountRate: 0,
  });

  useEffect(() => {
    fetchClients();
    generateInvoiceNumber();
  }, []);

  const fetchClients = async () => {
    try {
      // TODO: Replace with actual API call
      // const response = await fetch('/api/clients');
      // const data = await response.json();
      
      // Mock data for now
      const mockClients: Client[] = [
        {
          id: '1',
          name: 'Acme Corporation',
          email: 'billing@acme.com',
          address: '123 Business St, City, State 12345',
          phone: '+1 (555) 123-4567',
        },
        {
          id: '2',
          name: 'Tech Solutions Ltd',
          email: 'accounts@techsolutions.com',
          address: '456 Tech Ave, City, State 67890',
          phone: '+1 (555) 987-6543',
        },
        {
          id: '3',
          name: 'Global Industries',
          email: 'finance@global.com',
          address: '789 Global Blvd, City, State 11111',
          phone: '+1 (555) 456-7890',
        },
      ];
      setClients(mockClients);
    } catch (error) {
      console.error('Error fetching clients:', error);
    }
  };

  const generateInvoiceNumber = () => {
    const year = new Date().getFullYear();
    const month = String(new Date().getMonth() + 1).padStart(2, '0');
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    const invoiceNumber = `INV-${year}-${month}-${random}`;
    
    setForm(prev => ({ ...prev, invoiceNumber }));
  };

  const handleClientChange = (event: any, newValue: Client | null) => {
    setSelectedClient(newValue);
    setForm(prev => ({ ...prev, clientId: newValue?.id || '' }));
  };

  const handleFormChange = (field: keyof InvoiceForm, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleItemChange = (index: number, field: keyof InvoiceItem, value: any) => {
    const updatedItems = [...form.items];
    updatedItems[index] = { ...updatedItems[index], [field]: value };
    
    // Calculate amount for quantity and rate changes
    if (field === 'quantity' || field === 'rate') {
      updatedItems[index].amount = updatedItems[index].quantity * updatedItems[index].rate;
    }
    
    setForm(prev => ({ ...prev, items: updatedItems }));
  };

  const addItem = () => {
    const newItem: InvoiceItem = {
      id: Date.now().toString(),
      description: '',
      quantity: 1,
      rate: 0,
      amount: 0,
    };
    setForm(prev => ({ ...prev, items: [...prev.items, newItem] }));
  };

  const removeItem = (index: number) => {
    if (form.items.length > 1) {
      const updatedItems = form.items.filter((_, i) => i !== index);
      setForm(prev => ({ ...prev, items: updatedItems }));
    }
  };

  const calculateSubtotal = () => {
    return form.items.reduce((sum, item) => sum + item.amount, 0);
  };

  const calculateDiscount = () => {
    return (calculateSubtotal() * form.discountRate) / 100;
  };

  const calculateTax = () => {
    const taxableAmount = calculateSubtotal() - calculateDiscount();
    return (taxableAmount * form.taxRate) / 100;
  };

  const calculateTotal = () => {
    return calculateSubtotal() - calculateDiscount() + calculateTax();
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    
    if (!form.clientId) newErrors.clientId = 'Client is required';
    if (!form.invoiceNumber) newErrors.invoiceNumber = 'Invoice number is required';
    if (form.items.some(item => !item.description)) {
      newErrors.items = 'All items must have a description';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async (status: 'draft' | 'sent') => {
    if (!validateForm()) return;
    
    try {
      setLoading(true);
      
      const invoiceData = {
        ...form,
        status,
        subtotal: calculateSubtotal(),
        discount: calculateDiscount(),
        tax: calculateTax(),
        total: calculateTotal(),
      };
      
      // TODO: Replace with actual API call
      // const response = await fetch('/api/invoices', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(invoiceData),
      // });
      
      console.log('Invoice data:', invoiceData);
      
      // Simulate API call
      setTimeout(() => {
        setLoading(false);
        router.push('/billing/invoices');
      }, 1000);
      
    } catch (error) {
      console.error('Error saving invoice:', error);
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  return (
    <Layout>
      <LocalizationProvider dateAdapter={AdapterDateFns}>
        <Box sx={{ p: 3 }}>
          {/* Header */}
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
            <Box display="flex" alignItems="center" gap={2}>
              <IconButton onClick={() => router.back()}>
                <ArrowBackIcon />
              </IconButton>
              <Typography variant="h4" component="h1">
                New Invoice
              </Typography>
            </Box>
            <Box display="flex" gap={1}>
              <Button
                variant="outlined"
                startIcon={<PreviewIcon />}
                disabled={loading}
              >
                Preview
              </Button>
              <Button
                variant="outlined"
                startIcon={<SaveIcon />}
                onClick={() => handleSave('draft')}
                disabled={loading}
              >
                Save Draft
              </Button>
              <Button
                variant="contained"
                startIcon={<SendIcon />}
                onClick={() => handleSave('sent')}
                disabled={loading}
              >
                Save & Send
              </Button>
            </Box>
          </Box>

          {Object.keys(errors).length > 0 && (
            <Alert severity="error" sx={{ mb: 3 }}>
              Please fix the errors below before saving.
            </Alert>
          )}

          <Grid container spacing={3}>
            {/* Invoice Details */}
            <Grid item xs={12} md={8}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Invoice Details
                  </Typography>
                  
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={6}>
                      <Autocomplete
                        options={clients}
                        getOptionLabel={(option) => option.name}
                        value={selectedClient}
                        onChange={handleClientChange}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label="Client"
                            required
                            error={!!errors.clientId}
                            helperText={errors.clientId}
                          />
                        )}
                      />
                    </Grid>
                    
                    <Grid item xs={12} md={6}>
                      <TextField
                        label="Invoice Number"
                        value={form.invoiceNumber}
                        onChange={(e) => handleFormChange('invoiceNumber', e.target.value)}
                        required
                        error={!!errors.invoiceNumber}
                        helperText={errors.invoiceNumber}
                        fullWidth
                      />
                    </Grid>
                    
                    <Grid item xs={12} md={6}>
                      <DatePicker
                        label="Issue Date"
                        value={form.issueDate}
                        onChange={(date) => handleFormChange('issueDate', date)}
                        renderInput={(params) => <TextField {...params} fullWidth />}
                      />
                    </Grid>
                    
                    <Grid item xs={12} md={6}>
                      <DatePicker
                        label="Due Date"
                        value={form.dueDate}
                        onChange={(date) => handleFormChange('dueDate', date)}
                        renderInput={(params) => <TextField {...params} fullWidth />}
                      />
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>

            {/* Client Info */}
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Client Information
                  </Typography>
                  {selectedClient ? (
                    <Box>
                      <Typography variant="body1" fontWeight="medium">
                        {selectedClient.name}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {selectedClient.email}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {selectedClient.phone}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                        {selectedClient.address}
                      </Typography>
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.secondary">
                      Select a client to view details
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>

            {/* Invoice Items */}
            <Grid item xs={12}>
              <Card>
                <CardContent>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                    <Typography variant="h6">
                      Invoice Items
                    </Typography>
                    <Button
                      variant="outlined"
                      startIcon={<AddIcon />}
                      onClick={addItem}
                    >
                      Add Item
                    </Button>
                  </Box>
                  
                  {errors.items && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                      {errors.items}
                    </Alert>
                  )}
                  
                  <TableContainer component={Paper} variant="outlined">
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell>Description</TableCell>
                          <TableCell width={100}>Quantity</TableCell>
                          <TableCell width={120}>Rate</TableCell>
                          <TableCell width={120}>Amount</TableCell>
                          <TableCell width={60}>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {form.items.map((item, index) => (
                          <TableRow key={item.id}>
                            <TableCell>
                              <TextField
                                placeholder="Item description"
                                value={item.description}
                                onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                                fullWidth
                                variant="standard"
                              />
                            </TableCell>
                            <TableCell>
                              <TextField
                                type="number"
                                value={item.quantity}
                                onChange={(e) => handleItemChange(index, 'quantity', parseFloat(e.target.value) || 0)}
                                variant="standard"
                                inputProps={{ min: 0, step: 0.01 }}
                              />
                            </TableCell>
                            <TableCell>
                              <TextField
                                type="number"
                                value={item.rate}
                                onChange={(e) => handleItemChange(index, 'rate', parseFloat(e.target.value) || 0)}
                                variant="standard"
                                inputProps={{ min: 0, step: 0.01 }}
                              />
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2">
                                {formatCurrency(item.amount)}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <IconButton
                                size="small"
                                onClick={() => removeItem(index)}
                                disabled={form.items.length === 1}
                              >
                                <DeleteIcon />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            </Grid>

            {/* Totals and Additional Info */}
            <Grid item xs={12} md={8}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Additional Information
                  </Typography>
                  
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <TextField
                        label="Notes"
                        value={form.notes}
                        onChange={(e) => handleFormChange('notes', e.target.value)}
                        multiline
                        rows={3}
                        fullWidth
                        placeholder="Additional notes for the client..."
                      />
                    </Grid>
                    
                    <Grid item xs={12}>
                      <TextField
                        label="Terms & Conditions"
                        value={form.terms}
                        onChange={(e) => handleFormChange('terms', e.target.value)}
                        multiline
                        rows={2}
                        fullWidth
                      />
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>

            {/* Invoice Summary */}
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Invoice Summary
                  </Typography>
                  
                  <Grid container spacing={2} sx={{ mb: 2 }}>
                    <Grid item xs={6}>
                      <TextField
                        label="Discount (%)"
                        type="number"
                        value={form.discountRate}
                        onChange={(e) => handleFormChange('discountRate', parseFloat(e.target.value) || 0)}
                        inputProps={{ min: 0, max: 100, step: 0.01 }}
                        fullWidth
                        size="small"
                      />
                    </Grid>
                    <Grid item xs={6}>
                      <TextField
                        label="Tax (%)"
                        type="number"
                        value={form.taxRate}
                        onChange={(e) => handleFormChange('taxRate', parseFloat(e.target.value) || 0)}
                        inputProps={{ min: 0, max: 100, step: 0.01 }}
                        fullWidth
                        size="small"
                      />
                    </Grid>
                  </Grid>
                  
                  <Divider sx={{ my: 2 }} />
                  
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <Typography>Subtotal:</Typography>
                    <Typography>{formatCurrency(calculateSubtotal())}</Typography>
                  </Box>
                  
                  {form.discountRate > 0 && (
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Typography>Discount ({form.discountRate}%):</Typography>
                      <Typography>-{formatCurrency(calculateDiscount())}</Typography>
                    </Box>
                  )}
                  
                  {form.taxRate > 0 && (
                    <Box display="flex" justifyContent="space-between" mb={1}>
                      <Typography>Tax ({form.taxRate}%):</Typography>
                      <Typography>{formatCurrency(calculateTax())}</Typography>
                    </Box>
                  )}
                  
                  <Divider sx={{ my: 1 }} />
                  
                  <Box display="flex" justifyContent="space-between">
                    <Typography variant="h6">Total:</Typography>
                    <Typography variant="h6" color="primary">
                      {formatCurrency(calculateTotal())}
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </Box>
      </LocalizationProvider>
    </Layout>
  );
};

export default NewInvoice;