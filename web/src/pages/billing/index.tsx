import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  Tabs,
  Tab,
  useTheme,
} from '@mui/material';
import {
  Add as AddIcon,
  Receipt as InvoiceIcon,
  Payment as PaymentIcon,
  AccountBalance as BalanceIcon,
  TrendingUp as TrendingUpIcon,
  MoreVert as MoreVertIcon,
  FileDownload as DownloadIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import { useRouter } from 'next/router';
import Layout from '@/components/layout/Layout';
import { useTranslation } from '@/hooks/useTranslation';

interface BillingStats {
  totalInvoices: number;
  totalRevenue: number;
  pendingPayments: number;
  overdueInvoices: number;
  thisMonthRevenue: number;
  lastMonthRevenue: number;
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
      id={`billing-tabpanel-${index}`}
      aria-labelledby={`billing-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

const BillingDashboard: React.FC = () => {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useTranslation();
  
  const [tabValue, setTabValue] = useState(0);
  const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
  const [stats, setStats] = useState<BillingStats>({
    totalInvoices: 0,
    totalRevenue: 0,
    pendingPayments: 0,
    overdueInvoices: 0,
    thisMonthRevenue: 0,
    lastMonthRevenue: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBillingStats();
  }, []);

  const fetchBillingStats = async () => {
    try {
      setLoading(true);
      // TODO: Replace with actual API call
      // const response = await fetch('/api/billing/stats');
      // const data = await response.json();
      
      // Mock data for now
      setTimeout(() => {
        setStats({
          totalInvoices: 156,
          totalRevenue: 45750.00,
          pendingPayments: 12350.00,
          overdueInvoices: 8,
          thisMonthRevenue: 8950.00,
          lastMonthRevenue: 7200.00,
        });
        setLoading(false);
      }, 1000);
    } catch (error) {
      console.error('Error fetching billing stats:', error);
      setLoading(false);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setMenuAnchor(event.currentTarget);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
  };

  const calculateGrowthPercentage = () => {
    if (stats.lastMonthRevenue === 0) return 0;
    return ((stats.thisMonthRevenue - stats.lastMonthRevenue) / stats.lastMonthRevenue) * 100;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const statCards = [
    {
      title: 'Total Revenue',
      value: formatCurrency(stats.totalRevenue),
      icon: <TrendingUpIcon />,
      color: theme.palette.primary.main,
      subtitle: `${stats.totalInvoices} invoices`,
    },
    {
      title: 'Pending Payments',
      value: formatCurrency(stats.pendingPayments),
      icon: <PaymentIcon />,
      color: theme.palette.warning.main,
      subtitle: `${stats.overdueInvoices} overdue`,
    },
    {
      title: 'This Month',
      value: formatCurrency(stats.thisMonthRevenue),
      icon: <BalanceIcon />,
      color: theme.palette.success.main,
      subtitle: `${calculateGrowthPercentage().toFixed(1)}% growth`,
    },
    {
      title: 'Outstanding',
      value: stats.overdueInvoices.toString(),
      icon: <InvoiceIcon />,
      color: theme.palette.error.main,
      subtitle: 'Overdue invoices',
    },
  ];

  return (
    <Layout>
      <Box sx={{ p: 3 }}>
        {/* Header */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h4" component="h1">
            Billing & Invoices
          </Typography>
          <Box display="flex" gap={1}>
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={fetchBillingStats}
              disabled={loading}
            >
              Refresh
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => router.push('/billing/invoices/new')}
            >
              New Invoice
            </Button>
            <IconButton onClick={handleMenuOpen}>
              <MoreVertIcon />
            </IconButton>
            <Menu
              anchorEl={menuAnchor}
              open={Boolean(menuAnchor)}
              onClose={handleMenuClose}
            >
              <MenuItem onClick={handleMenuClose}>
                <DownloadIcon sx={{ mr: 1 }} />
                Export Report
              </MenuItem>
              <MenuItem onClick={handleMenuClose}>
                Settings
              </MenuItem>
            </Menu>
          </Box>
        </Box>

        {/* Stats Cards */}
        <Grid container spacing={3} mb={3}>
          {statCards.map((card, index) => (
            <Grid item xs={12} sm={6} md={3} key={index}>
              <Card>
                <CardContent>
                  <Box display="flex" alignItems="center" mb={2}>
                    <Box
                      sx={{
                        p: 1,
                        borderRadius: 1,
                        backgroundColor: `${card.color}20`,
                        color: card.color,
                        mr: 2,
                      }}
                    >
                      {card.icon}
                    </Box>
                    <Typography variant="h6" component="div">
                      {card.title}
                    </Typography>
                  </Box>
                  <Typography variant="h4" component="div" mb={1}>
                    {loading ? '...' : card.value}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {card.subtitle}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {/* Tabs */}
        <Card>
          <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tabs value={tabValue} onChange={handleTabChange}>
              <Tab label="Recent Invoices" />
              <Tab label="Payments" />
              <Tab label="Clients" />
              <Tab label="Reports" />
            </Tabs>
          </Box>

          <TabPanel value={tabValue} index={0}>
            <Box display="flex" justifyContent="center" alignItems="center" minHeight={200}>
              <Typography variant="h6" color="text.secondary">
                Recent invoices will be displayed here
              </Typography>
            </Box>
          </TabPanel>

          <TabPanel value={tabValue} index={1}>
            <Box display="flex" justifyContent="center" alignItems="center" minHeight={200}>
              <Typography variant="h6" color="text.secondary">
                Payment history will be displayed here
              </Typography>
            </Box>
          </TabPanel>

          <TabPanel value={tabValue} index={2}>
            <Box display="flex" justifyContent="center" alignItems="center" minHeight={200}>
              <Typography variant="h6" color="text.secondary">
                Client billing information will be displayed here
              </Typography>
            </Box>
          </TabPanel>

          <TabPanel value={tabValue} index={3}>
            <Box display="flex" justifyContent="center" alignItems="center" minHeight={200}>
              <Typography variant="h6" color="text.secondary">
                Billing reports and analytics will be displayed here
              </Typography>
            </Box>
          </TabPanel>
        </Card>
      </Box>
    </Layout>
  );
};

export default BillingDashboard;