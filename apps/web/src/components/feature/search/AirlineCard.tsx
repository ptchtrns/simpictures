import Link from 'next/link';
import { faAngleRight } from '@fortawesome/free-solid-svg-icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import BlockElement from '@/components/common/BlockElement';
import getCountryName from '@/lib/utils/getCountryName';
import countryCodeToEmoji from '@/lib/utils/countryCodeToEmoji';
import { AIRLINE_TYPES } from '@/schemas/catalog.schema';
import type { FoundAirline } from '@/db/queries/data';

export const AirlineCard = ({ airline }: { airline: FoundAirline }) => {
  // IATA codes first, then ICAO, e.g. "BA / BAW / SHT"
  const codes = [
    ...airline.iataCodes,
    ...airline.designators.map(({ icao }) => icao),
  ];
  const typeLabel = AIRLINE_TYPES.find(
    ({ value }) => value === airline.type,
  )?.label;
  const details = [
    typeLabel,
    airline.ceasedYear && `Ceased in ${airline.ceasedYear}`,
  ].filter(Boolean);

  return (
    <Link href={`/airline/${airline.id}`}>
      <BlockElement className="p-6 flex items-center gap-4 h-full">
        <div className="grow min-w-0">
          <span className="block text-xl font-bold truncate">
            {airline.name}
          </span>
          {codes.length > 0 && (
            <span className="block font-semibold">{codes.join(' / ')}</span>
          )}
          {airline.country && (
            <span className="block text-sp-gray-500 dark:text-sp-gray-400 truncate">
              <span aria-hidden="true">
                {countryCodeToEmoji(airline.country)}
              </span>{' '}
              {getCountryName(airline.country)}
            </span>
          )}
          {details.length > 0 && (
            <span className="block text-sp-gray-500 dark:text-sp-gray-400">
              {details.join(', ')}
            </span>
          )}
        </div>
        <FontAwesomeIcon
          aria-hidden="true"
          icon={faAngleRight}
          className="text-xl text-sp-gray-500 dark:text-sp-gray-400"
        />
      </BlockElement>
    </Link>
  );
};
