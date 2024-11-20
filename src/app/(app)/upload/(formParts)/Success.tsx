import { faCheck } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

export default function SuccessPart() {
  return (
    <div className="h-[calc(85vh-5rem)] rounded-2xl flex justify-center items-center flex-col">
      <div>
        <FontAwesomeIcon icon={faCheck} className="h-24 mb-2" />
      </div>
      <div className="mb-6">Success, your picture has been submitted!</div>
    </div>
  );
}
