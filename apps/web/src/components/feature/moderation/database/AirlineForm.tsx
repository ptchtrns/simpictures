'use client';

import { Fragment, ReactNode, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Controller,
  useFieldArray,
  useForm,
  useWatch,
  type UseFormRegisterReturn,
} from 'react-hook-form';
import {
  faBuilding,
  faCalendar,
  faFloppyDisk,
  faGlobe,
  faLink,
  faNoteSticky,
  faPlane,
  faPlus,
  faScaleBalanced,
  faSignature,
  faSitemap,
  faTag,
  faTowerBroadcast,
  faTrash,
} from '@fortawesome/free-solid-svg-icons';

import Input from '@/components/common/Input';
import Select from '@/components/common/Select';
import SearchableSelect from '@/components/common/SearchableSelect';
import Radio from '@/components/common/Radio';
import FormGroup from '@/components/common/FormGroup';
import FormMessage from '@/components/common/FormMessage';
import Separator from '@/components/common/Separator';
import { Button } from '@/components/common/Button';
import { useAsyncSelectLoaders } from '@/lib/hooks/useAsyncSelectLoaders';
import { getCountryOptions } from '@/lib/utils/getCountryName';
import {
  DATE_INPUT_PLACEHOLDER,
  dateInputToIso,
  isoToDateInput,
  validDateInput,
} from '@/lib/utils/dateInput';
import {
  AIRLINE_NAME_KINDS,
  AIRLINE_RELATION_KINDS,
  AIRLINE_TYPES,
  dateRangesOverlap,
  type AirlineLookupInput,
  type AirlineLookupResult,
} from '@/schemas/catalog.schema';
import DatabaseForm, {
  CreatedEntry,
  postCatalogEntry,
} from '@/components/feature/moderation/database/DatabaseForm';
import AirlineLookup from '@/components/feature/moderation/database/AirlineLookup';
import type { AirlineDetails } from '@/db/queries/data';

type SelectOption = { value: string; label: string };

type DateInputs = { validFrom: string; validTo: string };

type DesignatorInputs = DateInputs & {
  icao: string;
  callsign: string;
  note: string;
};

type IataCodeInputs = DateInputs & { iata: string };

type NameInputs = DateInputs & {
  kind: (typeof AIRLINE_NAME_KINDS)[number]['value'];
  name: string;
};

type RelationInputs = DateInputs & {
  kind: (typeof AIRLINE_RELATION_KINDS)[number]['value'];
  relatedAirline: SelectOption | null;
};

type AirlineFormInputs = {
  name: string;
  legalName: string;
  type: string;
  country: SelectOption | null;
  foundedYear: string;
  ceasedYear: string;
  parentId: SelectOption | null;
  primaryDesignator: number;
  designators: DesignatorInputs[];
  primaryIataCode: number;
  iataCodes: IataCodeInputs[];
  names: NameInputs[];
  relations: RelationInputs[];
};

const emptyDates: DateInputs = { validFrom: '', validTo: '' };

const emptyDesignator: DesignatorInputs = {
  ...emptyDates,
  icao: '',
  callsign: '',
  note: '',
};

const emptyIataCode: IataCodeInputs = { ...emptyDates, iata: '' };

const emptyName: NameInputs = { ...emptyDates, kind: 'brand', name: '' };

const emptyRelation: RelationInputs = {
  ...emptyDates,
  kind: 'succeeded_by',
  relatedAirline: null,
};

const defaultValues: AirlineFormInputs = {
  name: '',
  legalName: '',
  type: '',
  country: null,
  foundedYear: '',
  ceasedYear: '',
  parentId: null,
  primaryDesignator: 0,
  designators: [emptyDesignator],
  primaryIataCode: 0,
  iataCodes: [emptyIataCode],
  names: [],
  relations: [],
};

type DatedRow = { validFrom: string | null; validTo: string | null };

// Airline values the form can be filled with, from the database or the AI.
type AirlineFormSource = Pick<
  AirlineDetails,
  | 'name'
  | 'legalName'
  | 'type'
  | 'country'
  | 'foundedYear'
  | 'ceasedYear'
  | 'parentId'
  | 'parentName'
> & {
  designators: (DatedRow & {
    icao: string;
    callsign: string | null;
    note: string | null;
    isPrimary: boolean;
  })[];
  iataCodes: (DatedRow & { iata: string; isPrimary: boolean })[];
  names: (DatedRow & Pick<NameInputs, 'kind' | 'name'>)[];
  relations: (DatedRow & {
    kind: RelationInputs['kind'];
    airlineId: number;
    airlineName: string;
  })[];
};

