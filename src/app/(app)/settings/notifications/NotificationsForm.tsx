"use client";

import FormMessage from "@/app/components/FormMessage";
import { SmallLoadingAnimationCircle } from "@/app/components/LoadingAnimation";
import StyledSelect from "@/app/components/styledComponents/StyledSelect";
import { NotificationOptions, NotificationOptionSetting } from "@/lib/types/Notification";
import axios from "axios";
import { ChangeEvent, useEffect, useState } from "react";

const NotificationsForm = () => {
  const [notificationOptions, setNotificationOptions] = useState<NotificationOptions | null>(null);
  const [formMessage, setFormMessage] = useState("");
  useEffect(() => {
    const fetch = async () => {
      const res = await axios.get("/api/v1/settings/notifications").catch(() => null);
      setNotificationOptions(res?.data as NotificationOptions | null);
    }

    fetch();
  }, [])

  const requestUpdateOptions = async (newNotificationOptions: NotificationOptions) => {
    if(!newNotificationOptions) return;
    await axios.post("/api/v1/settings/notifications", {
      submission_accepted: newNotificationOptions.submission_accepted,
      submission_rejected: newNotificationOptions.submission_rejected,
      picture_highlighted: newNotificationOptions.picture_highlighted,
      comments: newNotificationOptions.comments,
      picture_likes: newNotificationOptions.picture_likes,
      comment_likes: newNotificationOptions.comment_likes,
      replies: newNotificationOptions.replies,
    }).catch(() => null);
  }

  if (notificationOptions === null) return <div className="my-4"><SmallLoadingAnimationCircle /></div>;

  return (
    <div>
      {notificationOptions && (
        <div className="flex flex-col gap-4">
          <div>
            <label className="flex flex-row items-center gap-6">
              <StyledSelect
                name="submission_accepted"
                id="submission_accepted"
                className="inline-block w-32 shrink-0"
                onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                  setNotificationOptions(prev => {
                    if (!prev) return null;

                    const newNotificationOptions = {
                      ...prev,
                      submission_accepted: e.target.value as NotificationOptionSetting
                    };

                    requestUpdateOptions(newNotificationOptions);

                    return newNotificationOptions;
                  });
                }}
                defaultValue={notificationOptions.submission_accepted}
                noBottomMargin
              >
                <option value="none">None</option>
                <option value="panel">In-app</option>
                <option value="email">E-mail</option>
                <option value="all">All</option>
              </StyledSelect>
              <span className="grow">Submission accepted</span>
            </label>
          </div>
          <div>
            <label className="flex flex-row items-center gap-6">
              <StyledSelect
                name="submission_rejected"
                id="submission_rejected"
                className="inline-block w-32 shrink-0"
                onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                  setNotificationOptions(prev => {
                    if (!prev) return null;

                    const newNotificationOptions = {
                      ...prev,
                      submission_rejected: e.target.value as NotificationOptionSetting
                    };

                    requestUpdateOptions(newNotificationOptions);

                    return newNotificationOptions;
                  });
                }}
                defaultValue={notificationOptions.submission_rejected}
                noBottomMargin
              >
                <option value="none">None</option>
                <option value="panel">In-app</option>
                <option value="email">E-mail</option>
                <option value="all">All</option>
              </StyledSelect>
              <span className="grow">Submission rejected</span>
            </label>
          </div>
          <div>
            <label className="flex flex-row items-center gap-6">
              <StyledSelect
                name="picture_highlighted"
                id="picture_highlighted"
                className="inline-block w-32 shrink-0"
                onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                  setNotificationOptions(prev => {
                    if (!prev) return null;

                    const newNotificationOptions = {
                      ...prev,
                      picture_highlighted: e.target.value as NotificationOptionSetting
                    };

                    requestUpdateOptions(newNotificationOptions);

                    return newNotificationOptions;
                  });
                }}
                defaultValue={notificationOptions.picture_highlighted}
                noBottomMargin
              >
                <option value="none">None</option>
                <option value="panel">In-app</option>
                <option value="email">E-mail</option>
                <option value="all">All</option>
              </StyledSelect>
              <span className="grow">Picture highlighted</span>
            </label>
          </div>
          <div>
            <label className="flex flex-row items-center gap-6">
              <StyledSelect
                name="comments"
                id="comments"
                className="inline-block w-32 shrink-0"
                onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                  setNotificationOptions(prev => {
                    if (!prev) return null;

                    const newNotificationOptions = {
                      ...prev,
                      comments: e.target.value as NotificationOptionSetting
                    };

                    requestUpdateOptions(newNotificationOptions);

                    return newNotificationOptions;
                  });
                }}
                defaultValue={notificationOptions.comments}
                noBottomMargin
              >
                <option value="none">None</option>
                <option value="panel">In-app</option>
                <option value="email">E-mail</option>
                <option value="all">All</option>
              </StyledSelect>
              <span className="grow">Comments on your pictures</span>
            </label>
          </div>
          <div>
            <label className="flex flex-row items-center gap-6">
              <StyledSelect
                name="picture_likes"
                id="picture_likes"
                className="inline-block w-32 shrink-0"
                onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                  setNotificationOptions(prev => {
                    if (!prev) return null;

                    const newNotificationOptions = {
                      ...prev,
                      picture_likes: e.target.value as NotificationOptionSetting
                    };

                    requestUpdateOptions(newNotificationOptions);

                    return newNotificationOptions;
                  });
                }}
                defaultValue={notificationOptions.picture_likes}
                noBottomMargin
              >
                <option value="none">None</option>
                <option value="panel">In-app</option>
                <option value="email">E-mail</option>
                <option value="all">All</option>
              </StyledSelect>
              <span className="grow">Likes on your pictures</span>
            </label>
          </div>
          <div>
            <label className="flex flex-row items-center gap-6">
              <StyledSelect
                name="comment_likes"
                id="comment_likes"
                className="inline-block w-32 shrink-0"
                onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                  setNotificationOptions(prev => {
                    if (!prev) return null;

                    const newNotificationOptions = {
                      ...prev,
                      comment_likes: e.target.value as NotificationOptionSetting
                    };

                    requestUpdateOptions(newNotificationOptions);

                    return newNotificationOptions;
                  });
                }}
                defaultValue={notificationOptions.comment_likes}
                noBottomMargin
              >
                <option value="none">None</option>
                <option value="panel">In-app</option>
                <option value="email">E-mail</option>
                <option value="all">All</option>
              </StyledSelect>
              <span className="grow">Likes on your comments</span>
            </label>
          </div>
          <div>
            <label className="flex flex-row items-center gap-6">
              <StyledSelect
                name="replies"
                id="replies"
                className="inline-block w-32 shrink-0"
                onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                  setNotificationOptions(prev => {
                    if (!prev) return null;

                    const newNotificationOptions = {
                      ...prev,
                      replies: e.target.value as NotificationOptionSetting
                    };

                    requestUpdateOptions(newNotificationOptions);

                    return newNotificationOptions;
                  });
                }}
                defaultValue={notificationOptions.replies}
                noBottomMargin
              >
                <option value="none">None</option>
                <option value="panel">In-app</option>
                <option value="email">E-mail</option>
                <option value="all">All</option>
              </StyledSelect>
              <span className="grow">Replies to your comments</span>
            </label>
          </div>
          <FormMessage>{formMessage}</FormMessage>
        </div>
      )}
    </div>
  );
};

export default NotificationsForm;
