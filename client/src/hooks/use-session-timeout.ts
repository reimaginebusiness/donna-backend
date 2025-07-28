import { useEffect, useCallback, useRef } from 'react';
import { useAuth } from './use-auth';
import { useToast } from './use-toast';

interface SessionTimeoutConfig {
  timeoutMinutes?: number;
  warningMinutes?: number;
  onTimeout?: () => void;
}

export function useSessionTimeout({
  timeoutMinutes = 480, // 8 hours default
  warningMinutes = 60, // 1 hour warning
  onTimeout
}: SessionTimeoutConfig = {}) {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const timeoutRef = useRef<NodeJS.Timeout>();
  const warningRef = useRef<NodeJS.Timeout>();
  const warningShownRef = useRef(false);

  const resetTimers = useCallback(() => {
    // Clear existing timers
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (warningRef.current) clearTimeout(warningRef.current);
    warningShownRef.current = false;

    if (!user) return;

    // Set warning timer
    warningRef.current = setTimeout(() => {
      if (!warningShownRef.current) {
        warningShownRef.current = true;
        toast({
          title: "Session Expiring Soon",
          description: `Your session will expire in ${warningMinutes} minutes due to inactivity.`,
          variant: "destructive",
        });
      }
    }, (timeoutMinutes - warningMinutes) * 60 * 1000);

    // Set timeout timer
    timeoutRef.current = setTimeout(() => {
      if (onTimeout) {
        onTimeout();
      } else {
        toast({
          title: "Session Expired",
          description: "You have been logged out due to inactivity.",
          variant: "destructive",
        });
        logout.mutate();
      }
    }, timeoutMinutes * 60 * 1000);
  }, [user, timeoutMinutes, warningMinutes, onTimeout, logout, toast]);

  const extendSession = useCallback(() => {
    if (user) {
      resetTimers();
    }
  }, [user, resetTimers]);

  useEffect(() => {
    resetTimers();
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (warningRef.current) clearTimeout(warningRef.current);
    };
  }, [resetTimers]);

  // Listen for user activity to extend session
  useEffect(() => {
    if (!user) return;

    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
    
    const handleActivity = () => {
      extendSession();
    };

    // Throttle activity detection to avoid excessive timer resets
    let throttleTimer: NodeJS.Timeout;
    const throttledHandler = () => {
      clearTimeout(throttleTimer);
      throttleTimer = setTimeout(handleActivity, 5000); // Reset timer every 5 seconds of activity
    };

    events.forEach(event => {
      document.addEventListener(event, throttledHandler);
    });

    return () => {
      events.forEach(event => {
        document.removeEventListener(event, throttledHandler);
      });
      clearTimeout(throttleTimer);
    };
  }, [user, extendSession]);

  return {
    extendSession,
    isActive: !!user
  };
}