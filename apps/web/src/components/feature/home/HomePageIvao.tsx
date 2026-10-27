'use client';

import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faAngleLeft,
  faAngleRight,
  faPlane,
} from '@fortawesome/free-solid-svg-icons';
import Image from 'next/image';
import { displayDate } from '@/lib/utils/displayDate';
import { cn } from '@/lib/utils/cn';
import Modal from '@/components/common/Modal';
import { IvaoEvent } from '@/types/data/ivaoEvent';
import Markdown from 'react-markdown';
import { CustomMDComponents } from '../mdx/CustomMDXComponents';
import { Button } from '../../common/Button';
import { useSwipeable } from 'react-swipeable';
import BlockElement from '../../common/BlockElement';
import SkeletonElement from '../../common/SkeletonElement';
import { LabelDiv } from '../../common/Label';

const utcMidnight = (d: Date): number =>
  Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());

const formatUTCFull = (timestamp: number): string => {
  const todayMidnight = utcMidnight(new Date());
  const tomorrowMidnight = todayMidnight + 86_400_000;

  if (timestamp === todayMidnight) return 'Today';
  if (timestamp === tomorrowMidnight) return 'Tomorrow';

  return new Date(timestamp).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
};

export const HomePageIvao = ({ data }: { data: IvaoEvent[] }) => {
  const todayMidnight = utcMidnight(new Date());

  // sorted list of unique UTC midnight timestamps that have events
  const eventDates = [
    ...new Set(
      data
        .filter((e) => new Date(e.startDate).getTime() >= todayMidnight)
        .map((e) => utcMidnight(new Date(e.startDate))),
    ),
  ].sort((a, b) => a - b);

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [eventInfoModal, setEventInfoModal] = useState(false);
  const [chosenEvent, setChosenEvent] = useState<IvaoEvent | null>(null);

  const selectedDate = eventDates[selectedIndex] ?? todayMidnight;
  const hasPrev = selectedIndex > 0;
  const hasNext = selectedIndex < eventDates.length - 1;

  const eventsForDay = data.filter(
    (e) => utcMidnight(new Date(e.startDate)) === selectedDate,
  );

  const swipeHandlers = useSwipeable({
    onSwipedLeft: () =>
      !eventInfoModal && hasNext && setSelectedIndex(selectedIndex + 1),
    onSwipedRight: () =>
      !eventInfoModal && hasPrev && setSelectedIndex(selectedIndex - 1),
  });

  return (
    <BlockElement {...swipeHandlers}>
      <div className="m-4">
        {/* header */}
        <div className="w-full flex flex-row justify-between items-center my-4">
          <h2 className="font-bold text-lg">IVAO Events</h2>
          {/* date navigator */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => hasPrev && setSelectedIndex(selectedIndex - 1)}
              disabled={!hasPrev}
              aria-label="Previous day"
              className="p-1 text-sp-gray-500 dark:text-sp-gray-400 disabled:opacity-30"
            >
              <FontAwesomeIcon
                aria-hidden="true"
                icon={faAngleLeft}
                className="w-4 h-4"
              />
            </button>

            <span className="text-sm font-medium text-sp-gray-700 dark:text-sp-gray-200">
              {formatUTCFull(selectedDate)}
            </span>

            <button
              onClick={() => hasNext && setSelectedIndex(selectedIndex + 1)}
              disabled={!hasNext}
              aria-label="Next day"
              className="p-1 text-sp-gray-500 dark:text-sp-gray-400 disabled:opacity-30"
            >
              <FontAwesomeIcon
                aria-hidden="true"
                icon={faAngleRight}
                className="w-4 h-4"
              />
            </button>
          </div>
        </div>

        {/* event list */}
        <div className="flex flex-col gap-4 overflow-y-scroll h-86 md:h-116">
          {eventsForDay.length === 0 ? (
            <p className="text-sm text-sp-gray-500 dark:text-sp-gray-400 text-center mt-8">
              No events on this day
            </p>
          ) : (
            eventsForDay.map((networkEvent: IvaoEvent, index: number) => (
              <button
                key={'ivao-event-' + networkEvent.id + index}
                onClick={() => {
                  setEventInfoModal(true);
                  setChosenEvent(networkEvent);
                }}
                className="flex flex-col items-start gap-1 text-left not-last:pb-3 not-last:border-b border-b-sp-gray-200 dark:border-b-sp-gray-600"
              >
                <h3 className="font-bold text-base flex items-center gap-2">
                  {new Date(networkEvent.startDate) <= new Date() &&
                    new Date() <= new Date(networkEvent.endDate) && (
                      <span className="inline-block w-2.5 h-2.5 rounded-full bg-sp-green-400 animate-pulse" />
                    )}
                  {networkEvent.title}
                </h3>
                <p className="text-sp-gray-500 dark:text-sp-gray-400">
                  {`${new Date(networkEvent.startDate)
                    .getUTCHours()
                    .toString()
                    .padStart(2, '0')}${new Date(networkEvent.startDate)
                    .getUTCMinutes()
                    .toString()
                    .padStart(2, '0')}Z`}{' '}
                  –{' '}
                  {`${new Date(networkEvent.endDate)
                    .getUTCHours()
                    .toString()
                    .padStart(2, '0')}${new Date(networkEvent.endDate)
                    .getUTCMinutes()
                    .toString()
                    .padStart(2, '0')}Z`}
                </p>
              </button>
            ))
          )}
        </div>

        {/* event detail modal */}
        <Modal
          isOpen={eventInfoModal}
          onClose={() => setEventInfoModal(false)}
          withCloseButton
          label="Event Details"
        >
          {chosenEvent && (
            <div className="pt-10">
              <div
                className={cn(
                  'aspect-[16/9] rounded-xl w-full mb-2 relative overflow-hidden bg-sp-gray-300 dark:bg-sp-gray-500',
                )}
              >
                {/* Keyed so the previous banner isn't shown while the next loads */}
                <Image
                  key={chosenEvent.id}
                  src={chosenEvent.imageUrl}
                  alt={chosenEvent.title}
                  fill
                  unoptimized
                />
              </div>
              <h2 className="font-bold mt-6 text-xl">{chosenEvent.title}</h2>
              <p className="text-sp-gray-500 dark:text-sp-gray-400 mt-2">
                {displayDate(new Date(chosenEvent.startDate), true, true)} –{' '}
                {`${new Date(chosenEvent.endDate)
                  .getUTCHours()
                  .toString()
                  .padStart(2, '0')}${new Date(chosenEvent.endDate)
                  .getUTCMinutes()
                  .toString()
                  .padStart(2, '0')}Z`}
              </p>
              <div className="mt-2">
                {chosenEvent.routes &&
                  [...new Set(chosenEvent.airports)].map((airport) => (
                    <LabelDiv
                      key={`ivao-event-${chosenEvent.id}-popup-airport-${airport}`}
                      text={airport}
                    />
                  ))}
              </div>
              <div>
                <Markdown components={CustomMDComponents}>
                  {chosenEvent.description}
                </Markdown>
              </div>
              <div>
                <Button
                  icon={faPlane}
                  text="More info"
                  href={chosenEvent.infoUrl}
                  isExternal
                  variant="green"
                />
              </div>
            </div>
          )}
        </Modal>
      </div>
    </BlockElement>
  );
};

export const HomePageIvaoSkeleton = () => {
  return (
    <BlockElement>
      <div className="m-4">
        <div className="w-full flex flex-row justify-between items-center my-4">
          <h2 className="font-bold text-lg">IVAO Events</h2>
        </div>
        <div className="flex flex-col gap-4 overflow-y-scroll h-116">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              className="flex flex-col items-start gap-4 text-left not-last:pb-3 not-last:border-b border-b-sp-gray-200 dark:border-b-sp-gray-600"
              key={index}
            >
              <SkeletonElement className="h-5 w-3/4" />
              <SkeletonElement className="h-3 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </BlockElement>
  );
};
