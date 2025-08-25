"use client";

import {
  createContext,
  Dispatch,
  ReactNode,
  SetStateAction,
  useEffect,
  useState,
} from "react";

export interface ToastNotification {
  text: string;
  created_at: Date;
}

export const ToastContext = createContext<{
  notifications: ToastNotification[];
  setNotifications: Dispatch<SetStateAction<ToastNotification[]>>;
}>({ notifications: [], setNotifications: () => {} });

const ToastWrapper = ({ children }: { children: ReactNode }) => {
  const [notifications, setNotifications] = useState<ToastNotification[]>([]);
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const updatedNotifications = notifications.filter((notification) => {
        const notificationTime = new Date(notification.created_at).getTime();
        return now - notificationTime <= 5000; // Keep notifications within 15 seconds
      });
      setNotifications(updatedNotifications);
    }, 1000); // Check every second

    return () => clearInterval(interval); // Cleanup on unmount
  }, [notifications]);
  return (
    <ToastContext.Provider value={{ notifications, setNotifications }}>
      {children}
      <ToastDisplay
        notifications={notifications}
        setNotifications={setNotifications}
      />
    </ToastContext.Provider>
  );
};
const ToastDisplay = ({
  notifications,
  setNotifications, // eslint-disable-line @typescript-eslint/no-unused-vars
}: {
  notifications: ToastNotification[];
  setNotifications: Dispatch<SetStateAction<ToastNotification[]>>;
}) => {
  return (
    <div className="fixed right-2 bottom-20 md:bottom-2 flex flex-col gap-2">
      {notifications.map((notification) => (
        <ToastNotification text={notification.text} key={notification.text} />
      ))}
    </div>
  );
};

const ToastNotification = ({ text }: { text: string }) => {
  return (
    <div className="block-element backdrop-blur-3xl bg-sp-gray-100/[.92] dark:bg-sp-gray-900/[.92] with-border px-8 py-2 w-64">
      {text}
    </div>
  );
};

export default ToastWrapper;
