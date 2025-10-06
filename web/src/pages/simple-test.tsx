import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Container, 
  Typography, 
  Button, 
  Card, 
  CardContent, 
  TextField,
  Alert,
  Chip,
  Stack
} from '@mui/material';
import { io, Socket } from 'socket.io-client';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  timestamp: string;
}

export default function SimpleTest() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [testMessage, setTestMessage] = useState('Hello from frontend!');

  useEffect(() => {
    // Initialize socket connection
    const newSocket = io('http://localhost:3001', {
      transports: ['websocket', 'polling'],
    });

    newSocket.on('connect', () => {
      console.log('Connected to server');
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('Disconnected from server');
      setIsConnected(false);
    });

    newSocket.on('notification', (notification: Notification) => {
      console.log('Received notification:', notification);
      setNotifications(prev => [notification, ...prev]);
    });

    newSocket.on('connect_error', (error) => {
      console.error('Connection error:', error);
      setIsConnected(false);
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  const sendTestNotification = () => {
    if (socket && isConnected) {
      const testNotification = {
        title: 'Test Notification',
        message: testMessage,
        type: 'info' as const,
        userId: 'test-user',
      };
      
      socket.emit('test-notification', testNotification);
      console.log('Sent test notification:', testNotification);
    }
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Real-time Notification Test
      </Typography>

      {/* Connection Status */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Connection Status
          </Typography>
          <Chip 
            label={isConnected ? 'Connected' : 'Disconnected'} 
            color={isConnected ? 'success' : 'error'}
            variant="filled"
          />
          {!isConnected && (
            <Alert severity="warning" sx={{ mt: 2 }}>
              Unable to connect to the backend server. Make sure the backend is running on port 3001.
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Test Controls */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Test Controls
          </Typography>
          <Stack spacing={2}>
            <TextField
              label="Test Message"
              value={testMessage}
              onChange={(e) => setTestMessage(e.target.value)}
              fullWidth
              variant="outlined"
            />
            <Box>
              <Button 
                variant="contained" 
                onClick={sendTestNotification}
                disabled={!isConnected}
                sx={{ mr: 2 }}
              >
                Send Test Notification
              </Button>
              <Button 
                variant="outlined" 
                onClick={clearNotifications}
                disabled={notifications.length === 0}
              >
                Clear Notifications
              </Button>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {/* Notifications Display */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Received Notifications ({notifications.length})
          </Typography>
          {notifications.length === 0 ? (
            <Typography color="text.secondary">
              No notifications received yet. Try sending a test notification!
            </Typography>
          ) : (
            <Stack spacing={2}>
              {notifications.map((notification) => (
                <Alert 
                  key={notification.id} 
                  severity={notification.type}
                  variant="outlined"
                >
                  <Typography variant="subtitle2" component="div">
                    {notification.title}
                  </Typography>
                  <Typography variant="body2">
                    {notification.message}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {new Date(notification.timestamp).toLocaleString()}
                  </Typography>
                </Alert>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* Instructions */}
      <Card sx={{ mt: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Instructions
          </Typography>
          <Typography variant="body2" component="div">
            <ol>
              <li>Make sure the backend server is running on port 3001</li>
              <li>Check the connection status above</li>
              <li>Enter a test message and click "Send Test Notification"</li>
              <li>The notification should appear in the list below</li>
              <li>You can also test from the backend API endpoints</li>
            </ol>
          </Typography>
        </CardContent>
      </Card>
    </Container>
  );
}