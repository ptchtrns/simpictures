'use client';

import { useEffect, useState } from 'react';
import FormGroup from '@/components/common/FormGroup';
import { Tab, Tabs } from '@/components/common/Tabs';
import PictureList from '../picture/PictureList';

// Waits for the screener to stop typing the registration before listing
const REGISTRATION_DELAY_MS = 500;

/*
 * Accepted pictures to compare the submission with: the same airframe, to
 * check that the registration fits the aircraft, and the author's latest
 * ones, to spot duplicates.
 */
const ScreeningCrossCheck = ({
  authorId,
  aircraftReg,
  anonymous,
}: {
  authorId: number | null;
  aircraftReg: string;
  anonymous: boolean;
}) => {
  const [view, setView] = useState<'registration' | 'author'>('registration');
  const [registration, setRegistration] = useState(aircraftReg);

  useEffect(() => {
    const timeout = setTimeout(
      () => setRegistration(aircraftReg),
      REGISTRATION_DELAY_MS,
    );
    return () => clearTimeout(timeout);
  }, [aircraftReg]);

  return (
    <FormGroup title="Cross-check" className="flex flex-col gap-4 p-4">
      <Tabs gap={6}>
        <Tab
          active={view === 'registration'}
          onClick={() => setView('registration')}
        >
          Same registration
        </Tab>
        {authorId != null && (
          <Tab active={view === 'author'} onClick={() => setView('author')}>
            Latest from the author
          </Tab>
        )}
      </Tabs>
      {view === 'author' && authorId != null ? (
        <PictureList
          filter={{ status: 'published', userId: authorId }}
          overrideListStyle="row"
          anonymous={anonymous}
          emptyMessage="The author has no accepted pictures yet."
        />
      ) : registration ? (
        <PictureList
          filter={{ status: 'published', aircraftRegistration: registration }}
          overrideListStyle="row"
          anonymous={anonymous}
          emptyMessage={`No accepted pictures of ${registration} yet.`}
        />
      ) : (
        <p className="text-sp-gray-500 dark:text-sp-gray-400">
          Enter the aircraft registration to see pictures of it.
        </p>
      )}
    </FormGroup>
  );
};

export default ScreeningCrossCheck;
