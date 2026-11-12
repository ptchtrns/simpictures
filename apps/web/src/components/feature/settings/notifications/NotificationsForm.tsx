'use client';

import FormGroup from '@/components/common/FormGroup';
import FormMessage from '@/components/common/FormMessage';
import { LoadingAnimationCircle } from '@/components/common/LoadingAnimation';
import Select from '@/components/common/Select';
import {
  NotificationOptions,
  NotificationOptionSetting,
} from '@/types/Notification';
import { ChangeEvent, useEffect, useState } from 'react';

const NotificationsForm = () => {
  const [notificationOptions, setNotificationOptions] =
    useState<NotificationOptions | null>(null);
  const [formMessage, setFormMessage] = useState('');

  useEffect(() => {
    const loadNotifications = async () => {
      try {
        const data = await fetch('/api/v1/settings/notifications')
          .then((r) => r.json())
          .then((res) => res.data);
        setNotificationOptions(data as NotificationOptions);
      } catch (err) {
        setFormMessage(
          'Failed to load notification settings. Please try again later.',
        );
        console.log(err);
      }
    };

    loadNotifications();
  }, []);

  const requestUpdateOptions = async (
    newNotificationOptions: NotificationOptions,
  ) => {
    if (!newNotificationOptions) return;

    try {
      await fetch('/api/v1/settings/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submission_accepted: newNotificationOptions.submission_accepted,
          submission_rejected: newNotificationOptions.submission_rejected,
          picture_highlighted: newNotificationOptions.picture_highlighted,
          comments: newNotificationOptions.comments,
          picture_likes: newNotificationOptions.picture_likes,
          comment_likes: newNotificationOptions.comment_likes,
          replies: newNotificationOptions.replies,
          reports: newNotificationOptions.reports,
          sign_ins: newNotificationOptions.sign_ins,
        }),
      });

      // Optional: clear message or show success
      setFormMessage('');
    } catch (err) {
      setFormMessage('Failed to update settings. Please try again.');
      console.log(err);
    }
  };

  if (notificationOptions === null)
    return <LoadingAnimationCircle size="sm" className="my-4" />;

  const createSelectHandler = (field: keyof NotificationOptions) => {
    return (e: ChangeEvent<HTMLSelectElement>) => {
      const newValue = e.target.value as NotificationOptionSetting;

      setNotificationOptions((prev) => {
        if (!prev) return null;

        const updated = { ...prev, [field]: newValue };
        requestUpdateOptions(updated);
        return updated;
      });
    };
  };

  return (
    <FormGroup
      title="Notifications"
      className="p-4 flex flex-col gap-4 mt-4 mb-2"
    >
      {[
        ['submission_accepted', 'Submission accepted'],
        ['submission_rejected', 'Submission rejected'],
        ['picture_highlighted', 'Picture highlighted'],
        ['comments', 'Comments on your pictures'],
        ['picture_likes', 'Likes on your pictures'],
        ['comment_likes', 'Likes on your comments'],
        ['replies', 'Replies to your comments'],
        ['reports', 'Your reports and requests resolved'],
        ['sign_ins', 'Sign-ins to your account'],
      ].map(([field, label]) => (
        <div key={field}>
          <label className="flex flex-row items-center gap-3">
            <Select
              name={field}
              id={field}
              className="inline-block w-32 shrink-0"
              onChange={createSelectHandler(field as keyof NotificationOptions)}
              defaultValue={
                notificationOptions?.[field as keyof NotificationOptions]
              }
            >
              <option value="none">None</option>
              <option value="panel">In-app</option>
              <option value="email">E-mail</option>
              <option value="all">All</option>
            </Select>
            <span className="grow">{label}</span>
          </label>
        </div>
      ))}
      {formMessage && <FormMessage>{formMessage}</FormMessage>}
    </FormGroup>
  );
};

export default NotificationsForm;
