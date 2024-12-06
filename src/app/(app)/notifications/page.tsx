"use client";

import { useContext } from "react";
import { NotificationContext } from "../components/NotificationWrapper";
import Link from "next/link";
import readNotifications from "@/app/actions/user/readNotifications";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircle } from "@fortawesome/free-solid-svg-icons";
import { displayDate } from "@/lib/displayDate";
import Image from "next/image";

export const dynamic = "force-dynamic";

const Page = () => {
  const { notifications, setNotifications, notificationCount } =
    useContext(NotificationContext);
  return (
    <div>
      <h1>{notificationCount} notificaitions</h1>
      <div className="flex flex-col gap-4 mt-8">
        {notifications &&
          notifications.map((notification, index) => (
            <Link
              href={notification.link}
              className="flex gap-4 items-center"
              key={notification.id + "-" + index}
              onClick={() => {
                readNotifications(notification.id);
                setNotifications(
                  (prevNotifications) =>
                    prevNotifications &&
                    prevNotifications.map((prevNotification) =>
                      prevNotification.id === notification.id
                        ? { ...prevNotification, seen: new Date() }
                        : prevNotification,
                    ),
                );
              }}
            >
              {notification.image && (
                <Image
                  src={notification.image}
                  alt="Notification image"
                  width={140}
                  height={70}
                  className="rounded"
                />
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
                className={`text-bmain size-2 ${notification.seen && "hidden"}`}
              />
            </Link>
          ))}
      </div>
    </div>
  );
};

export default Page;
