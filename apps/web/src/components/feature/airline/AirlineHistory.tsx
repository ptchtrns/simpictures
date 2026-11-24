'use client';

import {
  ExpandableSections,
  GrayLabel,
  InnerLineSection,
  LineItem,
  LineRow,
  formatDay,
  mutedText,
} from '@/components/feature/catalog/EntryBlocks';
import { cn } from '@/lib/utils/cn';
import type { AirlineDetails } from '@/db/queries/data';
import AirlineLink from './AirlineLink';
import { airlineEvents, type AirlineEvent } from './airlineEvents';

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
  const events = airlineEvents(airline);
  if (events.length === 0) return null;

  return (
    <ExpandableSections label="history">
      <InnerLineSection title="History">
        {events.map((event, index) => (
          <EventRow key={index} event={event} />
        ))}
      </InnerLineSection>
    </ExpandableSections>
  );
};

export default AirlineHistory;
