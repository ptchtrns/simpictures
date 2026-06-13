'use client';

import { Notification } from '@/app/types/Notification';
import { createContext, ReactNode, useContext, useMemo } from 'react';
import { AuthContext } from '../auth/AuthWrapper';
import { useQuery } from '@tanstack/react-query';

export const NotificationContext = createContext<{
  notifications: null | Notification[];
  setNotifications: () => void;
  notificationCount: number;
  notificationLabel: string;
}>({
  notifications: null,
  setNotifications: () => undefined,
  notificationCount: 0,
  notificationLabel: '0',
});

const NotificationWrapper = ({ children }: { children: ReactNode }) => {
  const { user } = useContext(AuthContext);

  const { data: notifications, refetch: setNotifications } = useQuery<
    Notification[]
  >({
    queryKey: ['notifications'],
    queryFn: () =>
      fetch('/api/v1/notifications')
        .then((r) => r.json())
        .then((res) => res.data),
    enabled: !!user,
    refetchInterval: 15000,
    staleTime: 15000,
  });

  const notificationCount = useMemo(() => {
    console.log(notifications);
    return notifications
      ? notifications.filter(
          (notification: Notification) => notification.seen === null,
        ).length
      : 0;
  }, [notifications]);

  const notificationLabel =
    notificationCount >= 10 ? '9+' : String(notificationCount);

  return (
    <NotificationContext.Provider
      value={{
        notifications: notifications || null,
        setNotifications,
        notificationCount,
        notificationLabel,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export default NotificationWrapper;
