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
  return (
    <div className="grid lg:grid-cols-2 2xl:grid-cols-3 py-1 gap-2 md:gap-4">
      {data.departureAirportIcao && data.arrivalAirportIcao && (
        <BlockElement
          bgVariant="alternative"
          className="p-4 flex flex-col justify-between overflow-hidden"
        >
          <div className="flex items-center gap-2">
            <div className="max-w-[40%] overflow-hidden inline-block">
              <span className="block text-2xl font-bold flex-1">
                {data.departureAirportIcao}
              </span>
              <span className="block text-left text-sp-gray-500 dark:text-sp-gray-400 truncate">
                {data.departureAirportMunicipality || data.departureAirportName}
              </span>
            </div>
            <FontAwesomeIcon
              aria-hidden="true"
              icon={faArrowRight}
              className="text-sp-gray-500 dark:text-sp-gray-400 px-2"
            />
            <div className="max-w-[40%] inline-block">
              <span className="block text-2xl font-bold flex-1">
                {data.arrivalAirportIcao}
              </span>
              <span className="block text-left text-sp-gray-500 dark:text-sp-gray-400 truncate">
                {data.arrivalAirportMunicipality || data.arrivalAirportName}
              </span>
            </div>
          </div>
          {data.flightTime && data.flightTime > 0 ? (
            <span className="block">
              {convertZuluToFullTime(data.flightTime.toString())},{' '}
              {data.flightDistance}nm
            </span>
          ) : (
            <></>
          )}
        </BlockElement>
      )}
      {data.aircraftRegistration ? (
        <BlockElement
          bgVariant="alternative"
          className="p-4 flex flex-col justify-evenly overflow-hidden"
        >
          <span className="text-xl font-bold block">
            {data.aircraftRegistration}
          </span>
          <span className="text-xl font-bold block">{data.aircraftName}</span>
          <span className="block text-sp-gray-500 dark:text-sp-gray-400">
            for {data.flightsimName}
          </span>
        </BlockElement>
      ) : (
        <BlockElement
          bgVariant="alternative"
          className="p-4 flex flex-col justify-evenly overflow-hidden"
        >
          <span className="text-xl font-bold block">{data.flightsimName}</span>
        </BlockElement>
      )}
      <BlockElement
        bgVariant="alternative"
        className="p-4 flex flex-col justify-evenly overflow-hidden"
      >
        {data.callsign && (
          <>
            {data.airlineCallsign && (
              <span className="text-sp-gray-500 dark:text-sp-gray-400 block">
                {data.airlineCallsign}
              </span>
            )}
            <span className="text-xl font-bold">
              {data.callsign} {data.flightNumber && `(${data.flightNumber})`}
            </span>
          </>
        )}
        <span className="block">
          {(data.airlineName && `Operated by ${data.airlineName}`) ??
            'Private operator'}
        </span>
      </BlockElement>
    </div>
  );
}
