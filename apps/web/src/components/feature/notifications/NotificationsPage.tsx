'use client';

import { useContext, useState } from 'react';
import { NotificationContext } from './NotificationWrapper';
import Link from 'next/link';
import { faEye, faGear } from '@fortawesome/free-solid-svg-icons';
import { displayDate } from '@/lib/utils/displayDate';
import Image from 'next/image';
import {
  RoundedButton,
  RoundedButtonDiv,
} from '@/components/common/RoundedButton';
import { useRouter } from 'next/navigation';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import { Notification } from '@/types/Notification';
import BlockElement from '@/components/common/BlockElement';
import SkeletonElement from '@/components/common/SkeletonElement';

export function NotificationImage({ image }: { image: string }) {
  const createFallbackImage = (
    color: string,
    width: number,
    height: number,
  ): string => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (context) {
      context.fillStyle = color;
      context.fillRect(0, 0, width, height);
    }
    return canvas.toDataURL(); // Converts the canvas to a data URL
  };

  const [imageSrc, setImageSrc] = useState(
    image ?? createFallbackImage('#9D9D9D', 140, 90),
  );

  return (
    <Image
      src={imageSrc}
      alt="Notification"
      width={140}
      height={90}
      onError={() => setImageSrc(createFallbackImage('#9D9D9D', 140, 90))}
      className="rounded-xl shrink-0"
    />
  );
}

const NotificationsPage = () => {
  const { notifications, setNotifications, notificationCount } =
    useContext(NotificationContext);
  const router = useRouter();
  const [notificationsReadPending, setNotificationsReadPending] =
    useState(false);
  const readNotificationsHandler = async () => {
    if (notificationCount == 0) return;
    setNotificationsReadPending(true);
    await fetch('/api/v1/notifications/view', { method: 'POST' });
    setNotifications(
      (prevNotifications) =>
        prevNotifications &&
        prevNotifications.map((prevNotification) => ({
          ...prevNotification,
          seen: new Date(),
        })),
    );
    setNotificationsReadPending(false);
  };
  const readNotificationHandler = async (notification: Notification) => {
    if (notification.seen) return;
    await fetch('/api/v1/notifications/view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: notification.id }),
    });
    setNotifications(
      (prevNotifications) =>
        prevNotifications &&
        prevNotifications.map((prevNotification) =>
          prevNotification.id === notification.id
            ? { ...prevNotification, seen: new Date() }
            : prevNotification,
        ),
    );
  };
  return (
    <div className="flex flex-col gap-6">
      <div className="mt-4">
        <h1 className="mb-4">Notifications</h1>
        {notificationCount ? (
          <p>You currently have {notificationCount} unread notifications</p>
        ) : (
          <p>You are up to date!</p>
        )}
      </div>
      <div className="flex gap-4">
        <div
          className="flex items-center cursor-pointer group gap-1"
          onClick={readNotificationsHandler}
        >
          {!notificationsReadPending ? (
            <RoundedButton
              icon={faEye}
              contrast
              aria-label="Mark all as read"
            />
          ) : (
            <LoadingAnimationCircle size="sm" />
          )}
          <span className="block leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
            Read all
          </span>
        </div>
        <Link
          href="/settings/notifications/"
          className="flex items-center cursor-pointer group gap-1"
        >
          <RoundedButtonDiv icon={faGear} contrast />
          <span className="block leading-10 text-sp-gray-500 dark:text-sp-gray-400 select-none px-1 text-sm">
            Notification Settings
          </span>
        </Link>
      </div>
      <div className="flex flex-col gap-4">
        {notifications &&
          notifications.map((notification, index) => (
            <Link
              href={notification.link}
              key={notification.id + '-' + index}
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
              <BlockElement className="flex gap-4 items-center">
                {notification.image && (
                  <NotificationImage image={notification.image} />
                )}
                <div className="grow">
                  <span
                    className={`block ${!notification.seen && 'font-bold'}`}
                  >
                    {notification.content}
                  </span>
                  <span className="block text-sp-gray-500 dark:text-sp-gray-400">
                    {displayDate(new Date(notification.created_at))}
                  </span>
                </div>
                {!notification.seen && (
                  <div className="inline-block bg-sp-blue-400 w-2 h-2 rounded-full mr-2 md:mr-6 border-box shrink-0"></div>
                )}
              </BlockElement>
            </Link>
          ))}
        {!notifications &&
          Array.from({ length: 10 }).map((_, count) => (
            <BlockElement
              key={'notification-page-skelethon-' + count}
              className="flex gap-4 items-center"
            >
              <SkeletonElement className="w-[140px] h-[85px]" />
              <div className="grow flex flex-col gap-4">
                <SkeletonElement className="max-w-60 h-2.5" />
                <SkeletonElement className="max-w-40 h-2.5" />
              </div>
            </BlockElement>
          ))}
      </div>
    </div>
  );
};

export default NotificationsPage;
