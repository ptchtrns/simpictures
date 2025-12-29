"use client";

import Modal from "@/components/common/Modal";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { AuthContext } from "../auth/AuthWrapper";
import Changelog from "./Changelog";
import { Button } from "@/components/common/Button";
import { faCheck } from "@fortawesome/free-solid-svg-icons";
import viewChangelog from "@/app/actions/user/viewChangelog";

const ChangelogModal = () => {
    const { user } = useContext(AuthContext);
    const hasMarkedViewed = useRef(false);
    const [manuallyDismissed, setManuallyDismissed] = useState(false);

    // Derive whether modal should be open
    const isOpen = Boolean(
        user && 
        !user.changelog_viewed && 
        !manuallyDismissed
    );

    // Call viewChangelog when modal should be shown
    useEffect(() => {
        if (isOpen && !hasMarkedViewed.current) {
            viewChangelog();
            hasMarkedViewed.current = true;
        }
    }, [isOpen]);

    const handleClose = useCallback(() => {
        setManuallyDismissed(true);
    }, []);

    // Don't render if user hasn't loaded yet
    if (!user) {
        return null;
    }

    return (
        <Modal isOpen={isOpen} setIsOpen={handleClose}>
        <Changelog closeModal={handleClose} />
        <Button
            text="Awesome!"
            icon={faCheck}
            onClick={handleClose}
            variant="green"
            className="mt-4"
        />
        </Modal>
    );
};

export default ChangelogModal;
