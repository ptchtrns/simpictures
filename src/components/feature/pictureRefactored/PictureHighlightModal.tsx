import { pgFullPicture } from "@/app/types/data/pgPicture";
import { Button } from "@/components/common/Button";
import { LoadingAnimationCircle } from "@/components/common/LoadingAnimation";
import Modal from "@/components/common/Modal";
import { faCheck, faXmark } from "@fortawesome/free-solid-svg-icons";
import axios from "axios";
import { Dispatch, SetStateAction, useState } from "react";

const PictureHighlightModal = ({ isOpen, setIsOpen, setIsHighlighted, data }: { isOpen: boolean, setIsOpen: Dispatch<SetStateAction<boolean>>, setIsHighlighted: Dispatch<SetStateAction<boolean>>, data: pgFullPicture }) => {
    const [highlightInProgress, setHighlightInProgress] = useState(false);
    return (
        <Modal
            isOpen={isOpen}
            setIsOpen={setIsOpen}
            isNarrow
            closeOnOutsideClick={false}
        >
            {highlightInProgress && (
            <div className="absolute top-0 right-0 bottom-0 left-0 bg-sp-gray-200/75 dark:bg-sp-gray-600/75 z-10 flex flex-col gap-4 items-center justify-center">
                <LoadingAnimationCircle />
            </div>
            )}
            <h2>Confirm Highlight</h2>
            <p>Are you sure you want to highlight this picture?</p>
            <div className="flex justify-end gap-4 mt-4">
            <Button
                text="Cancel"
                icon={faXmark}
                onClick={() => setIsOpen(false)} // Close the modal
                variant="red"
            />
            <Button
                text="Confirm"
                icon={faCheck}
                onClick={async () => {
                setHighlightInProgress(true);
                try {
                    const response = await axios.post(
                    `/api/v1/pictures/${data.id}/highlight`,
                    );
                    if (response.status === 200) {
                    setIsHighlighted(true); // Update the state
                    setIsOpen(false); // Close the modal
                    }
                } catch (error) {
                    if (axios.isAxiosError(error) && error.response) {
                    console.error(
                        "Error highlighting picture:",
                        error.response.data.error,
                    );
                    } else {
                    console.error("Unexpected error:", error);
                    }
                }
                setHighlightInProgress(false);
                }}
                variant="green"
            />
            </div>
        </Modal>
    );
}

export default PictureHighlightModal;