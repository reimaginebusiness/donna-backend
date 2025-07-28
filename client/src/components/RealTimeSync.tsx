import { useEffect, useState, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Wifi, WifiOff, RefreshCw, AlertCircle } from 'lucide-react';

interface SyncStatus {
  connected: boolean;
  lastSync: Date | null;
  pendingUpdates: number;
  error: string | null;
}

export function RealTimeSync() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    connected: false,
    lastSync: null,
    pendingUpdates: 0,
    error: null
  });
  const [reconnectAttempts, setReconnectAttempts] = useState(0);

  const connectWebSocket = () => {
    if (!user) return;

    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/api/ws`;
      
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        console.log('WebSocket connected');
        setSyncStatus(prev => ({
          ...prev,
          connected: true,
          error: null,
          lastSync: new Date()
        }));
        setReconnectAttempts(0);
        
        // Send authentication after a small delay to ensure connection is ready
        setTimeout(() => {
          if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
              type: 'auth',
              userId: user.id
            }));
          }
        }, 100);
      };

      wsRef.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          handleWebSocketMessage(data);
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      wsRef.current.onclose = (event) => {
        console.log('WebSocket disconnected:', event.code, event.reason);
        setSyncStatus(prev => ({
          ...prev,
          connected: false,
          error: event.reason || 'Connection lost'
        }));
        
        // Attempt to reconnect with exponential backoff
        if (reconnectAttempts < 5) {
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000);
          reconnectTimeoutRef.current = setTimeout(() => {
            setReconnectAttempts(prev => prev + 1);
            connectWebSocket();
          }, delay);
        }
      };

      wsRef.current.onerror = (error) => {
        console.error('WebSocket error:', error);
        setSyncStatus(prev => ({
          ...prev,
          error: 'Connection error'
        }));
      };

    } catch (error) {
      console.error('Failed to create WebSocket connection:', error);
      setSyncStatus(prev => ({
        ...prev,
        error: 'Failed to connect'
      }));
    }
  };

  const handleWebSocketMessage = (data: any) => {
    setSyncStatus(prev => ({
      ...prev,
      lastSync: new Date(),
      pendingUpdates: Math.max(0, prev.pendingUpdates - 1)
    }));

    switch (data.type) {
      case 'cash_entry_update':
        queryClient.invalidateQueries({ queryKey: ['/api/cash-entries'] });
        queryClient.invalidateQueries({ queryKey: ['/api/cash-pulse'] });
        toast({
          title: 'Data Updated',
          description: 'Cash entries have been updated in real-time.',
        });
        break;

      case 'credit_entry_update':
        queryClient.invalidateQueries({ queryKey: ['/api/credit-entries'] });
        toast({
          title: 'Data Updated',
          description: 'Credit entries have been updated.',
        });
        break;

      case 'inventory_update':
        queryClient.invalidateQueries({ queryKey: ['/api/inventory'] });
        queryClient.invalidateQueries({ queryKey: ['/api/stock-tracker'] });
        toast({
          title: 'Inventory Updated',
          description: 'Stock levels have been updated in real-time.',
        });
        break;

      case 'transaction_update':
        queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
        break;

      case 'business_driver_update':
        queryClient.invalidateQueries({ queryKey: ['/api/business-drivers'] });
        break;

      case 'user_suspended':
        if (data.userId === user?.id) {
          toast({
            title: 'Account Suspended',
            description: 'Your account has been suspended. Please contact support.',
            variant: 'destructive',
          });
          // Force logout after a delay
          setTimeout(() => {
            window.location.href = '/auth';
          }, 3000);
        }
        break;

      case 'system_maintenance':
        toast({
          title: 'System Maintenance',
          description: data.message || 'System maintenance in progress.',
          variant: 'destructive',
        });
        break;

      default:
        console.log('Unknown WebSocket message type:', data.type);
    }
  };

  const manualSync = () => {
    setSyncStatus(prev => ({
      ...prev,
      pendingUpdates: prev.pendingUpdates + 1
    }));

    // Invalidate all relevant queries
    queryClient.invalidateQueries({ queryKey: ['/api/cash-entries'] });
    queryClient.invalidateQueries({ queryKey: ['/api/credit-entries'] });
    queryClient.invalidateQueries({ queryKey: ['/api/inventory'] });
    queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
    queryClient.invalidateQueries({ queryKey: ['/api/business-drivers'] });
    
    toast({
      title: 'Manual Sync',
      description: 'Refreshing all data...',
    });
  };

  const reconnect = () => {
    setReconnectAttempts(0);
    connectWebSocket();
  };

  useEffect(() => {
    if (user) {
      connectWebSocket();
    }

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [user]);

  // Don't render anything if user is not logged in
  if (!user) return null;

  return (
    <div className="flex items-center gap-2">
      {/* Connection Status Badge */}
      <Badge 
        variant={syncStatus.connected ? "default" : "destructive"}
        className="flex items-center gap-1"
      >
        {syncStatus.connected ? (
          <Wifi className="h-3 w-3" />
        ) : (
          <WifiOff className="h-3 w-3" />
        )}
        {syncStatus.connected ? 'Live' : 'Offline'}
      </Badge>

      {/* Last Sync Time */}
      {syncStatus.lastSync && (
        <span className="text-xs text-gray-500">
          {syncStatus.lastSync.toLocaleTimeString()}
        </span>
      )}

      {/* Pending Updates Indicator */}
      {syncStatus.pendingUpdates > 0 && (
        <Badge variant="outline" className="text-xs">
          {syncStatus.pendingUpdates} pending
        </Badge>
      )}

      {/* Error State */}
      {syncStatus.error && !syncStatus.connected && (
        <div className="flex items-center gap-1">
          <AlertCircle className="h-3 w-3 text-red-500" />
          <Button
            size="sm"
            variant="ghost"
            onClick={reconnect}
            className="text-xs p-1 h-auto"
          >
            Reconnect
          </Button>
        </div>
      )}

      {/* Manual Sync Button */}
      <Button
        size="sm"
        variant="ghost"
        onClick={manualSync}
        className="p-1 h-auto"
        title="Manual sync"
      >
        <RefreshCw className="h-3 w-3" />
      </Button>
    </div>
  );
}

// Hook for checking online status
export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}