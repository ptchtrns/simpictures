"use client";

import updateNotificationOptions from "@/app/actions/user/updateNotificationOptions";
import FormMessage from "@/app/components/FormMessage";
import StyledSelect from "@/app/components/styledComponents/StyledSelect";
import handleSubmit from "@/lib/submitWrapper";
import { NotificationOptions } from "@/lib/types/Notification";
import { ChangeEvent, useActionState } from "react";

const NotificationsForm = ({
  notificationOptions,
}: {
  notificationOptions: NotificationOptions;
}) => {
  const initialState: { message: string } = {
    message: "",
  };
  const [state, formAction] = useActionState(
    updateNotificationOptions,
    initialState,
  );

  return (
    <form
      onSubmit={(e) => {
        handleSubmit(e, formAction);
      }}
    >
      <div className="flex flex-col gap-4">
        <div>
          <label className="flex flex-row items-center gap-6">
            <StyledSelect
              name="submission_accepted"
              id="submission_accepted"
              className="inline-block w-32 shrink-0"
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                e.target.form?.requestSubmit()
              }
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
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                e.target.form?.requestSubmit()
              }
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
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                e.target.form?.requestSubmit()
              }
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
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                e.target.form?.requestSubmit()
              }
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
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                e.target.form?.requestSubmit()
              }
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
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                e.target.form?.requestSubmit()
              }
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
              onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                e.target.form?.requestSubmit()
              }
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
        <FormMessage>{state.message}</FormMessage>
      </div>
    </form>
  );
};

export default NotificationsForm;