const lookupToSource = ({
  parent,
  relations,
  ...airline
}: AirlineLookupResult['airline']): AirlineFormSource => ({
  ...airline,
  parentId: parent?.id ?? null,
  parentName: parent?.name ?? null,
  relations: relations.map(({ airline: related, ...relation }) => ({
    ...relation,
    airlineId: related.id,
    airlineName: related.name,
  })),
});

// Form values of an existing airline or an AI answer.
const toFormValues = (
  airline: AirlineFormSource,
  countryOptions: SelectOption[],
): AirlineFormInputs => {
  const fromDates = (row: {
    validFrom: string | null;
    validTo: string | null;
  }) => ({
    validFrom: isoToDateInput(row.validFrom),
    validTo: isoToDateInput(row.validTo),
  });
  return {
    name: airline.name,
    legalName: airline.legalName ?? '',
    type: airline.type ?? '',
    country: airline.country
      ? (countryOptions.find(({ value }) => value === airline.country) ?? {
          value: airline.country,
          label: airline.country,
        })
      : null,
    foundedYear: airline.foundedYear?.toString() ?? '',
    ceasedYear: airline.ceasedYear?.toString() ?? '',
    parentId: airline.parentId
      ? { value: String(airline.parentId), label: airline.parentName ?? '' }
      : null,
    primaryDesignator: Math.max(
      airline.designators.findIndex((d) => d.isPrimary),
      0,
    ),
    designators: airline.designators.map((designator) => ({
      ...fromDates(designator),
      icao: designator.icao,
      callsign: designator.callsign ?? '',
      note: designator.note ?? '',
    })),
    primaryIataCode: Math.max(
      airline.iataCodes.findIndex((c) => c.isPrimary),
      0,
    ),
    iataCodes: airline.iataCodes.map((code) => ({
      ...fromDates(code),
      iata: code.iata,
    })),
    names: airline.names.map((name) => ({
      ...fromDates(name),
      kind: name.kind,
      name: name.name,
    })),
    relations: airline.relations.map((relation) => ({
      ...fromDates(relation),
      kind: relation.kind,
      relatedAirline: {
        value: String(relation.airlineId),
        label: relation.airlineName,
      },
    })),
  };
};

const yearRules = {
  pattern: { value: /^\s*\d{4}\s*$/, message: 'Year must have 4 digits' },
};

const toYear = (value: string) => (value.trim() ? Number(value) : null);
const toOptionId = (option: SelectOption | null) =>
  option ? Number(option.value) : null;
const toDates = (row: DateInputs) => ({
  validFrom: dateInputToIso(row.validFrom),
  validTo: dateInputToIso(row.validTo),
});

const endAfterStart = (validTo: string, validFrom: string) => {
  const { validFrom: from, validTo: to } = toDates({ validFrom, validTo });
  return !to || !from || to > from || 'End date must be after the start date';
};

// Same code listed twice for overlapping dates, mirrors the server check.
const overlappingCodes =
  <T extends DateInputs>(code: (row: T) => string, message: string) =>
  (rows: T[]) =>
    !rows.some((row, i) =>
      rows
        .slice(i + 1)
        .some(
          (other) =>
            code(row).trim().toUpperCase() ===
              code(other).trim().toUpperCase() &&
            dateRangesOverlap(toDates(row), toDates(other)),
        ),
    ) || message;

// Form values for the AI lookup, rows without a code or name left out.
const toDraft = (data: AirlineFormInputs): AirlineLookupInput['draft'] => ({
  name: data.name,
  legalName: data.legalName || null,
  type: (data.type || null) as AirlineLookupInput['draft']['type'],
  country: data.country?.value ?? null,
  foundedYear: toYear(data.foundedYear),
  ceasedYear: toYear(data.ceasedYear),
  parentName: data.parentId?.label ?? null,
  designators: data.designators.flatMap((designator, index) =>
    designator.icao.trim()
      ? [
          {
            icao: designator.icao,
            callsign: designator.callsign || null,
            note: designator.note || null,
            isPrimary: index === data.primaryDesignator,
            ...toDates(designator),
          },
        ]
      : [],
  ),
  iataCodes: data.iataCodes.flatMap((code, index) =>
    code.iata.trim()
      ? [
          {
            iata: code.iata,
            isPrimary: index === data.primaryIataCode,
            ...toDates(code),
          },
        ]
      : [],
  ),
  names: data.names
    .filter((name) => name.name.trim())
    .map((name) => ({ kind: name.kind, name: name.name, ...toDates(name) })),
  relations: data.relations
    .filter((relation) => relation.relatedAirline)
    .map((relation) => ({
      kind: relation.kind,
      airlineName: relation.relatedAirline?.label ?? null,
      ...toDates(relation),
    })),
});

