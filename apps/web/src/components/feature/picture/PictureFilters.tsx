'use client';

import { ReactNode, useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBuilding,
  faLocationDot,
  faPlane,
  faPlaneArrival,
  faPlaneDeparture,
  faXmark,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons';
import Input from '@/components/common/Input';
import StyledCheckbox from '@/components/common/Checkbox';
import SearchableSelect from '@/components/common/SearchableSelect';
import { Button } from '@/components/common/Button';
import { PopoverTitle } from '@/components/common/Popover';
import { useAsyncSelectLoaders } from '@/lib/hooks/useAsyncSelectLoaders';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import {
  MAX_REGISTRATION_LENGTH,
  pictureLicenseFilters,
  pictureRatios,
  type PicturesFilter,
} from '@/schemas/pictureList.schema';
import CategoryFilter from './CategoryFilter';
import {
  activeFilterCount,
  clearedFilters,
  pictureLicenseLabels,
  pictureRatioLabels,
  toggleValue,
  type PictureFilterField,
  type PictureListConfig,
} from './pictureListOptions';
import {
  usePublishedAirlineNames,
  type AirlineName,
} from './usePublishedAirlineNames';

const REGISTRATION_DELAY = 400;

type SelectOption = { value: string; label: string };

const CheckboxGroup = ({
  legend,
  children,
}: {
  legend: string;
  children: ReactNode;
}) => (
  <fieldset>
    <legend className="font-bold mb-2">{legend}</legend>
    {children}
  </fieldset>
);

/** Applies the typed registration once typing pauses. */
const RegistrationFilter = ({
  value,
  onCommit,
}: {
  value: string | undefined;
  onCommit: (value: string | undefined) => void;
}) => {
  const [draft, setDraft] = useState(value ?? '');
  // Follows changes made elsewhere, e.g. the filter removed from its chip.
  const [lastValue, setLastValue] = useState(value);
  if (lastValue !== value) {
    setLastValue(value);
    setDraft(value ?? '');
  }

  useEffect(() => {
    const next = draft.trim() || undefined;
    if (next === value) return;
    const timeout = setTimeout(() => onCommit(next), REGISTRATION_DELAY);
    return () => clearTimeout(timeout);
  }, [draft, value, onCommit]);

  return (
    <Input
      label="Aircraft registration"
      icon={faPlane}
      type="text"
      placeholder="OH-LZG"
      id="picture-filter-registration"
      maxLength={MAX_REGISTRATION_LENGTH}
      autoComplete="off"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
    />
  );
};

const AirportFilter = ({
  id,
  label,
  icon,
  icaos,
  onChange,
  loadOptions,
}: {
  id: string;
  label: string;
  icon: IconDefinition;
  icaos: string[] | undefined;
  onChange: (icaos: string[]) => void;
  loadOptions: ReturnType<
    typeof useAsyncSelectLoaders
  >['loadPublishedAirportOptions'];
}) => (
  <SearchableSelect
    isMulti
    id={id}
    label={label}
    icon={icon}
    placeholder="Search by ICAO code or name"
    loadOptions={loadOptions}
    // Picked airports show as their ICAO code, the URL keeps only the code.
    value={(icaos ?? []).map((icao) => ({ value: icao, label: icao }))}
    onChange={(options: SelectOption[] | null) =>
      onChange((options ?? []).map((option) => option.value))
    }
  />
);

/** Filters of a picture list, applied as soon as they change. */
const PictureFilters = ({
  filter,
  onChange,
  config,
  flightsims,
  knownAirlines,
}: {
  filter: PicturesFilter;
  onChange: (filter: PicturesFilter) => void;
  config: PictureListConfig;
  flightsims: FlightsimOption[];
  knownAirlines?: AirlineName[];
}) => {
  const {
    loadPublishedAirportOptions,
    loadPublishedAirlineOptions,
    loadPublishedAircraftTypeOptions,
  } = useAsyncSelectLoaders();
  const airlines = usePublishedAirlineNames(filter.airlineIds, knownAirlines);
  const shows = (field: PictureFilterField) => config.fields.includes(field);

  return (
    <>
      <div className="flex items-center justify-between gap-4 min-h-10">
        <PopoverTitle className="font-bold">Filter pictures</PopoverTitle>
        {activeFilterCount(filter, config.fields) > 0 && (
          <Button
            text="Clear filters"
            icon={faXmark}
            size="small"
            onClick={() => onChange(clearedFilters(filter, config.fields))}
          />
        )}
      </div>
      <div className="flex flex-col gap-6 mt-4">
        {shows('categories') && (
          <CheckboxGroup legend="Category">
            <CategoryFilter
              selections={filter.categories ?? []}
              onChange={(categories) => onChange({ ...filter, categories })}
            />
          </CheckboxGroup>
        )}
        {shows('flightsimIds') && (
          <CheckboxGroup legend="Flight simulator">
            {flightsims.map((sim) => (
              <StyledCheckbox
                key={sim.id}
                id={`picture-filter-flightsim-${sim.id}`}
                checked={filter.flightsimIds?.includes(sim.id) ?? false}
                onChange={() =>
                  onChange({
                    ...filter,
                    flightsimIds: toggleValue(filter.flightsimIds, sim.id),
                  })
                }
              >
                {sim.name}
              </StyledCheckbox>
            ))}
          </CheckboxGroup>
        )}
        {shows('airlineIds') && (
          <SearchableSelect
            isMulti
            id="picture-filter-airline"
            label="Airline"
            icon={faBuilding}
            placeholder="Search by name or code"
            loadOptions={loadPublishedAirlineOptions}
            value={(filter.airlineIds ?? []).map((id) => ({
              value: String(id),
              label: airlines.nameOf(id),
            }))}
            onChange={(options: SelectOption[] | null) => {
              const picked = (options ?? []).map((option) => ({
                id: Number(option.value),
                name: option.label,
              }));
              airlines.remember(picked);
              onChange({
                ...filter,
                airlineIds: picked.map((airline) => airline.id),
              });
            }}
          />
        )}
        {shows('locationAirportIcaos') && (
          <AirportFilter
            id="picture-filter-airport"
            label="Taken at airport"
            icon={faLocationDot}
            icaos={filter.locationAirportIcaos}
            onChange={(locationAirportIcaos) =>
              onChange({ ...filter, locationAirportIcaos })
            }
            loadOptions={loadPublishedAirportOptions}
          />
        )}
        {shows('departureAirportIcaos') && (
          <AirportFilter
            id="picture-filter-departure"
            label="Departure airport"
            icon={faPlaneDeparture}
            icaos={filter.departureAirportIcaos}
            onChange={(departureAirportIcaos) =>
              onChange({ ...filter, departureAirportIcaos })
            }
            loadOptions={loadPublishedAirportOptions}
          />
        )}
        {shows('arrivalAirportIcaos') && (
          <AirportFilter
            id="picture-filter-arrival"
            label="Arrival airport"
            icon={faPlaneArrival}
            icaos={filter.arrivalAirportIcaos}
            onChange={(arrivalAirportIcaos) =>
              onChange({ ...filter, arrivalAirportIcaos })
            }
            loadOptions={loadPublishedAirportOptions}
          />
        )}
        {shows('aircraftTypeDesignators') && (
          <SearchableSelect
            isMulti
            id="picture-filter-aircraft-type"
            label="Aircraft type"
            icon={faPlane}
            placeholder="Search by designator or model, e.g. A20N"
            loadOptions={loadPublishedAircraftTypeOptions}
            value={(filter.aircraftTypeDesignators ?? []).map((designator) => ({
              value: designator,
              label: designator,
            }))}
            onChange={(options: SelectOption[] | null) =>
              onChange({
                ...filter,
                aircraftTypeDesignators: (options ?? []).map(
                  (option) => option.value,
                ),
              })
            }
          />
        )}
        {shows('aircraftRegistration') && (
          <RegistrationFilter
            value={filter.aircraftRegistration}
            onCommit={(aircraftRegistration) =>
              onChange({ ...filter, aircraftRegistration })
            }
          />
        )}
        {shows('aspectRatios') && (
          <CheckboxGroup legend="Aspect ratio">
            <div className="flex flex-wrap gap-x-6">
              {pictureRatios.map((ratio) => (
                <StyledCheckbox
                  key={ratio}
                  id={`picture-filter-ratio-${ratio.replace('/', '-')}`}
                  checked={filter.aspectRatios?.includes(ratio) ?? false}
                  onChange={() =>
                    onChange({
                      ...filter,
                      aspectRatios: toggleValue(filter.aspectRatios, ratio),
                    })
                  }
                >
                  {pictureRatioLabels[ratio]}
                </StyledCheckbox>
              ))}
            </div>
          </CheckboxGroup>
        )}
        {shows('licenses') && (
          <CheckboxGroup legend="License">
            {pictureLicenseFilters.map((license) => (
              <StyledCheckbox
                key={license}
                id={`picture-filter-license-${license}`}
                checked={filter.licenses?.includes(license) ?? false}
                onChange={() =>
                  onChange({
                    ...filter,
                    licenses: toggleValue(filter.licenses, license),
                  })
                }
              >
                {pictureLicenseLabels[license]}
              </StyledCheckbox>
            ))}
          </CheckboxGroup>
        )}
      </div>
    </>
  );
};

export default PictureFilters;
