'use client';

import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { LabelButton } from '@/components/common/Label';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import type { PicturesFilter } from '@/schemas/pictureList.schema';
import { categorySelectionLabel } from './categorySelections';
import {
  clearedFilters,
  pictureLicenseLabels,
  pictureRatioLabels,
  type PictureFilterField,
  type PictureListConfig,
} from './pictureListOptions';
import {
  usePublishedAirlineNames,
  type AirlineName,
} from './usePublishedAirlineNames';

/** One value of a filter field, an item of its list or the field itself. */
type FieldValue<F extends PictureFilterField> =
  NonNullable<PicturesFilter[F]> extends readonly (infer Item)[]
    ? Item
    : NonNullable<PicturesFilter[F]>;

type ChipTexts = {
  [F in PictureFilterField]: (value: FieldValue<F>) => string;
};

const valuesOf = <F extends PictureFilterField>(
  filter: PicturesFilter,
  field: F,
) => {
  const value = filter[field];
  if (value === undefined) return [];
  return (Array.isArray(value) ? value : [value]) as FieldValue<F>[];
};

/** The filter with one value taken out of a field. */
const withoutValue = (
  filter: PicturesFilter,
  field: PictureFilterField,
  value: unknown,
): PicturesFilter => {
  const current = filter[field];
  return {
    ...filter,
    [field]: Array.isArray(current)
      ? current.filter((item) => item !== value)
      : undefined,
  };
};

/** The viewer's filters as removable labels, so a filtered list says why. */
const ActiveFilterChips = ({
  filter,
  onChange,
  config,
  flightsims,
  knownAirlines,
}: {
  filter: PicturesFilter;
  onChange: (filter: PicturesFilter) => void;
  /** Its fields are the ones with chips, the page's fixed filters have none. */
  config: PictureListConfig;
  flightsims: FlightsimOption[];
  knownAirlines?: AirlineName[];
}) => {
  const airlines = usePublishedAirlineNames(
    config.fields.includes('airlineIds') ? filter.airlineIds : undefined,
    knownAirlines,
  );

  const chipTexts: ChipTexts = {
    categories: categorySelectionLabel,
    flightsimIds: (id) =>
      flightsims.find((sim) => sim.id === id)?.name ??
      `Flight simulator ID ${id}`,
    airlineIds: (id) => airlines.nameOf(id),
    locationAirportIcaos: (icao) => `At ${icao}`,
    departureAirportIcaos: (icao) => `From ${icao}`,
    arrivalAirportIcaos: (icao) => `To ${icao}`,
    aircraftTypeDesignators: (designator) => designator,
    aircraftRegistration: (registration) => registration.toUpperCase(),
    aspectRatios: (ratio) => pictureRatioLabels[ratio],
    licenses: (license) => pictureLicenseLabels[license],
  };

  const chipsOf = <F extends PictureFilterField>(field: F) =>
    valuesOf(filter, field).map((value) => ({
      key: `${field}-${value}`,
      text: chipTexts[field](value),
      remove: () => withoutValue(filter, field, value),
    }));

  const chips = config.fields.flatMap(chipsOf);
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
        onClick={() => onChange(clearedFilters(filter, config.fields))}
      >
        Clear filters
      </button>
    </div>
  );
};

export default ActiveFilterChips;