// Form sections compared to tell which ones an AI answer changed.
const lookupSections: {
  label: string;
  fields: (keyof AirlineFormInputs)[];
}[] = [
  { label: 'name', fields: ['name'] },
  { label: 'legal name', fields: ['legalName'] },
  { label: 'type', fields: ['type'] },
  { label: 'country', fields: ['country'] },
  { label: 'founded year', fields: ['foundedYear'] },
  { label: 'ceased year', fields: ['ceasedYear'] },
  { label: 'parent airline', fields: ['parentId'] },
  {
    label: 'ICAO designators',
    fields: ['designators', 'primaryDesignator'],
  },
  { label: 'IATA codes', fields: ['iataCodes', 'primaryIataCode'] },
  { label: 'related airlines', fields: ['relations'] },
  { label: 'other names', fields: ['names'] },
];

// Select options compare by value, their labels differ by where they came from.
const comparable = (value: unknown) =>
  JSON.stringify(value, (_key, item) =>
    item && typeof item === 'object' && 'value' in item ? item.value : item,
  );

const changedSections = (before: AirlineFormInputs, after: AirlineFormInputs) =>
  lookupSections
    .filter(({ fields }) =>
      fields.some(
        (field) => comparable(before[field]) !== comparable(after[field]),
      ),
    )
    .map(({ label }) => label);

const endedOnHint =
  'First day it was no longer in use, leave empty if it still is';

/* Start and end date inputs of a dated row. */
const DateRangeFields = ({
  id,
  from,
  to,
  fromLabel = 'From',
  toLabel = 'Ended on',
  fromMessage,
  toMessage,
}: {
  id: string;
  from: UseFormRegisterReturn;
  to?: UseFormRegisterReturn;
  fromLabel?: string;
  toLabel?: string;
  fromMessage?: string;
  toMessage?: string;
}) => (
  <div className="flex flex-col sm:flex-row gap-4">
    <div className="flex-1 min-w-0">
      <Input
        icon={faCalendar}
        type="text"
        placeholder={DATE_INPUT_PLACEHOLDER}
        maxLength={10}
        id={`${id}From`}
        label={fromLabel}
        {...from}
        message={fromMessage}
      />
    </div>
    <div className="flex-1 min-w-0">
      {to && (
        <Input
          icon={faCalendar}
          type="text"
          placeholder={DATE_INPUT_PLACEHOLDER}
          maxLength={10}
          id={`${id}To`}
          label={toLabel}
          hint={endedOnHint}
          {...to}
          message={toMessage}
        />
      )}
    </div>
  </div>
);

/* Primary choice and remove button under a repeatable row. */
const RowFooter = ({
  primary,
  onRemove,
}: {
  primary?: ReactNode;
  onRemove: () => void;
}) => (
  <div className="flex items-center justify-between gap-4">
    <div>{primary}</div>
    <Button
      icon={faTrash}
      text="Remove"
      variant="red"
      size="small"
      onClick={onRemove}
    />
  </div>
);

/*
 * Adds an airline, or edits the one given. Pages navigate after saving, a
 * form in a modal passes onSaved and is embedded instead.
 */
