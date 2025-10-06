import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Divider,
  IconButton,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
} from '@mui/material';
import {
  ArrowBack as ArrowBackIcon,
  Edit as EditIcon,
  Send as SendIcon,
  Download as DownloadIcon,
  Print as PrintIcon,
  MoreVert as MoreVertIcon,
  Payment as PaymentIcon,
  Delete as DeleteIcon,
} from '@mui/icons-material';
import { useRouter } from 'next/router';
import Layout from '@/components/layout/Layout';
import { useTranslation } from '@/hooks/useTranslation';

interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

interface Invoice {
  id: string;
  invoiceNumber: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  issueDate: string;
  dueDate: string;
  paidDate?: string;
  client: {
    id: string;
    name: string;
    email: string;
    address: string;
    phone: string;
  };
  items: InvoiceItem[];
  subtotal: number;
  discountRate: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  notes?: string;
  terms?: string;
  createdAt: string;
  updatedAt: string;
}

const InvoiceView: React.FC = () => {
  const router = useRouter();
  const { id } = router.query;
  const { t } = useTranslation();
  
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    if (id) {
      fetchInvoice(id as string);
    }
  }, [id]);

  const fetchInvoice = async (invoiceId: string) => {
    try {
      setLoading(true);
      // TODO: Replace with actual API call
      // const response = await fetch(`/api/invoices/${invoiceId}`);
      // const data = await response.json();
      
      // Mock data for now
      setTimeout(() => {
        const mockInvoice: Invoice = {
          id: invoiceId,
          invoiceNumber: 'INV-2024-001',
          status: 'sent',
          issueDate: '2024-01-15',
          dueDate: '2024-02-15',
          client: {
            id: '1',
            name: 'Acme Corporation',
            email: 'billing@acme.com',
            address: '123 Business St\nCity, State 12345\nUnited States',
            phone: '+1 (555) 123-4567',
          },
          items: [
            {
              id: '1',
              description: 'Web Development Services',
              quantity: 40,
              rate: 75.00,
              amount: 3000.00,
            },
            {
              id: '2',
              description: 'UI/UX Design',
              quantity: 20,
              rate: 85.00,
              amount: 1700.00,
            },
            {
              id: '3',
              description: 'Project Management',
              quantity: 10,
              rate: 95.00,
              amount: 950.00,
            },
          ],
          subtotal: 5650.00,
          discountRate: 5,
          discountAmount: 282.50,
          taxRate: 8.5,
          taxAmount: 456.24,
          total: 5823.74,
          notes: 'Thank you for your business! Please remit payment within 30 days.',
          terms: 'Payment is due within 30 days of invoice date. Late payments may incur additional fees.',
          createdAt: '2024-01-15T10:00:00Z',
          updatedAt: '2024-01-15T10:00:00Z',
        };
        setInvoice(mockInvoice);
        setPaymentAmount(mockInvoice.total.toString());
        setLoading(false);
      }, 1000);
    } catch (error) {
      console.error('Error fetching invoice:', error);
      setLoading(false);
    }
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setMenuAnchor(event.currentTarget);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
  };

  const handleMarkAsPaid = async () => {
    if (!invoice) return;
    
    try {
      // TODO: Replace with actual API call
      // await fetch(`/api/invoices/${invoice.id}/payment`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     amount: parseFloat(paymentAmount),
      //     date: paymentDate,
      //   }),
      // });
      
      setInvoice(prev => prev ? {
        ...prev,
        status: 'paid',
        paidDate: paymentDate,
      } : null);
      
      setPaymentDialogOpen(false);
    } catch (error) {
      console.error('Error marking invoice as paid:', error);
    }
  };

  const getStatusColor = (status: Invoice['status']) => {
    switch (status) {
      case 'paid':
        return 'success';
      case 'sent':
        return 'info';
      case 'overdue':
        return 'error';
      case 'draft':
        return 'default';
      case 'cancelled':
        return 'secondary';
      default:
        return 'default';
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <Layout>
        <Box sx={{ p: 3, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
          <Typography>Loading invoice...</Typography>
        </Box>
      </Layout>
    );
  }

  if (!invoice) {
    return (
      <Layout>
        <Box sx={{ p: 3 }}>
          <Alert severity="error">
            Invoice not found
          </Alert>
        </Box>
      </Layout>
    );
  }

  return (
    <Layout>
      <Box sx={{ p: 3 }}>
        {/* Header */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Box display="flex" alignItems="center" gap={2}>
            <IconButton onClick={() => router.back()}>
              <ArrowBackIcon />
            </IconButton>
            <Box>
              <Typography variant="h4" component="h1">
                {invoice.invoiceNumber}
              </Typography>
              <Box display="flex" alignItems="center" gap={2} mt={1}>
                <Chip
                  label={invoice.status.toUpperCase()}
                  color={getStatusColor(invoice.status)}
                  size="small"
                />
                <Typography variant="body2" color="text.secondary">
                  Created {formatDate(invoice.createdAt)}
                </Typography>
              </Box>
            </Box>
          </Box>
          
          <Box display="flex" gap={1}>
            <Button
              variant="outlined"
              startIcon={<PrintIcon />}
              onClick={() => window.print()}
            >
              Print
            </Button>
            <Button
              variant="outlined"
              startIcon={<DownloadIcon />}
            >
              Download PDF
            </Button>
            {invoice.status !== 'paid' && (
              <Button
                variant="outlined"
                startIcon={<PaymentIcon />}
                onClick={() => setPaymentDialogOpen(true)}
              >
                Mark as Paid
              </Button>
            )}
            <Button
              variant="outlined"
              startIcon={<EditIcon />}
              onClick={() => router.push(`/billing/invoices/${invoice.id}/edit`)}
            >
              Edit
            </Button>
            <IconButton onClick={handleMenuOpen}>
              <MoreVertIcon />
            </IconButton>
          </Box>
        </Box>

        {/* Invoice Content */}
        <Card sx={{ mb: 3 }}>
          <CardContent sx={{ p: 4 }}>
            {/* Company and Client Info */}
            <Grid container spacing={4} mb={4}>
              <Grid item xs={12} md={6}>
                <Typography variant="h6" gutterBottom>
                  From:
                </Typography>
                <Typography variant="h5" gutterBottom>
                  MiB Technology
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  123 Tech Street<br />
                  Innovation City, TC 12345<br />
                  United States<br />
                  +1 (555) 000-0000<br />
                  info@mibtechnology.com
                </Typography>
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Typography variant="h6" gutterBottom>
                  Bill To:
                </Typography>
                <Typography variant="h6" gutterBottom>
                  {invoice.client.name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {invoice.client.address.split('\n').map((line, index) => (
                    <React.Fragment key={index}>
                      {line}
                      {index < invoice.client.address.split('\n').length - 1 && <br />}
                    </React.Fragment>
                  ))}
                  <br />
                  {invoice.client.phone}<br />
                  {invoice.client.email}
                </Typography>
              </Grid>
            </Grid>

            {/* Invoice Details */}
            <Grid container spacing={4} mb={4}>
              <Grid item xs={12} md={6}>
                <Box display="flex" justifyContent="space-between" mb={1}>
                  <Typography variant="body1" fontWeight="medium">
                    Invoice Number:
                  </Typography>
                  <Typography variant="body1">
                    {invoice.invoiceNumber}
                  </Typography>
                </Box>
                <Box display="flex" justifyContent="space-between" mb={1}>
                  <Typography variant="body1" fontWeight="medium">
                    Issue Date:
                  </Typography>
                  <Typography variant="body1">
                    {formatDate(invoice.issueDate)}
                  </Typography>
                </Box>
                <Box display="flex" justifyContent="space-between" mb={1}>
                  <Typography variant="body1" fontWeight="medium">
                    Due Date:
                  </Typography>
                  <Typography variant="body1">
                    {formatDate(invoice.dueDate)}
                  </Typography>
                </Box>
                {invoice.paidDate && (
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <Typography variant="body1" fontWeight="medium">
                      Paid Date:
                    </Typography>
                    <Typography variant="body1">
                      {formatDate(invoice.paidDate)}
                    </Typography>
                  </Box>
                )}
              </Grid>
              
              <Grid item xs={12} md={6}>
                <Box textAlign="right">
                  <Typography variant="h4" color="primary" gutterBottom>
                    {formatCurrency(invoice.total)}
                  </Typography>
                  <Typography variant="body1" color="text.secondary">
                    Total Amount Due
                  </Typography>
                </Box>
              </Grid>
            </Grid>

            <Divider sx={{ my: 3 }} />

            {/* Invoice Items */}
            <Typography variant="h6" gutterBottom>
              Items
            </Typography>
            
            <TableContainer sx={{ mb: 3 }}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Description</TableCell>
                    <TableCell align="center">Quantity</TableCell>
                    <TableCell align="right">Rate</TableCell>
                    <TableCell align="right">Amount</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {invoice.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Typography variant="body1">
                          {item.description}
                        </Typography>
                      </TableCell>
                      <TableCell align="center">
                        {item.quantity}
                      </TableCell>
                      <TableCell align="right">
                        {formatCurrency(item.rate)}
                      </TableCell>
                      <TableCell align="right">
                        {formatCurrency(item.amount)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            {/* Totals */}
            <Grid container justifyContent="flex-end">
              <Grid item xs={12} md={4}>
                <Box display="flex" justifyContent="space-between" mb={1}>
                  <Typography variant="body1">
                    Subtotal:
                  </Typography>
                  <Typography variant="body1">
                    {formatCurrency(invoice.subtotal)}
                  </Typography>
                </Box>
                
                {invoice.discountRate > 0 && (
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <Typography variant="body1">
                      Discount ({invoice.discountRate}%):
                    </Typography>
                    <Typography variant="body1">
                      -{formatCurrency(invoice.discountAmount)}
                    </Typography>
                  </Box>
                )}
                
                {invoice.taxRate > 0 && (
                  <Box display="flex" justifyContent="space-between" mb={1}>
                    <Typography variant="body1">
                      Tax ({invoice.taxRate}%):
                    </Typography>
                    <Typography variant="body1">
                      {formatCurrency(invoice.taxAmount)}
                    </Typography>
                  </Box>
                )}
                
                <Divider sx={{ my: 1 }} />
                
                <Box display="flex" justifyContent="space-between">
                  <Typography variant="h6">
                    Total:
                  </Typography>
                  <Typography variant="h6" color="primary">
                    {formatCurrency(invoice.total)}
                  </Typography>
                </Box>
              </Grid>
            </Grid>

            {/* Notes and Terms */}
            {(invoice.notes || invoice.terms) && (
              <>
                <Divider sx={{ my: 3 }} />
                
                {invoice.notes && (
                  <Box mb={2}>
                    <Typography variant="h6" gutterBottom>
                      Notes
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {invoice.notes}
                    </Typography>
                  </Box>
                )}
                
                {invoice.terms && (
                  <Box>
                    <Typography variant="h6" gutterBottom>
                      Terms & Conditions
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {invoice.terms}
                    </Typography>
                  </Box>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Action Menu */}
        <Menu
          anchorEl={menuAnchor}
          open={Boolean(menuAnchor)}
          onClose={handleMenuClose}
        >
          <MenuItem onClick={handleMenuClose}>
            <SendIcon sx={{ mr: 1 }} />
            Send Invoice
          </MenuItem>
          <MenuItem onClick={handleMenuClose}>
            <DeleteIcon sx={{ mr: 1 }} />
            Delete Invoice
          </MenuItem>
        </Menu>

        {/* Payment Dialog */}
        <Dialog open={paymentDialogOpen} onClose={() => setPaymentDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Mark Invoice as Paid</DialogTitle>
          <DialogContent>
            <Box sx={{ pt: 2 }}>
              <TextField
                label="Payment Amount"
                type="number"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                fullWidth
                sx={{ mb: 2 }}
                InputProps={{
                  startAdornment: '$',
                }}
              />
              <TextField
                label="Payment Date"
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                fullWidth
                InputLabelProps={{
                  shrink: true,
                }}
              />
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setPaymentDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleMarkAsPaid} variant="contained">
              Mark as Paid
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Layout>
  );
};

export default InvoiceView;