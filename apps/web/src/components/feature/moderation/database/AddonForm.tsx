'use client';

import { Fragment, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import {
  faCalendar,
  faCode,
  faFloppyDisk,
  faLayerGroup,
  faLink,
  faLocationDot,
  faNoteSticky,
  faPlane,
  faPlus,
  faPuzzlePiece,
  faTags,
} from '@fortawesome/free-solid-svg-icons';

import Input from '@/components/common/Input';
import Select from '@/components/common/Select';
import SearchableSelect from '@/components/common/SearchableSelect';
import Checkbox from '@/components/common/Checkbox';
import FormGroup from '@/components/common/FormGroup';
import FormMessage from '@/components/common/FormMessage';
import Separator from '@/components/common/Separator';
import { Button } from '@/components/common/Button';
import { useAsyncSelectLoaders } from '@/lib/hooks/useAsyncSelectLoaders';
import {
  DATE_INPUT_PLACEHOLDER,
  dateInputToIso,
  isoToDateInput,
  validDateInput,
} from '@/lib/utils/dateInput';
import {
  ADDON_COMPATIBILITY,
  ADDON_DEVELOPER_ROLES,
  ADDON_PRICING,
  ADDON_RELATION_KINDS,
  ADDON_SIM_LABELS,
  ADDON_TYPES,
  ADDON_VERSION_LABELS,
} from '@/schemas/catalog.schema';
import DatabaseForm, {
  CreatedEntry,
  RowFooter,
  arrayError,
  postCatalogEntry,
} from '@/components/feature/moderation/database/DatabaseForm';
import AddonLinkFields, {
  fromAddonLinkValues,
  toAddonLinkValues,
  validateAddonLinks,
  type AddonLinkInputs,
  type FlightsimOption,
} from '@/components/feature/moderation/database/AddonLinkFields';
import type { AddonDetails } from '@/db/queries/data';

type SelectOption = { value: string; label: string; details?: string[] };

type DeveloperInputs = {
  developer: SelectOption | null;
  role: (typeof ADDON_DEVELOPER_ROLES)[number]['value'];
};

type FlightsimInputs = {
  flightsimId: string;
  compatibility: (typeof ADDON_COMPATIBILITY)[number]['value'];
  note: string;
  includedWithSim: boolean;
};

type RelationInputs = {
  kind: (typeof ADDON_RELATION_KINDS)[number]['value'];
  relatedAddon: SelectOption | null;
};

type AddonFormInputs = {
  name: string;
  types: SelectOption[];
  pricing: string;
  releaseDate: string;
  simLabel: string;
  versionLabel: string;
  developers: DeveloperInputs[];
  flightsims: FlightsimInputs[];
  aircraftTypeIds: SelectOption[];
  airportIds: SelectOption[];
  relations: RelationInputs[];
  groupIds: SelectOption[];
  links: AddonLinkInputs[];
};

const emptyDeveloper: DeveloperInputs = { developer: null, role: 'main' };

const emptyFlightsim: FlightsimInputs = {
  flightsimId: '',
  compatibility: 'native',
  note: '',
  includedWithSim: false,
};

const emptyRelation: RelationInputs = { kind: 'modifies', relatedAddon: null };

const defaultValues: AddonFormInputs = {
  name: '',
  types: [],
  pricing: '',
  releaseDate: '',
  simLabel: '',
  versionLabel: '',
  developers: [emptyDeveloper],
  flightsims: [emptyFlightsim],
  aircraftTypeIds: [],
  airportIds: [],
  relations: [],
  groupIds: [],
  links: [],
};

const typeOptions: SelectOption[] = ADDON_TYPES.map(({ value, label }) => ({
  value,
  label,
}));

// Form values of an addon in the database.
const toFormValues = (addon: AddonDetails): AddonFormInputs => ({
  name: addon.name,
  types: typeOptions.filter(({ value }) =>
    (addon.types as string[]).includes(value),
  ),
  pricing: addon.pricing ?? '',
  releaseDate: isoToDateInput(addon.releaseDate),
  simLabel: addon.simLabel ?? '',
  versionLabel: addon.versionLabel ?? '',
  developers: addon.developers.map((developer) => ({
    developer: { value: String(developer.developerId), label: developer.name },
    role: developer.role,
  })),
  flightsims: addon.flightsims.map((flightsim) => ({
    flightsimId: String(flightsim.flightsimId),
    compatibility: flightsim.compatibility,
    note: flightsim.note ?? '',
    includedWithSim: flightsim.includedWithSim,
  })),
  aircraftTypeIds: addon.aircraftTypes.map((type) => ({
    value: String(type.id),
    label: type.designator,
    details: type.models.slice(0, 3),
  })),
  airportIds: addon.airports.map((airport) => ({
    value: String(airport.id),
    label: `${airport.gpsCode} - ${airport.name}`,
  })),
  relations: addon.relations.map((relation) => ({
    kind: relation.kind,
    relatedAddon: {
      value: String(relation.addonId),
      label: relation.addonName,
    },
  })),
  groupIds: addon.groups.map((group) => ({
    value: String(group.id),
    label: group.name,
  })),
  links: fromAddonLinkValues(addon.links),
});

const toIds = (options: SelectOption[]) =>
  options.map((option) => Number(option.value));

// Same entry picked on two rows, mirrors the server check.
const noDuplicates =
  <T,>(key: (row: T) => string | null, message: string) =>
  (rows: T[]) => {
    const keys = rows.map(key).filter((value) => value !== null);
    return new Set(keys).size === keys.length || message;
  };

/*
 * Adds an addon, or edits the one given. Pages navigate after saving, a form
 * in a modal passes onSaved and is embedded instead.
 */
const AddonForm = ({
  flightsims,
  addon,
  onSaved,
  embedded,
}: {
  flightsims: FlightsimOption[];
  addon?: AddonDetails;
  onSaved?: (entry: CreatedEntry) => void;
  embedded?: boolean;
}) => {
  const router = useRouter();
  const [created, setCreated] = useState<CreatedEntry | null>(null);
  const {
    loadAirportOptions,
    loadDeveloperOptions,
    loadAircraftTypeOptions,
    loadCatalogAddonOptions,
    loadAddonGroupOptions,
  } = useAsyncSelectLoaders();
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isValid },
  } = useForm<AddonFormInputs>({
    mode: 'onChange',
    defaultValues: addon ? toFormValues(addon) : defaultValues,
  });

  const developers = useFieldArray({
    control,
    name: 'developers',
    rules: {
      validate: {
        main: (rows) =>
          rows.some((row) => row.role === 'main') ||
          'Mark at least one developer as main developer',
        unique: noDuplicates<DeveloperInputs>(
          (row) => row.developer?.value ?? null,
          'The same developer is listed twice',
        ),
      },
    },
  });
  const flightsimRows = useFieldArray({
    control,
    name: 'flightsims',
    rules: {
      validate: noDuplicates<FlightsimInputs>(
        (row) => row.flightsimId || null,
        'The same flight simulator is listed twice',
      ),
    },
  });
  const relations = useFieldArray({
    control,
    name: 'relations',
    rules: {
      validate: noDuplicates<RelationInputs>(
        (row) =>
          row.relatedAddon ? `${row.kind}-${row.relatedAddon.value}` : null,
        'The same relation is listed twice',
      ),
    },
  });

  const onSubmit = async (data: AddonFormInputs) => {
    setCreated(null);
    const entry = await postCatalogEntry(
      addon
        ? `/api/v1/moderation/database/addons/${addon.id}`
        : '/api/v1/moderation/database/addons',
      {
        name: data.name,
        types: data.types.map((option) => option.value),
        pricing: data.pricing || null,
        releaseDate: dateInputToIso(data.releaseDate),
        simLabel: data.simLabel || null,
        versionLabel: data.versionLabel || null,
        developers: data.developers.map((row) => ({
          developerId: Number(row.developer?.value),
          role: row.role,
        })),
        flightsims: data.flightsims.map((row) => ({
          flightsimId: Number(row.flightsimId),
          compatibility: row.compatibility,
          note: row.note || null,
          includedWithSim: row.includedWithSim,
        })),
        aircraftTypeIds: toIds(data.aircraftTypeIds),
        airportIds: toIds(data.airportIds),
        relations: data.relations.map((row) => ({
          kind: row.kind,
          relatedAddonId: Number(row.relatedAddon?.value),
        })),
        groupIds: toIds(data.groupIds),
        links: toAddonLinkValues(data.links),
      },
      setError,
      addon ? 'PUT' : 'POST',
    );
    if (!entry) return;
    if (onSaved) {
      onSaved(entry);
      return;
    }
    if (addon) {
      router.push(`/addon/${entry.id}`);
      router.refresh();
      return;
    }
    reset(defaultValues);
    setCreated(entry);
  };

  return (
    <DatabaseForm
      title={addon ? `Edit ${addon.displayName}` : 'Add an addon'}
      submitText={addon ? 'Save' : undefined}
      submitIcon={addon ? faFloppyDisk : undefined}
      onSubmit={handleSubmit(onSubmit)}
      canSubmit={isValid}
      isSubmitting={isSubmitting}
      rootError={errors.root?.message}
      created={created}
      embedded={embedded}
    >
      <FormGroup title="Addon" className="flex flex-col gap-4 p-4">
        <Input
          icon={faPuzzlePiece}
          type="text"
          placeholder="A320 Ultimate"
          id="addonName"
          label="Name"
          hint="Variants such as A319, A320 and A321 get an addon each, grouped as a family"
          required
          maxLength={255}
          {...register('name', {
            required: 'Addon name is required',
            validate: (value) => !!value.trim() || 'Addon name is required',
          })}
          message={errors.name?.message}
        />
        <Controller
          name="types"
          control={control}
          rules={{
            validate: (value) => value.length > 0 || 'Select at least one type',
          }}
          render={({ field }) => (
            <SearchableSelect
              label="Types"
              required
              id="addonTypes"
              options={typeOptions}
              icon={faTags}
              name="types"
              isMulti
              value={field.value}
              onChange={(options) => field.onChange(options)}
              placeholder="Aircraft"
              hint="Default aircraft of a sim are of type Aircraft too"
              message={errors.types?.message}
            />
          )}
        />
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 min-w-0">
            <Select
              label="Pricing"
              id="addonPricing"
              {...register('pricing')}
              message={errors.pricing?.message}
            >
              <option value="">Unknown</option>
              {ADDON_PRICING.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex-1 min-w-0">
            <Input
              icon={faCalendar}
              type="text"
              placeholder={DATE_INPUT_PLACEHOLDER}
              maxLength={10}
              id="addonReleaseDate"
              label="Release date"
              {...register('releaseDate', { validate: validDateInput })}
              message={errors.releaseDate?.message}
            />
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 min-w-0">
            <Select
              label="Sim label"
              id="addonSimLabel"
              hint="Shown after the name, tells apart addons of the same name"
              {...register('simLabel')}
              message={errors.simLabel?.message}
            >
              <option value="">None</option>
              {ADDON_SIM_LABELS.map((label) => (
                <option key={label} value={label}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex-1 min-w-0">
            <Select
              label="Version label"
              id="addonVersionLabel"
              hint="Shown after the name, tells apart addons of the same name"
              {...register('versionLabel')}
              message={errors.versionLabel?.message}
            >
              <option value="">None</option>
              {ADDON_VERSION_LABELS.map((label) => (
                <option key={label} value={label}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </FormGroup>

      <FormGroup
        title="Developers"
        hint="Several main developers are allowed, e.g. for joint projects"
        className="flex flex-col gap-4 p-4"
      >
        {developers.fields.map((field, index) => (
          <Fragment key={field.id}>
            {index > 0 && <Separator />}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 min-w-0">
                <Controller
                  name={`developers.${index}.developer`}
                  control={control}
                  rules={{ required: 'Developer is required' }}
                  render={({ field: selectField }) => (
                    <SearchableSelect
                      label="Developer"
                      required
                      id={`addonDeveloper${index}`}
                      loadOptions={loadDeveloperOptions}
                      icon={faCode}
                      name={`developers.${index}.developer`}
                      value={selectField.value}
                      onChange={(option) => selectField.onChange(option)}
                      placeholder="Fenix Simulations"
                      message={errors.developers?.[index]?.developer?.message}
                      isClearable
                    />
                  )}
                />
              </div>
              <div className="sm:w-56">
                <Select
                  label="Role"
                  id={`addonDeveloperRole${index}`}
                  {...register(`developers.${index}.role`, {
                    deps: ['developers'],
                  })}
                >
                  {ADDON_DEVELOPER_ROLES.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <RowFooter onRemove={() => developers.remove(index)} />
          </Fragment>
        ))}
        {arrayError(errors.developers) && (
          <FormMessage>{arrayError(errors.developers)}</FormMessage>
        )}
        <Button
          icon={faPlus}
          text="Add developer"
          className="w-full sm:w-48"
          disabled={developers.fields.length >= 20}
          onClick={() => developers.append(emptyDeveloper)}
        />
      </FormGroup>

      <FormGroup
        title="Flight simulators"
        hint="Sims the addon works in, leave out the ones it doesn't"
        className="flex flex-col gap-4 p-4"
      >
        {flightsimRows.fields.map((field, index) => (
          <Fragment key={field.id}>
            {index > 0 && <Separator />}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 min-w-0">
                <Select
                  label="Flight simulator"
                  required
                  id={`addonFlightsim${index}`}
                  {...register(`flightsims.${index}.flightsimId`, {
                    required: 'Flight simulator is required',
                    deps: ['flightsims'],
                  })}
                  message={errors.flightsims?.[index]?.flightsimId?.message}
                >
                  <option value="">Select</option>
                  {flightsims.map((flightsim) => (
                    <option key={flightsim.id} value={flightsim.id}>
                      {flightsim.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex-1 min-w-0">
                <Select
                  label="Compatibility"
                  id={`addonCompatibility${index}`}
                  {...register(`flightsims.${index}.compatibility`)}
                >
                  {ADDON_COMPATIBILITY.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
            <Input
              icon={faNoteSticky}
              type="text"
              placeholder="Needs the free 2024 update"
              id={`addonFlightsimNote${index}`}
              label="Note"
              hint="Issues, missing features or how to update"
              maxLength={255}
              {...register(`flightsims.${index}.note`)}
              message={errors.flightsims?.[index]?.note?.message}
            />
            <RowFooter
              primary={
                <Controller
                  name={`flightsims.${index}.includedWithSim`}
                  control={control}
                  render={({ field: checkboxField }) => (
                    <Checkbox
                      id={`addonIncludedWithSim${index}`}
                      checked={checkboxField.value}
                      onChange={(e) => checkboxField.onChange(e.target.checked)}
                      hint="Default content that ships with the sim"
                    >
                      Included with the sim
                    </Checkbox>
                  )}
                />
              }
              onRemove={() => flightsimRows.remove(index)}
            />
          </Fragment>
        ))}
        {arrayError(errors.flightsims) && (
          <FormMessage>{arrayError(errors.flightsims)}</FormMessage>
        )}
        <Button
          icon={faPlus}
          text="Add simulator"
          className="w-full sm:w-48"
          disabled={flightsimRows.fields.length >= flightsims.length}
          onClick={() => flightsimRows.append(emptyFlightsim)}
        />
      </FormGroup>

      <FormGroup
        title="Covers"
        hint="Aircraft types the addon models, or that a mod or soundpack works with, and airports it covers"
        className="flex flex-col gap-4 p-4"
      >
        <Controller
          name="aircraftTypeIds"
          control={control}
          rules={{
            validate: (value) =>
              value.length <= 50 ||
              'An addon can list 50 aircraft types at most',
          }}
          render={({ field }) => (
            <SearchableSelect
              label="Aircraft types"
              id="addonAircraftTypes"
              loadOptions={loadAircraftTypeOptions}
              icon={faPlane}
              name="aircraftTypeIds"
              isMulti
              value={field.value}
              onChange={(options) => field.onChange(options)}
              placeholder="A320"
              hint="ICAO type designators, types missing from the FAA list can't be picked yet"
              message={errors.aircraftTypeIds?.message}
            />
          )}
        />
        <Controller
          name="airportIds"
          control={control}
          rules={{
            validate: (value) =>
              value.length <= 50 || 'An addon can list 50 airports at most',
          }}
          render={({ field }) => (
            <SearchableSelect
              label="Airports"
              id="addonAirports"
              loadOptions={loadAirportOptions}
              icon={faLocationDot}
              name="airportIds"
              isMulti
              value={field.value}
              onChange={(options) => field.onChange(options)}
              placeholder="EFHK"
              message={errors.airportIds?.message}
            />
          )}
        />
      </FormGroup>

      <FormGroup
        title="Related addons"
        hint="Aircraft a mod modifies, addons this one requires and other releases of the same product"
        className="flex flex-col gap-4 p-4"
      >
        {relations.fields.map((field, index) => (
          <Fragment key={field.id}>
            {index > 0 && <Separator />}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="sm:w-48">
                <Select
                  label="Relation"
                  id={`addonRelationKind${index}`}
                  {...register(`relations.${index}.kind`, {
                    deps: ['relations'],
                  })}
                >
                  {ADDON_RELATION_KINDS.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex-1 min-w-0">
                <Controller
                  name={`relations.${index}.relatedAddon`}
                  control={control}
                  rules={{
                    required: 'Addon is required',
                    validate: (value) =>
                      !addon ||
                      value?.value !== String(addon.id) ||
                      "An addon can't relate to itself",
                  }}
                  render={({ field: selectField }) => (
                    <SearchableSelect
                      label="Addon"
                      required
                      id={`addonRelationAddon${index}`}
                      loadOptions={loadCatalogAddonOptions}
                      icon={faLink}
                      name={`relations.${index}.relatedAddon`}
                      value={selectField.value}
                      onChange={(option) => selectField.onChange(option)}
                      placeholder="A320neo"
                      message={errors.relations?.[index]?.relatedAddon?.message}
                      isClearable
                    />
                  )}
                />
              </div>
            </div>
            <RowFooter onRemove={() => relations.remove(index)} />
          </Fragment>
        ))}
        {arrayError(errors.relations) && (
          <FormMessage>{arrayError(errors.relations)}</FormMessage>
        )}
        <Button
          icon={faPlus}
          text="Add relation"
          className="w-full sm:w-48"
          disabled={relations.fields.length >= 50}
          onClick={() => relations.append(emptyRelation)}
        />
        <Separator />
        <Controller
          name="groupIds"
          control={control}
          rules={{
            validate: (value) =>
              value.length <= 20 || 'An addon can be in 20 groups at most',
          }}
          render={({ field }) => (
            <SearchableSelect
              label="Groups"
              id="addonGroups"
              loadOptions={loadAddonGroupOptions}
              icon={faLayerGroup}
              name="groupIds"
              isMulti
              value={field.value}
              onChange={(options) => field.onChange(options)}
              placeholder="Fenix A320 family"
              hint="Families of variants, series and bundles the addon belongs to"
              message={errors.groupIds?.message}
            />
          )}
        />
      </FormGroup>

      <FormGroup
        title="Links"
        hint="Stores, downloads and official pages, per sim when they differ"
        className="flex flex-col gap-4 p-4"
      >
        <Controller
          name="links"
          control={control}
          rules={{ validate: validateAddonLinks }}
          render={({ field }) => (
            <AddonLinkFields
              id="addonLink"
              value={field.value}
              onChange={field.onChange}
              flightsims={flightsims}
              message={errors.links?.message}
            />
          )}
        />
      </FormGroup>
    </DatabaseForm>
  );
};

export default AddonForm;
