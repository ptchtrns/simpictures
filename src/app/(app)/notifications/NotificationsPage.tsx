"use client";

import { useContext, useEffect, useState } from "react";
import { NotificationContext } from "../components/NotificationWrapper";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircle, faEye, faGear } from "@fortawesome/free-solid-svg-icons";
import { displayDate } from "@/lib/displayDate";
import Image from "next/image";
import {
  RoundedButton,
  RoundedButtonLink,
} from "@/app/components/styledComponents/RoundedButton";
import { useRouter } from "next/navigation";
import axios from "axios";
import { SmallLoadingAnimationCircle } from "@/app/components/LoadingAnimation";
import { Notification } from "@/lib/types/Notification";

export function NotificationImage({ image }: { image: string }) {
  const [imageSrc, setImageSrc] = useState(image);

  useEffect(() => {
    if (!image) {
      setImageSrc(createFallbackImage("#9D9D9D", 140, 90));
    }
  }, [image]);

  const createFallbackImage = (
    color: string,
    width: number,
    height: number,
  ): string => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (context) {
      context.fillStyle = color;
      context.fillRect(0, 0, width, height);
    }
    return canvas.toDataURL(); // Converts the canvas to a data URL
  };

  return (
    <Image
      src={imageSrc}
      alt="Notification"
      width={140}
      height={90}
      onError={() => setImageSrc(createFallbackImage("#9D9D9D", 140, 90))}
      className="rounded shrink-0"
    />
  );
}

const NotificationsPage = () => {
  const { notifications, setNotifications, notificationCount } =
    useContext(NotificationContext);
  const router = useRouter();
  const [notificationsReadPending, setNotificationsReadPending] = useState(false)
  const readNotificationsHandler = async () => {
    if(notificationCount == 0) return;
    setNotificationsReadPending(true)
    await axios.post(
      `/api/v1/notifications/view`
    );
    setNotifications(
      (prevNotifications) =>
        prevNotifications &&
        prevNotifications.map((prevNotification) => ({
          ...prevNotification,
          seen: new Date(),
        })),
    );
    setNotificationsReadPending(false);
  }
  const readNotificationHandler = async (notification: Notification) => {
    if (notification.seen) return;
    await axios.post(
      `/api/v1/notifications/view`,
      {
        id: notification.id
      }
    );
    setNotifications(
      (prevNotifications) =>
        prevNotifications &&
        prevNotifications.map((prevNotification) =>
          prevNotification.id === notification.id
            ? { ...prevNotification, seen: new Date() }
            : prevNotification,
        ),
    );
  }
  return (
    <div>
      <div className="flex gap-2 items-end">
        <h2 className="sm:mt-4 grow">
          {notificationCount} unread notificaitions
        </h2>
        {!notificationsReadPending ?
          <RoundedButton
            icon={faEye}
            onClick={readNotificationsHandler}
            className="flex-shrink-0"
            contrast
          /> : 
          <SmallLoadingAnimationCircle />
        }
        <RoundedButtonLink
          icon={faGear}
          href="/settings/notifications/"
          className="flex-shrink-0"
          contrast
        />
      </div>
      <div className="flex flex-col gap-4 mt-8">
        {notifications &&
          notifications.map((notification, index) => (
            <Link
              href={notification.link}
              className="flex gap-4 items-center"
              key={notification.id + "-" + index}
              onClick={async (e) => {
                e.preventDefault();
                readNotificationHandler(notification);
                router.push(notification.link);
              }}
              onMouseDown={async (e) => {
                if (e.button != 1) return;
                readNotificationHandler(notification);
              }}
            >
              {notification.image && (
                <NotificationImage image={notification.image} />
              )}
              <div className="grow">
                <span
                  className={`block ${!notification.seen && "font-semibold"}`}
                >
                  {notification.content}
                </span>
                <span className="block text-color-secondary">
                  {displayDate(new Date(notification.created_at))}
                </span>
              </div>
              <FontAwesomeIcon
                icon={faCircle}
                className={`text-sp-blue-400 size-2 ${notification.seen && "hidden"}`}
              />
            </Link>
          ))}
        {!notifications &&
          Array.from({ length: 10 }).map((_, count) => (
            <div
              key={"notification-page-skelethon-" + count}
              className="flex gap-4 items-center"
            >
              <div className="background-color-secondary animation-pulse w-[140px] h-[85px] rounded"></div>
              <div className="grow flex flex-col gap-4">
                <div className="background-color-secondary max-w-60 rounded h-2.5"></div>
                <div className="background-color-secondary max-w-40 rounded h-2.5"></div>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
};

export default NotificationsPage;
