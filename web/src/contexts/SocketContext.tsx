import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';
import notificationService from '../services/notificationService';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  emit: (event: string, data?: any) => void;
  on: (event: string, callback: (data: any) => void) => void;
  off: (event: string, callback?: (data: any) => void) => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

interface SocketProviderProps {
  children: ReactNode;
}

export const SocketProvider: React.FC<SocketProviderProps> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const { user, token } = useAuth();

  useEffect(() => {
    if (user && token) {
      // Initialize socket connection
      const socketInstance = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001', {
        auth: {
          token,
        },
        transports: ['websocket', 'polling'],
      });

      // Connection event handlers
      socketInstance.on('connect', () => {
        console.log('🔌 Connected to server');
        setIsConnected(true);
        
        // Initialize notification service
        notificationService.initialize(socketInstance);
        
        // Join user-specific room
        if (user?.id && user?.companyId) {
          socketInstance.emit('join', {
            userId: user.id,
            companyId: user.companyId
          });
        }
      });

      socketInstance.on('disconnect', (reason) => {
        console.log('Socket disconnected:', reason);
        setIsConnected(false);
      });

      socketInstance.on('connect_error', (error) => {
        console.error('Socket connection error:', error);
        setIsConnected(false);
      });

      // Notification handlers
      socketInstance.on('notification', (data) => {
        console.log('📱 Notification received:', data);
        notificationService.handleNotification(data);
      });

      socketInstance.on('ticket_updated', (data) => {
        console.log('🎫 Ticket updated:', data);
        notificationService.handleNotification({
          type: 'ticket_updated',
          title: 'Ticket Updated',
          message: `Ticket #${data.ticketNumber} has been updated`,
          data: data,
          priority: 'medium'
        });
      });

      socketInstance.on('ticket_assigned', (data) => {
        console.log('👤 Ticket assigned:', data);
        if (data.assigneeId === user.id) {
          notificationService.handleNotification({
            type: 'ticket_assigned',
            title: 'Ticket Assigned',
            message: `You have been assigned to ticket #${data.ticketNumber}`,
            data: data,
            priority: 'high'
          });
        }
      });

      socketInstance.on('invoice_created', (data) => {
        console.log('📄 Invoice created:', data);
        notificationService.handleNotification({
          type: 'invoice_created',
          title: 'Invoice Created',
          message: `New invoice #${data.invoiceNumber} has been created`,
          data: data,
          priority: 'medium'
        });
      });

      socketInstance.on('payment_received', (data) => {
        console.log('💰 Payment received:', data);
        notificationService.handleNotification({
          type: 'payment_received',
          title: 'Payment Received',
          message: `Payment received for invoice #${data.invoiceNumber}`,
          data: data,
          priority: 'high'
        });
      });

      // User presence handlers
      socketInstance.on('user_online', (data) => {
        console.log('👤 User online:', data);
        // Update user status in UI if needed
      });

      socketInstance.on('user_offline', (data) => {
        console.log('👤 User offline:', data);
        // Update user status in UI if needed
      });

      // Chat/messaging handlers
      socketInstance.on('typing', (data) => {
        console.log('⌨️ User typing:', data);
        // Show typing indicator
      });

      socketInstance.on('stop_typing', (data) => {
        console.log('⌨️ User stopped typing:', data);
        // Hide typing indicator
      });

      // System notifications
      socketInstance.on('system_announcement', (data) => {
        console.log('📢 System announcement:', data);
        notificationService.handleNotification({
          type: 'system_announcement',
          title: 'System Announcement',
          message: data.message,
          data: data,
          priority: 'high'
        });
      });

      socketInstance.on('maintenance_notice', (data) => {
        console.log('🔧 Maintenance notice:', data);
        notificationService.handleNotification({
          type: 'maintenance_notice',
          title: 'Maintenance Notice',
          message: data.message,
          data: data,
          priority: 'high'
        });
      });

      setSocket(socketInstance);

      // Cleanup on unmount
      return () => {
        socketInstance.disconnect();
        setSocket(null);
        setIsConnected(false);
      };
    } else {
      // Disconnect socket if user is not authenticated
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setIsConnected(false);
      }
    }
  }, [user, token]);

  const emit = (event: string, data?: any) => {
    if (socket && isConnected) {
      socket.emit(event, data);
    } else {
      console.warn('Socket not connected. Cannot emit event:', event);
    }
  };

  const on = (event: string, callback: (data: any) => void) => {
    if (socket) {
      socket.on(event, callback);
    }
  };

  const off = (event: string, callback?: (data: any) => void) => {
    if (socket) {
      if (callback) {
        socket.off(event, callback);
      } else {
        socket.off(event);
      }
    }
  };

  const value: SocketContextType = {
    socket,
    isConnected,
    emit,
    on,
    off,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = (): SocketContextType => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};