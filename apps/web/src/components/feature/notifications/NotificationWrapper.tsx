'use client';

import { Notification } from '@/types/Notification';
import axios from 'axios';
import { createContext, ReactNode, useContext, useMemo } from 'react';
import { AuthContext } from '../auth/AuthWrapper';
import { useQuery } from '@tanstack/react-query';

export const NotificationContext = createContext<{
  notifications: null | Notification[];
  setNotifications: () => void;
  notificationCount: number;
}>({
  notifications: null,
  setNotifications: () => undefined,
  notificationCount: 0,
});

const NotificationWrapper = ({ children }: { children: ReactNode }) => {
  const { user } = useContext(AuthContext);

  const { data: notifications, refetch: setNotifications } = useQuery<
    Notification[]
  >({
    queryKey: ['notifications'],
    queryFn: () => axios.get('/api/v1/notifications').then((res) => res.data),
    enabled: !!user,
    refetchInterval: 15000,
    staleTime: 15000,
  });

  const notificationCount = useMemo(() => {
    return notifications
      ? notifications.filter(
          (notification: Notification) => notification.seen === null,
        ).length
      : 0;
  }, [notifications]);

  return (
    <NotificationContext.Provider
      value={{
        notifications: notifications || null,
        setNotifications,
        notificationCount,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export default NotificationWrapper;
