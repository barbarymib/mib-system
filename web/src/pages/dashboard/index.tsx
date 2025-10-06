import React, { useState, useEffect } from 'react';
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Avatar,
  IconButton,
  Button,
  Chip,
  LinearProgress,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Divider,
  useTheme,
} from '@mui/material';
import {
  TrendingUp as TrendingUpIcon,
  TrendingDown as TrendingDownIcon,
  ConfirmationNumber as TicketIcon,
  Receipt as InvoiceIcon,
  People as UsersIcon,
  AttachMoney as RevenueIcon,
  Refresh as RefreshIcon,
  MoreVert as MoreIcon,
  CheckCircle as CompletedIcon,
  Schedule as PendingIcon,
  Error as OverdueIcon,
} from '@mui/icons-material';
import { useRouter } from 'next/router';
import Layout from '@/components/layout/Layout';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/contexts/LanguageContext';

interface DashboardStats {
  tickets: {
    total: number;
    open: number;
    inProgress: number;
    completed: number;
    overdue: number;
    trend: number;
  };
  revenue: {
    total: number;
    thisMonth: number;
    lastMonth: number;
    trend: number;
  };
  invoices: {
    total: number;
    paid: number;
    pending: number;
    overdue: number;
    trend: number;
  };
  users: {
    total: number;
    active: number;
    inactive: number;
    trend: number;
  };
}

interface RecentActivity {
  id: string;
  type: 'ticket' | 'invoice' | 'user' | 'payment';
  title: string;
  description: string;
  timestamp: string;
  user: {
    name: string;
    avatar?: string;
  };
}

