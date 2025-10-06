import React, { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Alert,
  Divider,
  Chip
} from '@mui/material';
import { Send, Notifications, Campaign, Warning } from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import { toast } from 'react-hot-toast';

interface NotificationForm {
  type: string;
  targetType: 'user' | 'company' | 'role' | 'all';
  targetId: string;
  title: string;
  message: string;
  priority: 'high' | 'medium' | 'low';
}

const TestNotifications: React.FC = () => {
  const { user } = useAuth();
  const { socket, isConnected } = useSocket();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState<NotificationForm>({
    type: 'general',
    targetType: 'all',
    targetId: '',
    title: '',
    message: '',
    priority: 'medium'
  });

  const handleInputChange = (field: keyof NotificationForm, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const sendTestNotification = async () => {
    if (!form.title || !form.message) {
      toast.error('Title and message are required');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/v1/notifications/send-test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(form)
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(data.message || 'Notification sent successfully!');
        // Reset form
        setForm({
          type: 'general',
          targetType: 'all',
          targetId: '',
          title: '',
          message: '',
          priority: 'medium'
        });
      } else {
        toast.error(data.error || 'Failed to send notification');
      }
    } catch (error) {
      console.error('Error sending notification:', error);
      toast.error('Failed to send notification');
    } finally {
      setLoading(false);
    }
  };

  const sendSystemAnnouncement = async () => {
    if (!form.title || !form.message) {
      toast.error('Title and message are required');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/v1/notifications/send-system-announcement', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          title: form.title,
          message: form.message,
          priority: form.priority,
          targetType: form.targetType,
          targetId: form.targetId
        })
      });

      const data = await response.json();

      if (response.ok) {
        toast.success(data.message || 'System announcement sent successfully!');
        // Reset form
        setForm({
          type: 'general',
          targetType: 'all',
          targetId: '',
          title: '',
          message: '',
          priority: 'medium'
        });
      } else {
        toast.error(data.error || 'Failed to send system announcement');
      }
    } catch (error) {
      console.error('Error sending system announcement:', error);
      toast.error('Failed to send system announcement');
    } finally {
      setLoading(false);
    }
  };

  const sendQuickTest = (type: string, title: string, message: string) => {
    const testForm = {
      ...form,
      type,
      title,
      message,
      targetType: 'all' as const
    };

    fetch('/api/v1/notifications/send-test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(testForm)
    }).then(response => response.json())
      .then(data => {
        if (data.success) {
          toast.success('Quick test notification sent!');
        } else {
          toast.error(data.error || 'Failed to send notification');
        }
      })
      .catch(error => {
        console.error('Error:', error);
        toast.error('Failed to send notification');
      });
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Real-time Notifications Test
      </Typography>

      {/* Connection Status */}
      <Alert 
        severity={isConnected ? 'success' : 'warning'} 
        sx={{ mb: 3 }}
        icon={<Notifications />}
      >
        Socket.IO Status: {isConnected ? 'Connected' : 'Disconnected'}
        {user && (
          <Typography variant="body2" sx={{ mt: 1 }}>
            Logged in as: {user.firstName} {user.lastName} ({user.role})
          </Typography>
        )}
      </Alert>

      <Grid container spacing={3}>
        {/* Quick Test Buttons */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Quick Tests
              </Typography>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <Button
                  variant="outlined"
                  startIcon={<Notifications />}
                  onClick={() => sendQuickTest('info', 'Test Info', 'This is a test information notification')}
                >
                  Test Info
                </Button>
                <Button
                  variant="outlined"
                  color="success"
                  startIcon={<Notifications />}
                  onClick={() => sendQuickTest('success', 'Test Success', 'This is a test success notification')}
                >
                  Test Success
                </Button>
                <Button
                  variant="outlined"
                  color="warning"
                  startIcon={<Warning />}
                  onClick={() => sendQuickTest('warning', 'Test Warning', 'This is a test warning notification')}
                >
                  Test Warning
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<Warning />}
                  onClick={() => sendQuickTest('error', 'Test Error', 'This is a test error notification')}
                >
                  Test Error
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Custom Notification Form */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Custom Notification
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Notification Type"
                    value={form.type}
                    onChange={(e) => handleInputChange('type', e.target.value)}
                    placeholder="e.g., general, ticket, invoice"
                  />
                </Grid>
                
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Priority</InputLabel>
                    <Select
                      value={form.priority}
                      label="Priority"
                      onChange={(e) => handleInputChange('priority', e.target.value)}
                    >
                      <MenuItem value="low">Low</MenuItem>
                      <MenuItem value="medium">Medium</MenuItem>
                      <MenuItem value="high">High</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>Target Type</InputLabel>
                    <Select
                      value={form.targetType}
                      label="Target Type"
                      onChange={(e) => handleInputChange('targetType', e.target.value)}
                    >
                      <MenuItem value="all">All Users</MenuItem>
                      <MenuItem value="company">Company</MenuItem>
                      <MenuItem value="role">Role</MenuItem>
                      <MenuItem value="user">Specific User</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Target ID"
                    value={form.targetId}
                    onChange={(e) => handleInputChange('targetId', e.target.value)}
                    placeholder={
                      form.targetType === 'user' ? 'User ID' :
                      form.targetType === 'company' ? 'Company ID (optional)' :
                      form.targetType === 'role' ? 'Role name' : 'Not required'
                    }
                    disabled={form.targetType === 'all'}
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Title"
                    value={form.title}
                    onChange={(e) => handleInputChange('title', e.target.value)}
                    placeholder="Notification title"
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    rows={3}
                    label="Message"
                    value={form.message}
                    onChange={(e) => handleInputChange('message', e.target.value)}
                    placeholder="Notification message"
                  />
                </Grid>

                <Grid item xs={12}>
                  <Box sx={{ display: 'flex', gap: 2 }}>
                    <Button
                      variant="contained"
                      startIcon={<Send />}
                      onClick={sendTestNotification}
                      disabled={loading || !isConnected}
                    >
                      Send Test Notification
                    </Button>
                    
                    {user && ['super_admin', 'company_admin'].includes(user.role) && (
                      <Button
                        variant="contained"
                        color="warning"
                        startIcon={<Campaign />}
                        onClick={sendSystemAnnouncement}
                        disabled={loading || !isConnected}
                      >
                        Send System Announcement
                      </Button>
                    )}
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Information Panel */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Information
              </Typography>
              
              <Typography variant="body2" paragraph>
                This page allows you to test the real-time notification system.
              </Typography>

              <Divider sx={{ my: 2 }} />

              <Typography variant="subtitle2" gutterBottom>
                Notification Types:
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
                <Chip label="info" size="small" color="info" />
                <Chip label="success" size="small" color="success" />
                <Chip label="warning" size="small" color="warning" />
                <Chip label="error" size="small" color="error" />
                <Chip label="ticket_updated" size="small" />
                <Chip label="invoice_created" size="small" />
                <Chip label="system_announcement" size="small" />
              </Box>

              <Typography variant="subtitle2" gutterBottom>
                Target Types:
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Chip label="all - All connected users" size="small" variant="outlined" />
                <Chip label="company - Users in specific company" size="small" variant="outlined" />
                <Chip label="role - Users with specific role" size="small" variant="outlined" />
                <Chip label="user - Specific user by ID" size="small" variant="outlined" />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default TestNotifications;