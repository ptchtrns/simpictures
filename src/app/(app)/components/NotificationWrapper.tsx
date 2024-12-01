"use client";

import { Notification } from "@/lib/types/Notification";
import axios from "axios";
import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useContext,
  useEffect,
  useState,
} from "react";
import { AuthContext } from "./AuthWrapper";

export const NotificationContext = createContext<{
  notifications: null | Notification[];
  setNotifications: Dispatch<SetStateAction<null | Notification[]>>;
  notificationCount: number;
  setNotificationCount: Dispatch<SetStateAction<number>>;
}>({
  notifications: null,
  setNotifications: () => {},
  notificationCount: 0,
  setNotificationCount: () => {},
});

const NotificationWrapper = ({ children }: { children: ReactNode }) => {
  const { user } = useContext(AuthContext);
  const [notifications, setNotifications] = useState<null | Notification[]>(
    null,
  );
  const [notificationCount, setNotificationCount] = useState(0);
  useEffect(() => {
    const fetchNotifications = async () => {
      if (!user) return;
      try {
        const notifications: Notification[] = (
          await axios.get(`/api/v1/notifications`)
        ).data;
        setNotifications(notifications);
      } catch (error) {
        console.error("Error fetching notifications:", error);
      }
    };

    fetchNotifications();
    const intervalId = setInterval(fetchNotifications, 20000);

    return () => clearInterval(intervalId);
  }, [user]);

  useEffect(() => {
    setNotificationCount(
      notifications
        ? notifications.filter((notification) => notification.seen === null)
            .length
        : 0,
    );
  }, [notifications]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        setNotifications,
        notificationCount,
        setNotificationCount,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export default NotificationWrapper;
