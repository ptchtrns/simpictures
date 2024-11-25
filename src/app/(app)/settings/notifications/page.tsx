import StyledSelect from "@/app/components/styledComponents/StyledSelect";

const page = () => {
  return (
    <>
      <h2 className="text-xl font-bold mb-2">Notifications</h2>
      <div className="flex flex-col">
        <div>
          <label className="flex flex-row items-center">
            <span className="grow">Submission accepted</span>
            <StyledSelect
              name="submission_accepted"
              value=""
              id="submission_accepted"
              className="inline-block w-40"
            >
              <option>None</option>
              <option>Notification panel</option>
              <option>E-mail</option>
              <option>All</option>
            </StyledSelect>
          </label>
        </div>
        <div>
          <label className="flex flex-row items-center">
            <span className="grow">Submission rejected</span>
            <StyledSelect
              name="submission_rejected"
              value=""
              id="submission_rejected"
              className="inline-block w-40"
            >
              <option>None</option>
              <option>Notification panel</option>
              <option>E-mail</option>
              <option>All</option>
            </StyledSelect>
          </label>
        </div>
        <div>
          <label className="flex flex-row items-center">
            <span className="grow">Comments on your pictures</span>
            <StyledSelect
              name="picture_comments"
              value=""
              id="picture_comments"
              className="inline-block w-40"
            >
              <option>None</option>
              <option>Notification panel</option>
              <option>E-mail</option>
              <option>All</option>
            </StyledSelect>
          </label>
        </div>
        <div>
          <label className="flex flex-row items-center">
            <span className="grow">Likes on your pictures</span>
            <StyledSelect
              name="picture_likes"
              value=""
              id="picture_likes"
              className="inline-block w-40"
            >
              <option>None</option>
              <option>Notification panel</option>
              <option>E-mail</option>
              <option>All</option>
            </StyledSelect>
          </label>
        </div>
        <div>
          <label className="flex flex-row items-center">
            <span className="grow">Likes on your comments</span>
            <StyledSelect
              name="comment_likes"
              value=""
              id="comment_likes"
              className="inline-block w-40"
            >
              <option>None</option>
              <option>Notification panel</option>
              <option>E-mail</option>
              <option>All</option>
            </StyledSelect>
          </label>
        </div>
        <div>
          <label className="flex flex-row items-center">
            <span className="grow">Replies to your comments</span>
            <StyledSelect
              name="replies"
              value=""
              id="replies"
              className="inline-block w-40"
            >
              <option>None</option>
              <option>Notification panel</option>
              <option>E-mail</option>
              <option>All</option>
            </StyledSelect>
          </label>
        </div>
      </div>
    </>
  );
};

export default page;
