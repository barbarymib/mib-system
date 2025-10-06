import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Typography,
  Button,
  TextField,
  InputAdornment,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  Avatar,
  Tabs,
  Tab,
} from '@mui/material';
import {
  Search as SearchIcon,
  MoreVert as MoreVertIcon,
  Visibility as ViewIcon,
  Receipt as InvoiceIcon,
  Payment as PaymentIcon,
  AccountBalance as BalanceIcon,
  TrendingUp as TrendingUpIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
} from '@mui/icons-material';
import { useRouter } from 'next/router';
import Layout from '@/components/layout/Layout';
import { useTranslation } from '@/hooks/useTranslation';

interface ClientBalance {
  id: string;
  name: string;
  email: string;
  phone: string;
  totalInvoiced: number;
  totalPaid: number;
  outstandingBalance: number;
  overdueAmount: number;
  lastPaymentDate?: string;
  lastInvoiceDate?: string;
  invoiceCount: number;
  paymentCount: number;
  status: 'active' | 'inactive' | 'overdue';
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`client-tabpanel-${index}`}
      aria-labelledby={`client-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

const ClientBilling: React.FC = () => {
  const router = useRouter();
  const { t } = useTranslation();
  
  const [clients, setClients] = useState<ClientBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [tabValue, setTabValue] = useState(0);
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [selectedClient, setSelectedClient] = useState<ClientBalance | null>(null);
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);

  useEffect(() => {
    fetchClientBalances();
  }, []);

  const fetchClientBalances = async () => {
    try {
      setLoading(true);
      // TODO: Replace with actual API call
      // const response = await fetch('/api/clients/balances');
      // const data = await response.json();
      
      // Mock data for now
      setTimeout(() => {
        const mockClients: ClientBalance[] = [
          {
            id: '1',
            name: 'Acme Corporation',
            email: 'billing@acme.com',
            phone: '+1 (555) 123-4567',
            totalInvoiced: 15750.00,
            totalPaid: 12500.00,
            outstandingBalance: 3250.00,
            overdueAmount: 0,
            lastPaymentDate: '2024-01-15',
            lastInvoiceDate: '2024-01-20',
            invoiceCount: 8,
            paymentCount: 6,
            status: 'active',
          },
          {
            id: '2',
            name: 'Tech Solutions Ltd',
            email: 'accounts@techsolutions.com',
            phone: '+1 (555) 987-6543',
            totalInvoiced: 8900.00,
            totalPaid: 8900.00,
            outstandingBalance: 0,
            overdueAmount: 0,
            lastPaymentDate: '2024-01-18',
            lastInvoiceDate: '2024-01-10',
            invoiceCount: 5,
            paymentCount: 5,
            status: 'active',
          },
          {
            id: '3',
            name: 'Global Industries',
            email: 'finance@global.com',
            phone: '+1 (555) 456-7890',
            totalInvoiced: 22400.00,
            totalPaid: 18200.00,
            outstandingBalance: 4200.00,
            overdueAmount: 1800.00,
            lastPaymentDate: '2024-01-05',
            lastInvoiceDate: '2024-01-25',
            invoiceCount: 12,
            paymentCount: 9,
            status: 'overdue',
          },
          {
            id: '4',
            name: 'StartupXYZ',
            email: 'admin@startupxyz.com',
            phone: '+1 (555) 321-0987',
            totalInvoiced: 3200.00,
            totalPaid: 2250.00,
            outstandingBalance: 950.00,
            overdueAmount: 0,
            lastPaymentDate: '2024-01-12',
            lastInvoiceDate: '2024-01-22',
            invoiceCount: 3,
            paymentCount: 2,
            status: 'active',
          },
        ];
        setClients(mockClients);
        setLoading(false);
      }, 1000);
    } catch (error) {
      console.error('Error fetching client balances:', error);
      setLoading(false);
    }
  };

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
    setPage(0);
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, client: ClientBalance) => {
    setMenuAnchor(event.currentTarget);
    setSelectedClient(client);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
    setSelectedClient(null);
  };

  const handleViewDetails = () => {
    setDetailsDialogOpen(true);
    handleMenuClose();
  };

  const getStatusColor = (status: ClientBalance['status']) => {
    switch (status) {
      case 'active':
        return 'success';
      case 'overdue':
        return 'error';
      case 'inactive':
        return 'default';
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

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const filteredClients = clients.filter(client => {
    const matchesSearch = 
      client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      client.email.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesTab = 
      tabValue === 0 || // All clients
      (tabValue === 1 && client.outstandingBalance > 0) || // Outstanding
      (tabValue === 2 && client.overdueAmount > 0) || // Overdue
      (tabValue === 3 && client.outstandingBalance === 0); // Paid up
    
    return matchesSearch && matchesTab;
  });

  const paginatedClients = filteredClients.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  // Calculate summary stats
  const totalOutstanding = clients.reduce((sum, client) => sum + client.outstandingBalance, 0);
  const totalOverdue = clients.reduce((sum, client) => sum + client.overdueAmount, 0);
  const totalInvoiced = clients.reduce((sum, client) => sum + client.totalInvoiced, 0);
  const totalPaid = clients.reduce((sum, client) => sum + client.totalPaid, 0);

  return (
    <Layout>
      <Box sx={{ p: 3 }}>
        {/* Header */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" component="h1">
            Client Billing
          </Typography>
          <Button
            variant="contained"
            startIcon={<InvoiceIcon />}
            onClick={() => router.push('/billing/invoices/new')}
          >
            New Invoice
          </Button>
        </Box>

        {/* Summary Cards */}
        <Grid container spacing={3} mb={3}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <Box sx={{ p: 2, display: 'flex', alignItems: 'center' }}>
                <Box
                  sx={{
                    p: 1,
                    borderRadius: 1,
                    backgroundColor: 'primary.light',
                    color: 'primary.contrastText',
                    mr: 2,
                  }}
                >
                  <TrendingUpIcon />
                </Box>
                <Box>
                  <Typography variant="h6">
                    {formatCurrency(totalInvoiced)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Invoiced
                  </Typography>
                </Box>
              </Box>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <Box sx={{ p: 2, display: 'flex', alignItems: 'center' }}>
                <Box
                  sx={{
                    p: 1,
                    borderRadius: 1,
                    backgroundColor: 'success.light',
                    color: 'success.contrastText',
                    mr: 2,
                  }}
                >
                  <PaymentIcon />
                </Box>
                <Box>
                  <Typography variant="h6">
                    {formatCurrency(totalPaid)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Paid
                  </Typography>
                </Box>
              </Box>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <Box sx={{ p: 2, display: 'flex', alignItems: 'center' }}>
                <Box
                  sx={{
                    p: 1,
                    borderRadius: 1,
                    backgroundColor: 'warning.light',
                    color: 'warning.contrastText',
                    mr: 2,
                  }}
                >
                  <BalanceIcon />
                </Box>
                <Box>
                  <Typography variant="h6">
                    {formatCurrency(totalOutstanding)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Outstanding
                  </Typography>
                </Box>
              </Box>
            </Card>
          </Grid>
          
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <Box sx={{ p: 2, display: 'flex', alignItems: 'center' }}>
                <Box
                  sx={{
                    p: 1,
                    borderRadius: 1,
                    backgroundColor: 'error.light',
                    color: 'error.contrastText',
                    mr: 2,
                  }}
                >
                  <InvoiceIcon />
                </Box>
                <Box>
                  <Typography variant="h6">
                    {formatCurrency(totalOverdue)}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Overdue
                  </Typography>
                </Box>
              </Box>
            </Card>
          </Grid>
        </Grid>

        {/* Filters and Search */}
        <Card sx={{ mb: 3 }}>
          <Box sx={{ p: 2 }}>
            <TextField
              placeholder="Search clients..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
              sx={{ minWidth: 300 }}
            />
          </Box>
          
          <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tabs value={tabValue} onChange={handleTabChange}>
              <Tab label={`All Clients (${clients.length})`} />
              <Tab label={`Outstanding (${clients.filter(c => c.outstandingBalance > 0).length})`} />
              <Tab label={`Overdue (${clients.filter(c => c.overdueAmount > 0).length})`} />
              <Tab label={`Paid Up (${clients.filter(c => c.outstandingBalance === 0).length})`} />
            </Tabs>
          </Box>
        </Card>

        {/* Client Table */}
        <Card>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Client</TableCell>
                  <TableCell align="right">Total Invoiced</TableCell>
                  <TableCell align="right">Total Paid</TableCell>
                  <TableCell align="right">Outstanding</TableCell>
                  <TableCell align="right">Overdue</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Last Payment</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center">
                      <Typography>Loading...</Typography>
                    </TableCell>
                  </TableRow>
                ) : paginatedClients.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center">
                      <Typography>No clients found</Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedClients.map((client) => (
                    <TableRow key={client.id} hover>
                      <TableCell>
                        <Box display="flex" alignItems="center" gap={2}>
                          <Avatar sx={{ bgcolor: 'primary.main' }}>
                            {getInitials(client.name)}
                          </Avatar>
                          <Box>
                            <Typography variant="body1" fontWeight="medium">
                              {client.name}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {client.email}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" fontWeight="medium">
                          {formatCurrency(client.totalInvoiced)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {client.invoiceCount} invoices
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography variant="body2" fontWeight="medium">
                          {formatCurrency(client.totalPaid)}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {client.paymentCount} payments
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography 
                          variant="body2" 
                          fontWeight="medium"
                          color={client.outstandingBalance > 0 ? 'warning.main' : 'text.primary'}
                        >
                          {formatCurrency(client.outstandingBalance)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Typography 
                          variant="body2" 
                          fontWeight="medium"
                          color={client.overdueAmount > 0 ? 'error.main' : 'text.primary'}
                        >
                          {formatCurrency(client.overdueAmount)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={client.status.toUpperCase()}
                          color={getStatusColor(client.status)}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {formatDate(client.lastPaymentDate)}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          onClick={(e) => handleMenuOpen(e, client)}
                        >
                          <MoreVertIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
          
          <TablePagination
            rowsPerPageOptions={[5, 10, 25]}
            component="div"
            count={filteredClients.length}
            rowsPerPage={rowsPerPage}
            page={page}
            onPageChange={handleChangePage}
            onRowsPerPageChange={handleChangeRowsPerPage}
          />
        </Card>

        {/* Action Menu */}
        <Menu
          anchorEl={menuAnchor}
          open={Boolean(menuAnchor)}
          onClose={handleMenuClose}
        >
          <MenuItem onClick={handleViewDetails}>
            <ViewIcon sx={{ mr: 1 }} />
            View Details
          </MenuItem>
          <MenuItem onClick={handleMenuClose}>
            <InvoiceIcon sx={{ mr: 1 }} />
            Create Invoice
          </MenuItem>
          <MenuItem onClick={handleMenuClose}>
            <EmailIcon sx={{ mr: 1 }} />
            Send Statement
          </MenuItem>
        </Menu>

        {/* Client Details Dialog */}
        <Dialog 
          open={detailsDialogOpen} 
          onClose={() => setDetailsDialogOpen(false)}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle>
            Client Details - {selectedClient?.name}
          </DialogTitle>
          <DialogContent>
            {selectedClient && (
              <Grid container spacing={3} sx={{ pt: 2 }}>
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>
                    Contact Information
                  </Typography>
                  <Box mb={2}>
                    <Typography variant="body2" color="text.secondary">
                      Email
                    </Typography>
                    <Typography variant="body1">
                      {selectedClient.email}
                    </Typography>
                  </Box>
                  <Box mb={2}>
                    <Typography variant="body2" color="text.secondary">
                      Phone
                    </Typography>
                    <Typography variant="body1">
                      {selectedClient.phone}
                    </Typography>
                  </Box>
                </Grid>
                
                <Grid item xs={12} md={6}>
                  <Typography variant="h6" gutterBottom>
                    Billing Summary
                  </Typography>
                  <Box mb={2}>
                    <Typography variant="body2" color="text.secondary">
                      Total Invoiced
                    </Typography>
                    <Typography variant="body1">
                      {formatCurrency(selectedClient.totalInvoiced)}
                    </Typography>
                  </Box>
                  <Box mb={2}>
                    <Typography variant="body2" color="text.secondary">
                      Total Paid
                    </Typography>
                    <Typography variant="body1">
                      {formatCurrency(selectedClient.totalPaid)}
                    </Typography>
                  </Box>
                  <Box mb={2}>
                    <Typography variant="body2" color="text.secondary">
                      Outstanding Balance
                    </Typography>
                    <Typography variant="body1" color="warning.main">
                      {formatCurrency(selectedClient.outstandingBalance)}
                    </Typography>
                  </Box>
                  {selectedClient.overdueAmount > 0 && (
                    <Box mb={2}>
                      <Typography variant="body2" color="text.secondary">
                        Overdue Amount
                      </Typography>
                      <Typography variant="body1" color="error.main">
                        {formatCurrency(selectedClient.overdueAmount)}
                      </Typography>
                    </Box>
                  )}
                </Grid>
              </Grid>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDetailsDialogOpen(false)}>
              Close
            </Button>
            <Button variant="contained">
              Create Invoice
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Layout>
  );
};

export default ClientBilling;