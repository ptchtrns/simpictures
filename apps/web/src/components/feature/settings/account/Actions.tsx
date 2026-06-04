'use client';

import Modal from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { ThemedLink } from '@/components/common/ThemedLink';
import {
  faCheck,
  faRightFromBracket,
  faTrashCan,
} from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { useState } from 'react';
import FormGroup from '@/components/common/FormGroup';
import { useRouter } from 'next/navigation';

const Actions = () => {
  const router = useRouter();
  const [deleteAccountModal, setDeleteAccountModal] = useState(false);
  async function signOutAllWrapper() {
    const res = await fetch('/api/v1/auth/sign-out-all', { method: 'POST' });
    const data = await res.json();
    if (data.redirectTo) router.push(data.redirectTo);
  }
  return (
    <FormGroup title="Actions" className="p-4">
      <button
        className="text-sp-red-400 font-bold block mt-1 text-left"
        onClick={signOutAllWrapper}
      >
        <FontAwesomeIcon aria-hidden="true" icon={faRightFromBracket} />
        &nbsp; Log out from all sessions, including the current one
      </button>
      <button
        className="text-sp-red-400 font-bold block mt-1 text-left"
        onClick={() => setDeleteAccountModal(true)}
      >
        <FontAwesomeIcon aria-hidden="true" icon={faTrashCan} />
        &nbsp; Delete my account
      </button>
      <Modal
        isOpen={deleteAccountModal}
        onClose={() => setDeleteAccountModal(false)}
        isNarrow
        label="Delete Account"
      >
        <p>To delete account with all of your data, please contact support</p>
        <p className="dark:text-white">
          <ThemedLink isExternal href="mailto:support@simpictures.com">
            Reach out
          </ThemedLink>{' '}
          at <span className="font-bold">support@simpictures.com</span>
        </p>
        <Button
          text="Ok"
          icon={faCheck}
          onClick={() => setDeleteAccountModal(false)}
          variant="green"
          className="mt-4"
        />
      </Modal>
    </FormGroup>
  );
};

export default Actions;
