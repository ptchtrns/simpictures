"use client";

import { signOutAll } from "@/app/actions/auth/signOutAll";
import Modal from "@/app/components/Modal";
import { StyledButton } from "@/app/components/styledComponents/StyledButton";
import { StyledLink } from "@/app/components/styledComponents/StyledLink";
import {
  faCheck,
  faRightFromBracket,
  faTrashCan,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState } from "react";

const Actions = () => {
  const [deleteAccountModal, setDeleteAccountModal] = useState(false);
  async function signOutAllWrapper() {
    signOutAll();
  }
  return (
    <>
      <button
        className="text-sp-red-400 font-bold block mt-1 text-left"
        onClick={signOutAllWrapper}
      >
        <FontAwesomeIcon icon={faRightFromBracket} />
        &nbsp; Log out from all devices, including the current one
      </button>
      <button
        className="text-sp-red-400 font-bold block mt-1 text-left"
        onClick={() => setDeleteAccountModal(true)}
      >
        <FontAwesomeIcon icon={faTrashCan} />
        &nbsp; Delete my account
      </button>
      <Modal isOpen={deleteAccountModal} setIsOpen={setDeleteAccountModal}>
        <p>To delete account with all of your data, please contact support</p>
        <p className="dark:text-white">
          <StyledLink isExternal href="mailto:support@simpictures.com">
            Reach out
          </StyledLink>{" "}
          at <span className="font-bold">support@simpictures.com</span>
        </p>
        <StyledButton
          text="Ok"
          icon={faCheck}
          onClick={() => setDeleteAccountModal(false)}
          buttonClassName="btn btn-sp-green-400"
          className="text-white mt-4 inline-block"
        />
      </Modal>
    </>
  );
};

export default Actions;
