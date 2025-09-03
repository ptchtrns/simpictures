"use client";

import FormMessage from "@/app/components/FormMessage";
import { SmallLoadingAnimationCircle } from "@/app/components/LoadingAnimation";
import StyledSelect from "@/app/components/styledComponents/StyledSelect";
import {
  NotificationOptions,
  NotificationOptionSetting,
} from "@/lib/types/Notification";
import axios from "axios";
import { ChangeEvent, useEffect, useState } from "react";

const NotificationsForm = () => {
  const [notificationOptions, setNotificationOptions] =
    useState<NotificationOptions | null>(null);
  const [formMessage, setFormMessage] = useState("");

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await axios.get("/api/v1/settings/notifications");
        setNotificationOptions(res.data as NotificationOptions);
      } catch (err) {
        setFormMessage(
          "Failed to load notification settings. Please try again later.",
        );
        console.log(err);
      }
    };

    fetch();
  }, []);

  const requestUpdateOptions = async (
    newNotificationOptions: NotificationOptions,
  ) => {
    if (!newNotificationOptions) return;

    try {
      await axios.post("/api/v1/settings/notifications", {
        submission_accepted: newNotificationOptions.submission_accepted,
        submission_rejected: newNotificationOptions.submission_rejected,
        picture_highlighted: newNotificationOptions.picture_highlighted,
        comments: newNotificationOptions.comments,
        picture_likes: newNotificationOptions.picture_likes,
        comment_likes: newNotificationOptions.comment_likes,
        replies: newNotificationOptions.replies,
      });

      // Optional: clear message or show success
      setFormMessage("");
    } catch (err) {
      setFormMessage("Failed to update settings. Please try again.");
      console.log(err);
    }
  };

  if (notificationOptions === null)
    return (
      <div className="my-4">
        <SmallLoadingAnimationCircle />
      </div>
    );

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
    <div>
      <div className="flex flex-col gap-4">
        {[
          ["submission_accepted", "Submission accepted"],
          ["submission_rejected", "Submission rejected"],
          ["picture_highlighted", "Picture highlighted"],
          ["comments", "Comments on your pictures"],
          ["picture_likes", "Likes on your pictures"],
          ["comment_likes", "Likes on your comments"],
          ["replies", "Replies to your comments"],
        ].map(([field, label]) => (
          <div key={field}>
            <label className="flex flex-row items-center gap-3">
              <StyledSelect
                name={field}
                id={field}
                className="inline-block w-32 shrink-0"
                onChange={createSelectHandler(
                  field as keyof NotificationOptions,
                )}
                defaultValue={
                  notificationOptions?.[field as keyof NotificationOptions]
                }
                noBottomMargin
              >
                <option value="none">None</option>
                <option value="panel">In-app</option>
                <option value="email">E-mail</option>
                <option value="all">All</option>
              </StyledSelect>
              <span className="grow">{label}</span>
            </label>
          </div>
        ))}
        {formMessage && <FormMessage>{formMessage}</FormMessage>}
      </div>
    </div>
  );
};

export default NotificationsForm;
