"use client";

import WarningBlock from "@/app/components/WarningBlock";
import { useContext, useEffect } from "react";
import { AuthContext } from "./AuthWrapper";

const UnverifiedMessage = () => {
  const { user } = useContext(AuthContext);
  useEffect(() => {
    console.log(user);
  }, [user]);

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
