'use client';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { LabelButton } from '@/components/common/Label';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import type { PicturesFilter } from '@/schemas/pictureList.schema';
import {
  categorySelectionLabel,
  clearedFilters,
  pictureFilterFields,
  pictureLicenseLabels,
  pictureRatioLabels,
  type PictureFilterField,
} from './pictureListOptions';
import {
  usePublishedAirlineNames,
  type AirlineName,
} from './usePublishedAirlineNames';

type Chip = { key: string; text: string; remove: () => PicturesFilter };

const without = <T,>(values: readonly T[] | undefined, value: T) =>
  values?.filter((item) => item !== value);

/** The viewer's filters as removable labels, so a filtered list says why. */
const ActiveFilterChips = ({
  filter,
  onChange,
  flightsims,
  knownAirlines,
  fields = pictureFilterFields,
}: {
  filter: PicturesFilter;
  onChange: (filter: PicturesFilter) => void;
  flightsims: FlightsimOption[];
  knownAirlines?: AirlineName[];
  /** Filters the viewer can set, the ones the page fixes get no chip. */
  fields?: readonly PictureFilterField[];
}) => {
  const own = Object.fromEntries(
    fields.map((field) => [field, filter[field]]),
  ) as PicturesFilter;
  const airlines = usePublishedAirlineNames(own.airlineIds, knownAirlines);

  const chips: Chip[] = [
    ...(own.categories ?? []).map((value) => ({
      key: `category-${value}`,
      text: categorySelectionLabel(value),
      remove: () => ({
        ...filter,
        categories: without(filter.categories, value),
      }),
    })),
    ...(own.flightsimIds ?? []).map((id) => ({
      key: `flightsim-${id}`,
      text:
        flightsims.find((sim) => sim.id === id)?.name ??
        `Flight simulator ID ${id}`,
      remove: () => ({
        ...filter,
        flightsimIds: without(filter.flightsimIds, id),
      }),
    })),
    ...(own.airlineIds ?? []).map((id) => ({
      key: `airline-${id}`,
      text: airlines.nameOf(id),
      remove: () => ({ ...filter, airlineIds: without(filter.airlineIds, id) }),
    })),
    ...(own.locationAirportIcaos ?? []).map((icao) => ({
      key: `airport-${icao}`,
      text: `At ${icao}`,
      remove: () => ({
        ...filter,
        locationAirportIcaos: without(filter.locationAirportIcaos, icao),
      }),
    })),
    ...(own.departureAirportIcaos ?? []).map((icao) => ({
      key: `departure-${icao}`,
      text: `From ${icao}`,
      remove: () => ({
        ...filter,
        departureAirportIcaos: without(filter.departureAirportIcaos, icao),
      }),
    })),
    ...(own.arrivalAirportIcaos ?? []).map((icao) => ({
      key: `arrival-${icao}`,
      text: `To ${icao}`,
      remove: () => ({
        ...filter,
        arrivalAirportIcaos: without(filter.arrivalAirportIcaos, icao),
      }),
    })),
    ...(own.aircraftTypeDesignators ?? []).map((designator) => ({
      key: `aircraft-type-${designator}`,
      text: designator,
      remove: () => ({
        ...filter,
        aircraftTypeDesignators: without(
          filter.aircraftTypeDesignators,
          designator,
        ),
      }),
    })),
    ...(own.aircraftRegistration
      ? [
          {
            key: 'registration',
            text: own.aircraftRegistration.toUpperCase(),
            remove: () => ({ ...filter, aircraftRegistration: undefined }),
          },
        ]
      : []),
    ...(own.aspectRatios ?? []).map((ratio) => ({
      key: `ratio-${ratio}`,
      text: pictureRatioLabels[ratio],
      remove: () => ({
        ...filter,
        aspectRatios: without(filter.aspectRatios, ratio),
      }),
    })),
    ...(own.licenses ?? []).map((license) => ({
      key: `license-${license}`,
      text: pictureLicenseLabels[license],
      remove: () => ({
        ...filter,
        licenses: without(filter.licenses, license),
      }),
    })),
  ];

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center mb-2 px-2">
      {chips.map(({ key, text, remove }) => (
        <LabelButton
          key={key}
          text={text}
          aria-label={`Remove filter ${text}`}
          className="cursor-pointer"
          onClick={() => onChange(remove())}
        >
          <FontAwesomeIcon
            aria-hidden="true"
            icon={faXmark}
            className="ml-1.5"
          />
        </LabelButton>
      ))}
      <button
        type="button"
        className="mb-1 ml-1 text-sp-gray-500 dark:text-sp-gray-400 hover:text-sp-blue-400 cursor-pointer"
        onClick={() => onChange(clearedFilters(filter, fields))}
      >
        Clear filters
      </button>
    </div>
  );
};

export default ActiveFilterChips;