const AirlineForm = ({
  airline,
  initialName,
  onSaved,
  embedded,
}: {
  airline?: AirlineDetails;
  // Prefilled name of a new airline, e.g. the one an uploader suggested
  initialName?: string;
  onSaved?: (entry: CreatedEntry) => void;
  embedded?: boolean;
}) => {
  const router = useRouter();
  const [created, setCreated] = useState<CreatedEntry | null>(null);
  // Remounts the AI lookup to clear its answer after adding an airline
  const [lookupKey, setLookupKey] = useState(0);
  const [lookupApplied, setLookupApplied] = useState(0);
  const countryOptions = useMemo(() => getCountryOptions(), []);
  const { loadAirlineOptions } = useAsyncSelectLoaders();
  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    getValues,
    reset,
    trigger,
    formState: { errors, isSubmitting, isValid },
  } = useForm<AirlineFormInputs>({
    mode: 'onChange',
    defaultValues: airline
      ? toFormValues(airline, countryOptions)
      : { ...defaultValues, name: initialName ?? '' },
  });

  const designators = useFieldArray({
    control,
    name: 'designators',
    rules: {
      validate: overlappingCodes<DesignatorInputs>(
        (row) => row.icao,
        'The same ICAO code is listed twice for overlapping dates',
      ),
    },
  });
  const iataCodes = useFieldArray({
    control,
    name: 'iataCodes',
    rules: {
      validate: overlappingCodes<IataCodeInputs>(
        (row) => row.iata,
        'The same IATA code is listed twice for overlapping dates',
      ),
    },
  });
  const names = useFieldArray({ control, name: 'names' });
  const relations = useFieldArray({ control, name: 'relations' });
  const primaryDesignator = useWatch({ control, name: 'primaryDesignator' });
  const primaryIataCode = useWatch({ control, name: 'primaryIataCode' });
  const relationRows = useWatch({ control, name: 'relations' });
  const nameValue = useWatch({ control, name: 'name' });

  // Validates the AI answer once its rows have rendered and registered
  useEffect(() => {
    if (lookupApplied) trigger();
  }, [lookupApplied, trigger]);

  const applyLookup = (result: AirlineLookupResult) => {
    const before = getValues();
    const values = toFormValues(lookupToSource(result.airline), countryOptions);
    reset(values, { keepDefaultValues: true });
    setLookupApplied((count) => count + 1);
    return changedSections(before, values);
  };

  // Keeps the primary radio on the same row when an earlier row is removed.
  const removeCodeRow = (
    fieldArray: typeof designators | typeof iataCodes,
    primaryField: 'primaryDesignator' | 'primaryIataCode',
    index: number,
  ) => {
    fieldArray.remove(index);
    const primary = getValues(primaryField);
    if (index < primary) setValue(primaryField, primary - 1);
    else if (index === primary) setValue(primaryField, 0);
  };

  const onSubmit = async (data: AirlineFormInputs) => {
    setCreated(null);
    const entry = await postCatalogEntry(
      airline
        ? `/api/v1/moderation/database/airlines/${airline.id}`
        : '/api/v1/moderation/database/airlines',
      {
        name: data.name,
        legalName: data.legalName || null,
        type: data.type || null,
        country: data.country?.value ?? null,
        foundedYear: toYear(data.foundedYear),
        ceasedYear: toYear(data.ceasedYear),
        parentId: toOptionId(data.parentId),
        designators: data.designators.map((designator, index) => ({
          icao: designator.icao,
          callsign: designator.callsign || null,
          note: designator.note || null,
          isPrimary: index === data.primaryDesignator,
          ...toDates(designator),
        })),
        iataCodes: data.iataCodes.map((code, index) => ({
          iata: code.iata,
          isPrimary: index === data.primaryIataCode,
          ...toDates(code),
        })),
        names: data.names.map((name) => ({
          kind: name.kind,
          name: name.name,
          ...toDates(name),
        })),
        relations: data.relations.map((relation) => ({
          kind: relation.kind,
          relatedAirlineId: toOptionId(relation.relatedAirline),
          validFrom: dateInputToIso(relation.validFrom),
          // Successions take effect on a single day
          validTo:
            relation.kind === 'operates_for'
              ? dateInputToIso(relation.validTo)
              : null,
        })),
      },
      setError,
      airline ? 'PUT' : 'POST',
    );
    if (!entry) return;
    if (onSaved) {
      onSaved(entry);
      return;
    }
    if (airline) {
      router.push(`/airline/${entry.id}`);
      router.refresh();
      return;
    }
    reset(defaultValues);
    setLookupKey((key) => key + 1);
    setCreated(entry);
  };

  const arrayError = (
    error?: { message?: string; root?: { message?: string } } | null,
  ) => error?.message ?? error?.root?.message;

  return (
    <DatabaseForm
      title={airline ? `Edit ${airline.name}` : 'Add an airline'}
      submitText={airline ? 'Save' : undefined}
      submitIcon={airline ? faFloppyDisk : undefined}
      onSubmit={handleSubmit(onSubmit)}
      canSubmit={isValid}
      isSubmitting={isSubmitting}
      rootError={errors.root?.message}
      created={created}
      embedded={embedded}
    >
      <AirlineLookup
        key={lookupKey}
        airlineId={airline?.id ?? null}
        name={nameValue}
        getDraft={() => toDraft(getValues())}
        onResult={applyLookup}
      />
      <FormGroup title="Airline" className="flex flex-col gap-4 p-4">
        <Input
          icon={faBuilding}
          type="text"
          placeholder="British Airways"
          id="airlineName"
          label="Name"
          hint="Brand name the airline flies under"
          required
          maxLength={255}
          {...register('name', {
            required: 'Airline name is required',
            validate: (value) => !!value.trim() || 'Airline name is required',
          })}
          message={errors.name?.message}
        />
        <Input
          icon={faScaleBalanced}
          type="text"
          placeholder="British Airways plc"
          id="airlineLegalName"
          label="Legal name"
          hint="Registered company name, including plc, LLC, Oy and such"
          maxLength={255}
          {...register('legalName')}
          message={errors.legalName?.message}
        />
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 min-w-0">
            <Select
              label="Type"
              id="airlineType"
              {...register('type')}
              message={errors.type?.message}
            >
              <option value="">Unknown</option>
              {AIRLINE_TYPES.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex-1 min-w-0">
            <Controller
              name="country"
              control={control}
              render={({ field }) => (
                <SearchableSelect
                  label="Country"
                  id="airlineCountry"
                  options={countryOptions}
                  icon={faGlobe}
                  name="country"
                  value={field.value}
                  onChange={(option) => field.onChange(option)}
                  placeholder="United Kingdom"
                  message={errors.country?.message}
                  isClearable
                />
              )}
            />
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 min-w-0">
            <Input
              icon={faCalendar}
              type="text"
              inputMode="numeric"
              placeholder="1974"
              id="airlineFoundedYear"
              label="Founded"
              maxLength={4}
              {...register('foundedYear', {
                ...yearRules,
                deps: ['ceasedYear'],
              })}
              message={errors.foundedYear?.message}
            />
          </div>
          <div className="flex-1 min-w-0">
            <Input
              icon={faCalendar}
              type="text"
              inputMode="numeric"
              placeholder="2001"
              id="airlineCeasedYear"
              label="Ceased"
              hint="Year it stopped flying, leave empty while still active"
              maxLength={4}
              {...register('ceasedYear', {
                ...yearRules,
                validate: (value) => {
                  const founded = getValues('foundedYear').trim();
                  return (
                    !value.trim() ||
                    !founded ||
                    Number(value) >= Number(founded) ||
                    "Ceased year can't be before the founded year"
                  );
                },
              })}
              message={errors.ceasedYear?.message}
            />
          </div>
        </div>
      </FormGroup>

      <FormGroup
        title="ICAO designators"
        hint="ICAO code and radio callsign pairs, e.g. BAW SPEEDBIRD and SHT SHUTTLE for British Airways, brands flown by other operators such as United Express have none"
        className="flex flex-col gap-4 p-4"
      >
        {designators.fields.map((field, index) => (
          <Fragment key={field.id}>
            {index > 0 && <Separator />}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 min-w-0">
                <Input
                  icon={faTag}
                  type="text"
                  placeholder="BAW"
                  id={`airlineDesignatorIcao${index}`}
                  label="ICAO"
                  required
                  maxLength={3}
                  className="uppercase"
                  {...register(`designators.${index}.icao`, {
                    required: 'ICAO code is required',
                    pattern: {
                      value: /^\s*[A-Za-z]{3}\s*$/,
                      message: 'ICAO code must be 3 letters',
                    },
                    deps: ['designators'],
                  })}
                  message={errors.designators?.[index]?.icao?.message}
                />
              </div>
              <div className="flex-1 min-w-0">
                <Input
                  icon={faTowerBroadcast}
                  type="text"
                  placeholder="SPEEDBIRD"
                  id={`airlineDesignatorCallsign${index}`}
                  label="Callsign"
                  hint="Radio callsign, saved in capital letters"
                  maxLength={255}
                  className="uppercase"
                  {...register(`designators.${index}.callsign`)}
                  message={errors.designators?.[index]?.callsign?.message}
                />
              </div>
            </div>
            <Input
              icon={faNoteSticky}
              type="text"
              placeholder="UK domestic shuttle"
              id={`airlineDesignatorNote${index}`}
              label="Note"
              hint="What the designator is used for, if not the main operation"
              maxLength={255}
              {...register(`designators.${index}.note`)}
              message={errors.designators?.[index]?.note?.message}
            />
            <DateRangeFields
              id={`airlineDesignator${index}`}
              from={register(`designators.${index}.validFrom`, {
                validate: validDateInput,
                deps: [`designators.${index}.validTo`, 'designators'],
              })}
              to={register(`designators.${index}.validTo`, {
                validate: {
                  format: validDateInput,
                  range: (value) =>
                    endAfterStart(
                      value,
                      getValues(`designators.${index}.validFrom`),
                    ),
                },
                deps: ['designators'],
              })}
              fromMessage={errors.designators?.[index]?.validFrom?.message}
              toMessage={errors.designators?.[index]?.validTo?.message}
            />
            <RowFooter
              primary={
                <Radio
                  id={`airlineDesignatorPrimary${index}`}
                  name="primaryDesignator"
                  text="Primary"
                  value={String(index)}
                  checked={primaryDesignator === index}
                  onChange={(checked) => {
                    if (checked) setValue('primaryDesignator', index);
                  }}
                  hint="Main designator, shown when a flight callsign matches none"
                />
              }
              onRemove={() =>
                removeCodeRow(designators, 'primaryDesignator', index)
              }
            />
          </Fragment>
        ))}
        {arrayError(errors.designators) && (
          <FormMessage>{arrayError(errors.designators)}</FormMessage>
        )}
        <Button
          icon={faPlus}
          text="Add designator"
          className="w-full sm:w-48"
          disabled={designators.fields.length >= 20}
          onClick={() => designators.append(emptyDesignator)}
        />
      </FormGroup>

      <FormGroup
        title="IATA codes"
        hint="Not unique, subsidiaries often share their parent's code and old codes get reissued"
        className="flex flex-col gap-4 p-4"
      >
        {iataCodes.fields.map((field, index) => (
          <Fragment key={field.id}>
            {index > 0 && <Separator />}
            <Input
              icon={faTag}
              type="text"
              placeholder="BA"
              id={`airlineIataCode${index}`}
              label="IATA"
              required
              maxLength={2}
              className="uppercase"
              {...register(`iataCodes.${index}.iata`, {
                required: 'IATA code is required',
                pattern: {
                  value: /^\s*[A-Za-z0-9]{2}\s*$/,
                  message: 'IATA code must be 2 letters or digits',
                },
                deps: ['iataCodes'],
              })}
              message={errors.iataCodes?.[index]?.iata?.message}
            />
            <DateRangeFields
              id={`airlineIataCode${index}`}
              from={register(`iataCodes.${index}.validFrom`, {
                validate: validDateInput,
                deps: [`iataCodes.${index}.validTo`, 'iataCodes'],
              })}
              to={register(`iataCodes.${index}.validTo`, {
                validate: {
                  format: validDateInput,
                  range: (value) =>
                    endAfterStart(
                      value,
                      getValues(`iataCodes.${index}.validFrom`),
                    ),
                },
                deps: ['iataCodes'],
              })}
              fromMessage={errors.iataCodes?.[index]?.validFrom?.message}
              toMessage={errors.iataCodes?.[index]?.validTo?.message}
            />
            <RowFooter
              primary={
                <Radio
                  id={`airlineIataCodePrimary${index}`}
                  name="primaryIataCode"
                  text="Primary"
                  value={String(index)}
                  checked={primaryIataCode === index}
                  onChange={(checked) => {
                    if (checked) setValue('primaryIataCode', index);
                  }}
                />
              }
              onRemove={() =>
                removeCodeRow(iataCodes, 'primaryIataCode', index)
              }
            />
          </Fragment>
        ))}
        {arrayError(errors.iataCodes) && (
          <FormMessage>{arrayError(errors.iataCodes)}</FormMessage>
        )}
        <Button
          icon={faPlus}
          text="Add IATA code"
          className="w-full sm:w-48"
          disabled={iataCodes.fields.length >= 20}
          onClick={() => iataCodes.append(emptyIataCode)}
        />
      </FormGroup>

      <FormGroup
        title="Related airlines"
        hint="Owner, successors and the brands this airline flies for"
        className="flex flex-col gap-4 p-4"
      >
        <Controller
          name="parentId"
          control={control}
          render={({ field }) => (
            <SearchableSelect
              label="Parent airline"
              id="airlineParent"
              loadOptions={loadAirlineOptions}
              icon={faSitemap}
              name="parentId"
              value={field.value}
              onChange={(option) => field.onChange(option)}
              placeholder="British Airways"
              hint="Airline that owns this one, e.g. British Airways for BA CityFlyer, not a holding group such as American Airlines Group"
              message={errors.parentId?.message}
              isClearable
            />
          )}
        />
        {relations.fields.map((field, index) => {
          const operatesFor = relationRows[index]?.kind === 'operates_for';
          return (
            <Fragment key={field.id}>
              <Separator />
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="sm:w-48">
                  <Select
                    label="Relation"
                    id={`airlineRelationKind${index}`}
                    {...register(`relations.${index}.kind`)}
                  >
                    {AIRLINE_RELATION_KINDS.map(({ value, label }) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="flex-1 min-w-0">
                  <Controller
                    name={`relations.${index}.relatedAirline`}
                    control={control}
                    rules={{ required: 'Airline is required' }}
                    render={({ field: selectField }) => (
                      <SearchableSelect
                        label="Airline"
                        required
                        id={`airlineRelationAirline${index}`}
                        loadOptions={loadAirlineOptions}
                        icon={operatesFor ? faPlane : faLink}
                        name={`relations.${index}.relatedAirline`}
                        value={selectField.value}
                        onChange={(option) => selectField.onChange(option)}
                        placeholder={
                          operatesFor ? 'United Express' : 'Brussels Airlines'
                        }
                        message={
                          errors.relations?.[index]?.relatedAirline?.message
                        }
                        isClearable
                      />
                    )}
                  />
                </div>
              </div>
              <DateRangeFields
                id={`airlineRelation${index}`}
                fromLabel={operatesFor ? 'From' : 'Effective on'}
                from={register(`relations.${index}.validFrom`, {
                  validate: validDateInput,
                  deps: [`relations.${index}.validTo`],
                })}
                to={
                  operatesFor
                    ? register(`relations.${index}.validTo`, {
                        validate: {
                          format: validDateInput,
                          range: (value) =>
                            endAfterStart(
                              value,
                              getValues(`relations.${index}.validFrom`),
                            ),
                        },
                      })
                    : undefined
                }
                fromMessage={errors.relations?.[index]?.validFrom?.message}
                toMessage={errors.relations?.[index]?.validTo?.message}
              />
              <RowFooter onRemove={() => relations.remove(index)} />
            </Fragment>
          );
        })}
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
      </FormGroup>

      <FormGroup
        title="Other names"
        hint="Former brand names and earlier legal names, used in search"
        className="flex flex-col gap-4 p-4"
      >
        {names.fields.map((field, index) => (
          <Fragment key={field.id}>
            {index > 0 && <Separator />}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="sm:w-48">
                <Select
                  label="Kind"
                  id={`airlineNameKind${index}`}
                  {...register(`names.${index}.kind`)}
                >
                  {AIRLINE_NAME_KINDS.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex-1 min-w-0">
                <Input
                  icon={faSignature}
                  type="text"
                  placeholder="British Overseas Airways Corporation"
                  id={`airlineNameName${index}`}
                  label="Name"
                  required
                  maxLength={255}
                  {...register(`names.${index}.name`, {
                    required: 'Name is required',
                    validate: (value) => !!value.trim() || 'Name is required',
                  })}
                  message={errors.names?.[index]?.name?.message}
                />
              </div>
            </div>
            <DateRangeFields
              id={`airlineName${index}`}
              from={register(`names.${index}.validFrom`, {
                validate: validDateInput,
                deps: [`names.${index}.validTo`],
              })}
              to={register(`names.${index}.validTo`, {
                validate: {
                  format: validDateInput,
                  range: (value) =>
                    endAfterStart(value, getValues(`names.${index}.validFrom`)),
                },
              })}
              fromMessage={errors.names?.[index]?.validFrom?.message}
              toMessage={errors.names?.[index]?.validTo?.message}
            />
            <RowFooter onRemove={() => names.remove(index)} />
          </Fragment>
        ))}
        {arrayError(errors.names) && (
          <FormMessage>{arrayError(errors.names)}</FormMessage>
        )}
        <Button
          icon={faPlus}
          text="Add name"
          className="w-full sm:w-48"
          disabled={names.fields.length >= 20}
          onClick={() => names.append(emptyName)}
        />
      </FormGroup>
    </DatabaseForm>
  );
};

export default AirlineForm;
