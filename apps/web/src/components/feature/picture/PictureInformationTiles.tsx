import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRight } from '@fortawesome/free-solid-svg-icons';

import BlockElement from '@/components/common/BlockElement';
import convertZuluToFullTime from '@/lib/utils/convertMinutesToReadableTime';
import { pgFullPicture } from '@/types/data/pgPicture';

export default function PictureInformationTiles({
  data,
}: {
  data: pgFullPicture;
}) {
  const addonName = data.addons?.[0]?.name;
  const hasAircraftTile = Boolean(
    addonName || data.aircraftRegistration || data.aircraftCode,
  );

  const departure = data.departureAirportIcao || data.departureAirportName;
  const arrival = data.arrivalAirportIcao || data.arrivalAirportName;
  const departureCity = data.departureAirportIcao
    ? data.departureAirportMunicipality || data.departureAirportName
    : null;
  const arrivalCity = data.arrivalAirportIcao
    ? data.arrivalAirportMunicipality || data.arrivalAirportName
    : null;
  const hasBlockTime = Boolean(data.flightTime && data.flightTime > 0);
  const hasDistance = Boolean(data.flightDistance && data.flightDistance > 0);
  const flightSummary = [
    hasBlockTime && convertZuluToFullTime(data.flightTime!.toString()),
    hasDistance && `${data.flightDistance}nm`,
  ]
    .filter(Boolean)
    .join(', ');
  const hasRouteTile = Boolean(
    departure || arrival || data.callsign || data.flightNumber || flightSummary,
  );

  if (!hasAircraftTile && !hasRouteTile) {
    return null;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 py-1 gap-2 md:gap-4">
      {hasAircraftTile && (
        <BlockElement
          bgVariant="alternative"
          className="p-4 flex flex-col gap-3 overflow-hidden"
        >
          {addonName && (
            <span className="text-lg font-bold leading-snug block truncate">
              {addonName}
            </span>
          )}
          {(data.aircraftRegistration || data.aircraftCode) && (
            <div className="flex flex-col gap-0.5">
              {data.aircraftRegistration && (
                <span className="block text-base font-semibold truncate">
                  {data.aircraftRegistration}
                </span>
              )}
              {data.aircraftCode && (
                <span className="block text-sm text-sp-gray-500 dark:text-sp-gray-400 truncate">
                  {data.aircraftCode}
                </span>
              )}
            </div>
          )}
        </BlockElement>
      )}
      {hasRouteTile && (
        <BlockElement
          bgVariant="alternative"
          className="p-4 flex flex-col gap-3 overflow-hidden"
        >
          {departure && arrival && (
            <div className="flex items-center gap-2">
              <div className="max-w-[40%] overflow-hidden inline-block">
                <span className="block text-2xl font-bold leading-snug truncate">
                  {departure}
                </span>
                {departureCity && (
                  <span className="block text-sm text-left text-sp-gray-500 dark:text-sp-gray-400 truncate">
                    {departureCity}
                  </span>
                )}
              </div>
              <FontAwesomeIcon
                aria-hidden="true"
                icon={faArrowRight}
                className="text-sp-gray-500 dark:text-sp-gray-400 px-1"
              />
              <div className="max-w-[40%] overflow-hidden inline-block">
                <span className="block text-2xl font-bold leading-snug truncate">
                  {arrival}
                </span>
                {arrivalCity && (
                  <span className="block text-sm text-left text-sp-gray-500 dark:text-sp-gray-400 truncate">
                    {arrivalCity}
                  </span>
                )}
              </div>
            </div>
          )}
          {(data.callsign || data.flightNumber) && (
            <div className="flex flex-col gap-0.5">
              {data.airlineCallsign && (
                <span className="text-sm text-sp-gray-500 dark:text-sp-gray-400 truncate">
                  {data.airlineCallsign}
                </span>
              )}
              <span className="text-base font-semibold truncate">
                {[data.callsign, data.flightNumber && `(${data.flightNumber})`]
                  .filter(Boolean)
                  .join(' ')}
              </span>
            </div>
          )}
          {(flightSummary || data.airlineName) && (
            <div className="flex flex-col gap-0.5">
              {flightSummary && (
                <span className="block text-sm text-sp-gray-500 dark:text-sp-gray-400">
                  {flightSummary}
                </span>
              )}
              {data.airlineName && (
                <span className="block text-sm text-sp-gray-500 dark:text-sp-gray-400 truncate">
                  Operated by {data.airlineName}
                </span>
              )}
            </div>
          )}
        </BlockElement>
      )}
    </div>
  );
}
