"use client";

import { Notification } from "@/types/Notification";
import axios from "axios";
import { createContext, ReactNode, useContext, useMemo } from "react";
import { AuthContext } from "../auth/AuthWrapper";
import useSWR, { KeyedMutator } from "swr";

export const NotificationContext = createContext<{
  notifications: null | Notification[];
  setNotifications: KeyedMutator<Notification[]>;
  notificationCount: number;
}>({
  notifications: null,
  setNotifications: async () => undefined,
  notificationCount: 0,
});

const fetcher = (url: string) => axios.get(url).then((res) => res.data);

const NotificationWrapper = ({ children }: { children: ReactNode }) => {
  const { user } = useContext(AuthContext);

  const { data: notifications, mutate: setNotifications } = useSWR<
    Notification[]
  >(user ? "/api/v1/notifications" : null, fetcher, {
    refreshInterval: 15000, // Poll every 15 seconds
    dedupingInterval: 15000, // Avoid duplicate requests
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
