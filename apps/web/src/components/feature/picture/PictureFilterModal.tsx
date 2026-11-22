'use client';

import { ReactNode, useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBuilding,
  faCheck,
  faChevronDown,
  faLocationDot,
  faPlane,
  faPlaneArrival,
  faPlaneDeparture,
  faXmark,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons';
import { pictureCategories } from '@simpictures/shared';
import Modal from '@/components/common/Modal';
import Input from '@/components/common/Input';
import StyledCheckbox from '@/components/common/Checkbox';
import SearchableSelect from '@/components/common/SearchableSelect';
import { Button } from '@/components/common/Button';
import { useAsyncSelectLoaders } from '@/lib/hooks/useAsyncSelectLoaders';
import { cn } from '@/lib/utils/cn';
import type { FlightsimOption } from '@/components/feature/moderation/database/AddonLinkFields';
import {
  pictureLicenseFilters,
  pictureRatios,
  type CategorySelection,
  type PicturesFilter,
} from '@/schemas/pictureList.schema';
import {
  activeFilterCount,
  categoryCheckState,
  clearedFilters,
  isSubcategoryChecked,
  pictureLicenseLabels,
  pictureRatioLabels,
  toggleCategory,
  toggleSubcategory,
  toggleValue,
  type PictureFilterField,
} from './pictureListOptions';
import {
  usePublishedAirlineNames,
  type AirlineName,
} from './usePublishedAirlineNames';

const REGISTRATION_DELAY = 400;
const mutedText = 'text-sp-gray-500 dark:text-sp-gray-400';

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
      maxLength={20}
      autoComplete="off"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
    />
  );
};

/** Whole categories with their subcategories folded under them. */
const CategoryFilter = ({
  selections,
  onChange,
}: {
  selections: CategorySelection[];
  onChange: (selections: CategorySelection[]) => void;
}) => {
  // Categories picked in part start open, so their picks are visible.
  const [open, setOpen] = useState(
    () =>
      new Set(
        pictureCategories
          .filter((cat) => categoryCheckState(selections, cat.value) === 'some')
          .map((cat) => cat.value),
      ),
  );

  return (
    <CheckboxGroup legend="Category">
      <ul className="list-none">
        {pictureCategories.map((cat) => {
          const state = categoryCheckState(selections, cat.value);
          const isOpen = open.has(cat.value);
          const checkedCount = cat.subcategories.filter((sub) =>
            isSubcategoryChecked(selections, cat.value, sub.value),
          ).length;
          const listId = `picture-filter-subcategories-${cat.value}`;
          return (
            <li key={cat.value} className="list-none">
              <div className="flex items-start gap-2">
                <StyledCheckbox
                  id={`picture-filter-category-${cat.value}`}
                  checked={state === 'all'}
                  onChange={() =>
                    onChange(toggleCategory(selections, cat.value))
                  }
                  className="flex-1"
                >
                  {cat.label}
                  {state === 'some' && (
                    <span className={mutedText}>
                      {' '}
                      ({checkedCount} of {cat.subcategories.length} selected)
                    </span>
                  )}
                </StyledCheckbox>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={listId}
                  aria-label={`${isOpen ? 'Hide' : 'Show'} ${cat.label} subcategories`}
                  className={cn('px-2 cursor-pointer', mutedText)}
                  onClick={() =>
                    setOpen(
                      (prev) => new Set(toggleValue([...prev], cat.value)),
                    )
                  }
                >
                  <FontAwesomeIcon
                    aria-hidden="true"
                    icon={faChevronDown}
                    className={cn(
                      'transition-transform',
                      isOpen && 'rotate-180',
                    )}
                  />
                </button>
              </div>
              {isOpen && (
                <ul id={listId} className="list-none pl-9">
                  {cat.subcategories.map((sub) => (
                    <li key={sub.value} className="list-none">
                      <StyledCheckbox
                        id={`picture-filter-subcategory-${cat.value}-${sub.value}`}
                        checked={isSubcategoryChecked(
                          selections,
                          cat.value,
                          sub.value,
                        )}
                        onChange={() =>
                          onChange(
                            toggleSubcategory(selections, cat.value, sub.value),
                          )
                        }
                      >
                        {sub.label}
                      </StyledCheckbox>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </CheckboxGroup>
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
const PictureFilterModal = ({
  isOpen,
  onClose,
  filter,
  onChange,
  fields,
  flightsims,
  knownAirlines,
}: {
  isOpen: boolean;
  onClose: () => void;
  filter: PicturesFilter;
  onChange: (filter: PicturesFilter) => void;
  fields: readonly PictureFilterField[];
  flightsims: FlightsimOption[];
  knownAirlines?: AirlineName[];
}) => {
  const {
    loadPublishedAirportOptions,
    loadPublishedAirlineOptions,
    loadPublishedAircraftTypeOptions,
  } = useAsyncSelectLoaders();
  const airlines = usePublishedAirlineNames(filter.airlineIds, knownAirlines);
  const shows = (field: PictureFilterField) => fields.includes(field);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      label="Filter pictures"
      isNarrow
      withCloseButton
    >
      <h2>Filter pictures</h2>
      <div className="flex flex-col gap-6 mt-4">
        {shows('categories') && (
          <CategoryFilter
            selections={filter.categories ?? []}
            onChange={(categories) => onChange({ ...filter, categories })}
          />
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
      <div className="flex justify-end gap-4 mt-6">
        {activeFilterCount(filter) > 0 && (
          <Button
            text="Clear filters"
            icon={faXmark}
            onClick={() => onChange(clearedFilters(filter))}
          />
        )}
        <Button text="Done" icon={faCheck} variant="blue" onClick={onClose} />
      </div>
    </Modal>
  );
};

export default PictureFilterModal;
