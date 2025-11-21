"use client";

import Modal from "@/app/components/Modal";
import { useContext, useEffect, useState } from "react";
import { AuthContext } from "./AuthWrapper";
import Changelog from "./Changelog";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import { faCheck } from "@fortawesome/free-solid-svg-icons";
import viewChangelog from "@/app/actions/user/viewChangelog";

const ChangelogModal = () => {
    const { user } = useContext(AuthContext);
    const [changelogViewed, setChangelogViewed] = useState(true);
    const [changelogModal, setChangelogModal] = useState(false);
    // If changelog is not viewed, show changelog modal
    useEffect(() => {
        if (!changelogViewed) setChangelogModal(true);
    }, [changelogViewed]);
    // if changelog is not viewed, set value to false
    useEffect(() => {
        if (user && !user.changelog_viewed) setChangelogViewed(false);
    }, [user]);
    // Once changelog is viewed, send a request to change set the changelog_viewed to true
    useEffect(() => {
        if (changelogViewed === false && changelogModal === true) viewChangelog();
    }, [changelogViewed, changelogModal]);
    return (
        <Modal isOpen={changelogModal} setIsOpen={setChangelogModal}>
            <Changelog closeModal={() => setChangelogModal(false)} />
            <StyledButton
                text="Awesome!"
                icon={faCheck}
                onClick={() => setChangelogModal(false)}
                buttonClassName="btn btn-green"
                className="text-white mt-4 inline-block"
            />
        </Modal>
    )
}

export default ChangelogModal;