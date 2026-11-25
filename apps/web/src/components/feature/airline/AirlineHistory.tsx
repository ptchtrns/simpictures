'use client';

import { GrayLabel, formatDay } from '@/components/feature/catalog/EntryBlocks';
import { DataTable } from '@/components/feature/data/DataTable';
import { cn } from '@/lib/utils/cn';
import type { AirlineDetails } from '@/db/queries/data';
import AirlineLink from './AirlineLink';
import { airlineEvents, type AirlineEvent } from './airlineEvents';

const EventTitle = ({ event }: { event: AirlineEvent }) => (
  <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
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
  </span>
);

/* History of the airline as a table of changes, oldest first. */
const AirlineHistory = ({ airline }: { airline: AirlineDetails }) => (
  <DataTable
    title="History"
    rows={airlineEvents(airline)}
    rowKey={(_, index) => index}
    columns={[
      {
        label: 'Date',
        cell: ({ date }) => (date ? formatDay(date) : 'No date'),
      },
      { label: 'Event', cell: (event) => <EventTitle event={event} /> },
      { label: 'Details', cell: ({ details }) => details.join(', ') },
    ]}
  />
);

export default AirlineHistory;
