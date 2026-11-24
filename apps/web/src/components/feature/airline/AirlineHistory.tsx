'use client';

import { useState } from 'react';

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

/* History of the airline as a list of changes, oldest first. */
const AirlineHistory = ({ airline }: { airline: AirlineDetails }) => {
  const [expanded, setExpanded] = useState(false);
  const events = airlineEvents(airline);
  if (events.length === 0) return null;

  const hiddenCount =
    !expanded && events.length > MAX_EVENTS ? events.length - LATEST_EVENTS : 0;

  return (
    <LineSection
      title="History"
      action={
        events.length > MAX_EVENTS && (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded(!expanded)}
            className={`cursor-pointer underline-offset-2 hover:underline ${mutedText}`}
          >
            {expanded ? 'Show latest only' : `Show all ${events.length} events`}
          </button>
        )
      }
    >
      {events.slice(hiddenCount).map((event, index) => (
        <EventRow key={hiddenCount + index} event={event} />
      ))}
    </LineSection>
  );
};

export default AirlineHistory;
