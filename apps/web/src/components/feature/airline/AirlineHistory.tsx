'use client';

import { useId, useState } from 'react';
import { faChevronDown, faChevronUp } from '@fortawesome/free-solid-svg-icons';

import { RoundedButtonDiv } from '@/components/common/RoundedButton';
import {
  GrayLabel,
  LineItem,
  LineRow,
  LineSection,
  formatDay,
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import { cn } from '@/lib/utils/cn';
import type { AirlineDetails } from '@/db/queries/data';
import AirlineLink from './AirlineLink';
import { airlineEvents, type AirlineEvent } from './airlineEvents';

// A longer history starts with only its latest events shown.
const MAX_EVENTS = 6;
const LATEST_EVENTS = 5;

const EventRow = ({ event }: { event: AirlineEvent }) => (
  <LineRow caption={event.date ? formatDay(event.date) : 'No date'}>
    <LineItem className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className={cn('min-w-0 break-words', event.major && 'font-bold')}>
        {event.title}
        {event.airline && (
          <>
            {' '}
            <AirlineLink {...event.airline} />
          </>
        )}
      </span>
      {event.upcoming && <GrayLabel text="Upcoming" />}
    </LineItem>
    {event.details.map((detail) => (
      <LineItem key={detail} className={mutedText}>
        {detail}
      </LineItem>
    ))}
  </LineRow>
);

/*
 * History of the airline as a list of changes, oldest first. Collapsed until
 * opened.
 */
const AirlineHistory = ({ airline }: { airline: AirlineDetails }) => {
  const sectionId = useId();
  const [open, setOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const events = airlineEvents(airline);
  if (events.length === 0) return null;

  const hiddenCount =
    !showAll && events.length > MAX_EVENTS ? events.length - LATEST_EVENTS : 0;

  return (
    <div className="mt-4 flex flex-col items-center gap-4">
      {open && (
        <LineSection
          id={sectionId}
          title="History"
          bgVariant="alternative"
          className="w-full p-4 sm:p-6"
          action={
            events.length > MAX_EVENTS && (
              <button
                type="button"
                aria-expanded={showAll}
                onClick={() => setShowAll(!showAll)}
                className={`cursor-pointer underline-offset-2 hover:underline ${mutedText}`}
              >
                {showAll
                  ? 'Show latest only'
                  : `Show all ${events.length} events`}
              </button>
            )
          }
        >
          {events.slice(hiddenCount).map((event, index) => (
            <EventRow key={hiddenCount + index} event={event} />
          ))}
        </LineSection>
      )}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? sectionId : undefined}
        aria-label={`${open ? 'Collapse' : 'Expand'} history`}
        onClick={() => setOpen(!open)}
        className="group flex items-center gap-2 cursor-pointer"
      >
        <RoundedButtonDiv icon={open ? faChevronUp : faChevronDown} size="sm" />
        <span className={cn('select-none', mutedText)}>
          {open ? 'Collapse' : 'Expand'}
        </span>
      </button>
    </div>
  );
};

export default AirlineHistory;
