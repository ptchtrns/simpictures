'use client';

import { Dispatch, SetStateAction } from 'react';
import { faCheck } from '@fortawesome/free-solid-svg-icons';
import Modal from '@/components/common/Modal';
import { ThemedLink } from '@/components/common/ThemedLink';
import { Button } from '@/components/common/Button';

const HelpModal = ({
  open,
  setOpen,
}: {
  open: boolean;
  setOpen: Dispatch<SetStateAction<boolean>>;
}) => {
  return (
    <Modal
      isOpen={open}
      onClose={() => setOpen(false)}
      isNarrow
      label="Need help?"
    >
      <h2 className="text-2xl font-bold dark:text-white mb-2">Need help?</h2>
      <p className="dark:text-white">
        <ThemedLink isExternal href="mailto:support@simpictures.com">
          Reach out
        </ThemedLink>{' '}
        at <span className="font-bold">support@simpictures.com</span>
      </p>
      <p>Support will help with your matter as soon as possible.</p>
      <Button
        text="Ok"
        icon={faCheck}
        onClick={() => setOpen(false)}
        variant="green"
        className="mt-4"
      />
    </Modal>
  );
};

export default HelpModal;