const Dashboard: React.FC = () => {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useLanguage();

  const [stats, setStats] = useState<DashboardStats>({
    tickets: {
      total: 156,
      open: 23,
      inProgress: 45,
      completed: 88,
      overdue: 5,
      trend: 12.5,
    },
    revenue: {
      total: 125000,
      thisMonth: 15000,
      lastMonth: 13500,
      trend: 11.1,
    },
    invoices: {
      total: 89,
      paid: 67,
      pending: 18,
      overdue: 4,
      trend: -2.3,
    },
    users: {
      total: 45,
      active: 42,
      inactive: 3,
      trend: 8.7,
    },
  });

  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([
    {
      id: '1',
      type: 'ticket',
      title: 'New ticket created',
      description: 'TK-001: Network connectivity issue',
      timestamp: '2 minutes ago',
      user: {
        name: 'John Doe',
        avatar: '',
      },
    },
    {
      id: '2',
      type: 'payment',
      title: 'Payment received',
      description: 'Invoice INV-045 - $2,500',
      timestamp: '15 minutes ago',
      user: {
        name: 'Jane Smith',
        avatar: '',
      },
    },
    {
      id: '3',
      type: 'ticket',
      title: 'Ticket completed',
      description: 'TK-098: Software installation',
      timestamp: '1 hour ago',
      user: {
        name: 'Mike Johnson',
        avatar: '',
      },
    },
    {
      id: '4',
      type: 'user',
      title: 'New user registered',
      description: 'Sarah Wilson joined the team',
      timestamp: '2 hours ago',
      user: {
        name: 'Admin',
        avatar: '',
      },
    },
  ]);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Load dashboard data
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // TODO: Implement API calls to fetch real data
      // const response = await dashboardService.getStats();
      // setStats(response.data);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'ticket':
        return <TicketIcon color="primary" />;
      case 'invoice':
        return <InvoiceIcon color="secondary" />;
      case 'payment':
        return <RevenueIcon color="success" />;
      case 'user':
        return <UsersIcon color="info" />;
      default:
        return <TicketIcon />;
    }
  };

  const StatCard: React.FC<{
    title: string;
    value: string | number;
    subtitle?: string;
    trend?: number;
    icon: React.ReactNode;
    color: string;
    onClick?: () => void;
  }> = ({ title, value, subtitle, trend, icon, color, onClick }) => (
    <Card 
      sx={{ 
        height: '100%',
        cursor: onClick ? 'pointer' : 'default',
        '&:hover': onClick ? { boxShadow: 4 } : {},
      }}
      onClick={onClick}
    >
      <CardContent>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box>
            <Typography color="textSecondary" gutterBottom variant="body2">
              {title}
            </Typography>
            <Typography variant="h4" component="div">
              {value}
            </Typography>
            {subtitle && (
              <Typography variant="body2" color="textSecondary">
                {subtitle}
              </Typography>
            )}
            {trend !== undefined && (
              <Box display="flex" alignItems="center" mt={1}>
                {trend > 0 ? (
                  <TrendingUpIcon color="success" fontSize="small" />
                ) : (
                  <TrendingDownIcon color="error" fontSize="small" />
                )}
                <Typography
                  variant="body2"
                  color={trend > 0 ? 'success.main' : 'error.main'}
                  sx={{ ml: 0.5 }}
                >
                  {Math.abs(trend)}%
                </Typography>
              </Box>
            )}
          </Box>
          <Avatar sx={{ bgcolor: color, width: 56, height: 56 }}>
            {icon}
          </Avatar>
        </Box>
      </CardContent>
    </Card>
  );

  return (
    <Layout>
      <Box>
        {/* Header */}
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Box>
            <Typography variant="h4" gutterBottom>
              {t('dashboard.welcome')}, {user?.firstName}!
            </Typography>
            <Typography variant="body1" color="textSecondary">
              {t('dashboard.overview')}
            </Typography>
          </Box>
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={loadDashboardData}
            disabled={loading}
          >
            {t('common.refresh')}
          </Button>
        </Box>

        {loading && <LinearProgress sx={{ mb: 2 }} />}

        {/* Stats Cards */}
        <Grid container spacing={3} mb={3}>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title={t('dashboard.totalTickets')}
              value={stats.tickets.total}
              subtitle={`${stats.tickets.open} ${t('dashboard.open')}`}
              trend={stats.tickets.trend}
              icon={<TicketIcon />}
              color={theme.palette.primary.main}
              onClick={() => router.push('/tickets')}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title={t('dashboard.totalRevenue')}
              value={formatCurrency(stats.revenue.total)}
              subtitle={`${formatCurrency(stats.revenue.thisMonth)} ${t('dashboard.thisMonth')}`}
              trend={stats.revenue.trend}
              icon={<RevenueIcon />}
              color={theme.palette.success.main}
              onClick={() => router.push('/billing')}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title={t('dashboard.totalInvoices')}
              value={stats.invoices.total}
              subtitle={`${stats.invoices.pending} ${t('dashboard.pending')}`}
              trend={stats.invoices.trend}
              icon={<InvoiceIcon />}
              color={theme.palette.secondary.main}
              onClick={() => router.push('/billing/invoices')}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title={t('dashboard.totalUsers')}
              value={stats.users.total}
              subtitle={`${stats.users.active} ${t('dashboard.active')}`}
              trend={stats.users.trend}
              icon={<UsersIcon />}
              color={theme.palette.info.main}
              onClick={() => router.push('/users')}
            />
          </Grid>
        </Grid>

        <Grid container spacing={3}>
          {/* Ticket Status Overview */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography variant="h6">
                    {t('dashboard.ticketStatus')}
                  </Typography>
                  <IconButton size="small">
                    <MoreIcon />
                  </IconButton>
                </Box>
                
                <Box mb={2}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                    <Typography variant="body2">
                      {t('dashboard.completed')}
                    </Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {stats.tickets.completed}
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={(stats.tickets.completed / stats.tickets.total) * 100}
                    color="success"
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Box>

                <Box mb={2}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                    <Typography variant="body2">
                      {t('dashboard.inProgress')}
                    </Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {stats.tickets.inProgress}
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={(stats.tickets.inProgress / stats.tickets.total) * 100}
                    color="primary"
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Box>

                <Box mb={2}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                    <Typography variant="body2">
                      {t('dashboard.open')}
                    </Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {stats.tickets.open}
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={(stats.tickets.open / stats.tickets.total) * 100}
                    color="warning"
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Box>

                <Box>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                    <Typography variant="body2">
                      {t('dashboard.overdue')}
                    </Typography>
                    <Typography variant="body2" fontWeight="bold">
                      {stats.tickets.overdue}
                    </Typography>
                  </Box>
                  <LinearProgress
                    variant="determinate"
                    value={(stats.tickets.overdue / stats.tickets.total) * 100}
                    color="error"
                    sx={{ height: 8, borderRadius: 4 }}
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Recent Activity */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardContent>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography variant="h6">
                    {t('dashboard.recentActivity')}
                  </Typography>
                  <Button
                    size="small"
                    onClick={() => router.push('/activity')}
                  >
                    {t('common.viewAll')}
                  </Button>
                </Box>
                
                <List disablePadding>
                  {recentActivity.map((activity, index) => (
                    <React.Fragment key={activity.id}>
                      <ListItem disablePadding>
                        <ListItemAvatar>
                          <Avatar sx={{ width: 32, height: 32 }}>
                            {getActivityIcon(activity.type)}
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={activity.title}
                          secondary={
                            <Box>
                              <Typography variant="body2" color="textSecondary">
                                {activity.description}
                              </Typography>
                              <Typography variant="caption" color="textSecondary">
                                {activity.timestamp} • {activity.user.name}
                              </Typography>
                            </Box>
                          }
                        />
                      </ListItem>
                      {index < recentActivity.length - 1 && <Divider />}
                    </React.Fragment>
                  ))}
                </List>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Box>
    </Layout>
  );
};

export default Dashboard;