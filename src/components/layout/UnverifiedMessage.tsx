"use client";

import WarningBlock from "@/components/common/WarningBlock";
import { useContext } from "react";
import { AuthContext } from "../feature/auth/AuthWrapper";

const UnverifiedMessage = () => {
  const { user } = useContext(AuthContext);

  return (
    <>
      {user && user.status === "unverified" && (
        <WarningBlock variation="warning" className="mb-4">
          <span>
            Please confirm your e-mail. If you&apos;ve already done this, please
            click{" "}
            <button
              type="button"
              onClick={() => {
                window.location.reload();
              }}
              className="underline"
            >
              here
            </button>{" "}
            to check. Please note that some functions may not work when e-mail
            is not confirmed.
          </span>
        </WarningBlock>
      )}
    </>
  );
};

export default UnverifiedMessage;
