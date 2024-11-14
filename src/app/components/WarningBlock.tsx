import {
  faExclamation,
  faInfo,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { ReactNode } from "react";

const WarningBlock = ({
  children,
  className,
  variation = "info",
}: {
  children: ReactNode;
  className?: string;
  variation?: "info" | "warning" | "error";
}) => {
  return (
    <div
      className={`${variation === "error" ? "bg-red/20 border border-red/60" : variation === "warning" ? "bg-yellow-600/20 border border-yellow-600/60" : "with-border"} px-4 py-2.5 rounded-xl flex gap-4 items-center ${className}`}
    >
      <div>
        <FontAwesomeIcon
          icon={
            variation === "error"
              ? faXmark
              : variation === "warning"
                ? faExclamation
                : faInfo
          }
        />
      </div>
      <div>{children}</div>
    </div>
  );
};

export default WarningBlock;
