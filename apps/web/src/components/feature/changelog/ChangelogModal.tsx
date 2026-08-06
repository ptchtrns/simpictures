'use client';

import Modal from '@/components/common/Modal';
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AuthContext } from '../../layout/AuthWrapper';
import Changelog from './Changelog';
import { Button } from '@/components/common/Button';
import { faCheck } from '@fortawesome/free-solid-svg-icons';

const ChangelogModal = () => {
  const { user } = useContext(AuthContext);
  const hasMarkedViewed = useRef(false);
  const [manuallyDismissed, setManuallyDismissed] = useState(false);

  // Derive whether modal should be open
  const isOpen = Boolean(user && !user.changelogViewed && !manuallyDismissed);

  // Call viewChangelog when modal should be shown
  useEffect(() => {
    if (isOpen && !hasMarkedViewed.current) {
      fetch('/api/v1/me/changelog', { method: 'POST' });
      hasMarkedViewed.current = true;
    }
  }, [isOpen]);

  const handleClose = useCallback(() => {
    setManuallyDismissed(true);
  }, []);

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      label="What's new"
      isNarrow
      withCloseButton
    >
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
