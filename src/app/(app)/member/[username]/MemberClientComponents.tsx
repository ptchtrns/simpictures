"use client";

import { RoundedButton } from "@/app/components/styledComponents/RoundedButton";
import { faLink } from "@fortawesome/free-solid-svg-icons";
import { useContext } from "react";
import { ToastContext } from "../../components/ToastWrapper";

export const MemberLinkButton = () => {
  const { setNotifications } = useContext(ToastContext);
  return (
    <RoundedButton
      icon={faLink}
      onClick={() => {
        navigator.clipboard.writeText(window.location.toString());
        setNotifications((prev) => [
          ...prev,
          { text: "Link copied!", created_at: new Date() },
        ]);
      }}
    />
  );
};
