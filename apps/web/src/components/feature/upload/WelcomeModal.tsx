'use client';

import { faAngleRight } from '@fortawesome/free-solid-svg-icons';
import Modal from '@/components/common/Modal';
import { ThemedLink } from '@/components/common/ThemedLink';
import { Button } from '@/components/common/Button';
import { Dispatch, SetStateAction } from 'react';

export default function WelcomeModal({
  isOpen,
  setIsOpen,
}: {
  isOpen: boolean;
  setIsOpen: Dispatch<SetStateAction<boolean>>;
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      isNarrow
      closeOnBackgroundClick={false}
      label="Welcome to SimPictures"
    >
      <div className="flex flex-col gap-4">
        <div>
          <h2 className="mb-4 block">Welcome to SimPictures!</h2>
          <p className="mb-4 mt-2 block">Looks like you&apos;re new here!</p>
          <p className="mb-4 mt-2 block">
            Thank you for choosing SimPictures. Before you start uploading, we
            recommend you take a look at a few things.
          </p>
          <ul className="list-disc pl-6 mb-2 mt-1">
            <li className="mb-1">
              First, make sure to take a look at our{' '}
              <strong>
                <ThemedLink href="/docs/guidelines" withIcon>
                  Upload Guidelines
                </ThemedLink>
              </strong>{' '}
              before uploading, so you can upload with a{' '}
              <strong>much higher chance of an approval rate</strong>.
            </li>
            <li className="mb-1">
              The guidelines explain common rejection reasons and how to avoid
              them. Studying them is highly recommended, as it will save both
              your time and the screeners&apos;, and will make your experience
              better.
            </li>
            <li className="mb-1">
              If you have any questions about certain photos or want to connect
              with other community members, make sure to join{' '}
              <strong>
                <ThemedLink
                  href={process.env.NEXT_PUBLIC_DISCORD_INVITE_URL ?? ''}
                  withIcon
                >
                  SimPictures Official Discord Server
                </ThemedLink>
              </strong>
              .
            </li>
          </ul>
          <p className="mb-4 mt-2 block">
            This modal will no longer appear once at least one of your
            submissions has been accepted.
          </p>
        </div>
        <Button
          icon={faAngleRight}
          text="Start uploading"
          variant="green"
          onClick={() => setIsOpen(false)}
        />
      </div>
    </Modal>
  );
}
