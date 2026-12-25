import { cacheLife } from 'next/cache';
import { faChartSimple, faClock } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import { Button } from '@/components/common/Button';
import { LATEST_RECAP_YEAR, recapPath } from '@/lib/constants/recap';
import { cn } from '@/lib/utils/cn';
import { heroText } from './RecapBlocks';

// Recaps are news until the end of the following January
const isRecapNew = async () => {
  'use cache';
  cacheLife('hours');
  return Date.now() < Date.UTC(LATEST_RECAP_YEAR + 1, 1, 1);
};

/* Invitation to the latest recap, gone once it is old news. */
const RecapBanner = async () => {
  if (!(await isRecapNew())) return null;

  return (
    <div className="relative isolate overflow-hidden rounded-xl bg-recap-hero text-sp-gray-200 mb-4 px-6 py-5 sm:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-x-8 gap-y-4">
      <FontAwesomeIcon
        aria-hidden="true"
        icon={faClock}
        className="absolute -z-1 -top-4 -left-10 text-[9rem] text-white/7"
      />
      <div>
        <h2 className={cn('text-3xl sm:text-4xl font-black', heroText)}>
          {LATEST_RECAP_YEAR} Recap
        </h2>
        <p className="text-balance">
          How your own year went, the most flown aircraft and the most liked
          pictures.
        </p>
      </div>
      <Button
        icon={faChartSimple}
        href={recapPath(LATEST_RECAP_YEAR)}
        variant="white"
        text="See the recap"
        className="self-start sm:self-auto shrink-0"
      />
    </div>
  );
};

export default RecapBanner;
