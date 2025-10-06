import React, { useState, ReactNode } from 'react';
import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Menu,
  MenuItem,
  Badge,
  Tooltip,
  useTheme,
  useMediaQuery,
  Divider,
  Chip,
} from '@mui/material';
import {
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  ConfirmationNumber as TicketIcon,
  Receipt as BillingIcon,
  People as UsersIcon,
  Settings as SettingsIcon,
  Notifications as NotificationsIcon,
  AccountCircle as AccountIcon,
  Logout as LogoutIcon,
  LightMode as LightModeIcon,
  DarkMode as DarkModeIcon,
  Language as LanguageIcon,
  ChevronLeft as ChevronLeftIcon,
  Business as CompanyIcon,
  Analytics as AnalyticsIcon,
} from '@mui/icons-material';
import { useRouter } from 'next/router';
import { useAuth } from '@/hooks/useAuth';
import { useTheme as useCustomTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useSocket } from '@/contexts/SocketContext';
import NotificationCenter from '../common/NotificationCenter';

interface LayoutProps {
  children: ReactNode;
}

const drawerWidth = 280;

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const theme = useTheme();
  const router = useRouter();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  
  const { user, logout } = useAuth();
  const { mode, toggleMode } = useCustomTheme();
  const { language, setLanguage, t } = useLanguage();
  const { isConnected } = useSocket();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuAnchor, setUserMenuAnchor] = useState<null | HTMLElement>(null);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleUserMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setUserMenuAnchor(event.currentTarget);
  };

  const handleUserMenuClose = () => {
    setUserMenuAnchor(null);
  };

  const handleLogout = async () => {
    handleUserMenuClose();
    await logout();
    router.push('/auth/login');
  };

  const handleLanguageToggle = () => {
    setLanguage(language === 'en' ? 'ar' : 'en');
  };

  const navigationItems = [
    {
      text: t('navigation.dashboard'),
      icon: <DashboardIcon />,
      path: '/dashboard',
      roles: ['super_admin', 'company_admin', 'manager', 'technician', 'user'],
    },
    {
      text: t('navigation.tickets'),
      icon: <TicketIcon />,
      path: '/tickets',
      roles: ['super_admin', 'company_admin', 'manager', 'technician', 'user'],
    },
    {
      text: t('navigation.billing'),
      icon: <BillingIcon />,
      path: '/billing',
      roles: ['super_admin', 'company_admin', 'manager'],
    },
    {
      text: t('navigation.users'),
      icon: <UsersIcon />,
      path: '/users',
      roles: ['super_admin', 'company_admin', 'manager'],
    },
    {
      text: t('navigation.analytics'),
      icon: <AnalyticsIcon />,
      path: '/analytics',
      roles: ['super_admin', 'company_admin', 'manager'],
    },
    {
      text: t('navigation.company'),
      icon: <CompanyIcon />,
      path: '/company',
      roles: ['super_admin', 'company_admin'],
    },
    {
      text: t('navigation.settings'),
      icon: <SettingsIcon />,
      path: '/settings',
      roles: ['super_admin', 'company_admin', 'manager', 'technician', 'user'],
    },
  ];

  const filteredNavigationItems = navigationItems.filter(item =>
    item.roles.includes(user?.role || 'user')
  );

  const drawer = (
    <Box>
      <Toolbar>
        <Box display="flex" alignItems="center" width="100%">
          <Avatar
            src={user?.company?.logo}
            sx={{ width: 32, height: 32, mr: 2 }}
          >
            {user?.company?.name?.charAt(0)}
          </Avatar>
          <Box flex={1}>
            <Typography variant="h6" noWrap>
              {user?.company?.name}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {user?.company?.code}
            </Typography>
          </Box>
          {!isMobile && (
            <IconButton onClick={handleDrawerToggle} size="small">
              <ChevronLeftIcon />
            </IconButton>
          )}
        </Box>
      </Toolbar>
      <Divider />
      
      <List>
        {filteredNavigationItems.map((item) => (
          <ListItem key={item.path} disablePadding>
            <ListItemButton
              selected={router.pathname === item.path}
              onClick={() => {
                router.push(item.path);
                if (isMobile) {
                  setMobileOpen(false);
                }
              }}
              sx={{
                minHeight: 48,
                px: 2.5,
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 0,
                  mr: 3,
                  justifyContent: 'center',
                }}
              >
                {item.icon}
              </ListItemIcon>
              <ListItemText primary={item.text} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>

      <Box sx={{ position: 'absolute', bottom: 16, left: 16, right: 16 }}>
        <Divider sx={{ mb: 2 }} />
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Chip
            label={isConnected ? t('common.online') : t('common.offline')}
            color={isConnected ? 'success' : 'error'}
            size="small"
            variant="outlined"
          />
          <Typography variant="caption" color="text.secondary">
            v1.0.0
          </Typography>
        </Box>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar
        position="fixed"
        sx={{
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>

          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
            {t(`navigation.${router.pathname.split('/')[1]}`) || t('navigation.dashboard')}
          </Typography>

          <Box display="flex" alignItems="center" gap={1}>
            <Tooltip title={t('common.toggleLanguage')}>
              <IconButton color="inherit" onClick={handleLanguageToggle}>
                <LanguageIcon />
              </IconButton>
            </Tooltip>

            <Tooltip title={t('common.toggleTheme')}>
              <IconButton color="inherit" onClick={toggleMode}>
                {mode === 'light' ? <DarkModeIcon /> : <LightModeIcon />}
              </IconButton>
            </Tooltip>

            <Tooltip title={t('common.notifications')}>
              <NotificationCenter />
            </Tooltip>

            <Tooltip title={t('common.account')}>
              <IconButton color="inherit" onClick={handleUserMenuOpen}>
                <Avatar
                  src={user?.avatar}
                  sx={{ width: 32, height: 32 }}
                >
                  {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
                </Avatar>
              </IconButton>
            </Tooltip>
          </Box>
        </Toolbar>
      </AppBar>

      <Box
        component="nav"
        sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
            },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': {
              boxSizing: 'border-box',
              width: drawerWidth,
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { md: `calc(100% - ${drawerWidth}px)` },
          minHeight: '100vh',
          backgroundColor: 'background.default',
        }}
      >
        <Toolbar />
        {children}
      </Box>

      {/* User Menu */}
      <Menu
        anchorEl={userMenuAnchor}
        open={Boolean(userMenuAnchor)}
        onClose={handleUserMenuClose}
        onClick={handleUserMenuClose}
        PaperProps={{
          elevation: 0,
          sx: {
            overflow: 'visible',
            filter: 'drop-shadow(0px 2px 8px rgba(0,0,0,0.32))',
            mt: 1.5,
            '& .MuiAvatar-root': {
              width: 32,
              height: 32,
              ml: -0.5,
              mr: 1,
            },
          },
        }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        <MenuItem onClick={() => router.push('/profile')}>
          <AccountIcon sx={{ mr: 2 }} />
          {t('common.profile')}
        </MenuItem>
        <MenuItem onClick={() => router.push('/settings')}>
          <SettingsIcon sx={{ mr: 2 }} />
          {t('common.settings')}
        </MenuItem>
        <Divider />
        <MenuItem onClick={handleLogout}>
          <LogoutIcon sx={{ mr: 2 }} />
          {t('common.logout')}
        </MenuItem>
      </Menu>


    </Box>
  );
};

export default Layout;