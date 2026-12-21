import z from 'zod';

const catalogName = (subject: string) =>
  z
    .string()
    .trim()
    .min(1, { message: `${subject} name is required` })
    .max(255, { message: 'Name must be 255 or less characters long' });

const catalogId = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);

// Mirrors the airline_type enum in the database.
export const AIRLINE_TYPES = [
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'charter', label: 'Charter' },
  { value: 'cargo', label: 'Cargo' },
  { value: 'regional', label: 'Regional' },
  { value: 'business', label: 'Business aviation' },
  { value: 'military', label: 'Military' },
  { value: 'government', label: 'Government' },
  { value: 'medical_rescue', label: 'Medical and rescue' },
] as const;

// Values of airports.type.
export const AIRPORT_TYPES = [
  { value: 'large_airport', label: 'Large airport' },
  { value: 'medium_airport', label: 'Medium airport' },
  { value: 'small_airport', label: 'Small airport' },
  { value: 'heliport', label: 'Heliport' },
  { value: 'seaplane_base', label: 'Seaplane base' },
  { value: 'balloonport', label: 'Balloonport' },
  { value: 'carrier', label: 'Carrier' },
  { value: 'closed', label: 'Closed' },
] as const;

// Mirrors the aircraft_class enum in the database.
export const AIRCRAFT_CLASSES = [
  { value: 'fixed_wing', label: 'Fixed wing' },
  { value: 'gyroplane', label: 'Gyroplane' },
  { value: 'helicopter', label: 'Helicopter' },
  { value: 'powered_lift', label: 'Powered lift' },
] as const;

// Mirrors the fixed_wing_type enum in the database.
export const FIXED_WING_TYPES = [
  { value: 'landplane', label: 'Landplane' },
  { value: 'amphibian', label: 'Amphibian' },
  { value: 'seaplane', label: 'Seaplane' },
] as const;

// Mirrors the engine_type enum in the database.
export const ENGINE_TYPES = [
  { value: 'electric', label: 'Electric' },
  { value: 'jet', label: 'Jet' },
  { value: 'piston', label: 'Piston' },
  { value: 'rocket', label: 'Rocket' },
  { value: 'turboprop', label: 'Turboprop' },
] as const;

// Mirrors the faa_weight_class enum in the database.
export const FAA_WEIGHT_CLASSES = [
  { value: 'super', label: 'Super' },
  { value: 'heavy', label: 'Heavy' },
  { value: 'large', label: 'Large' },
  { value: 'small', label: 'Small' },
] as const;

// Mirrors the wake_turbulence_category enum in the database.
export const WAKE_TURBULENCE_CATEGORIES = [
  { value: 'super', label: 'Super' },
  { value: 'heavy', label: 'Heavy' },
  { value: 'medium', label: 'Medium' },
  { value: 'light', label: 'Light' },
] as const;

// Mirrors the airline_relation_kind enum in the database. Successions point
// from the predecessor to the successor.
export const AIRLINE_RELATION_KINDS = [
  { value: 'succeeded_by', label: 'Succeeded by' },
  { value: 'merged_into', label: 'Merged into' },
  { value: 'renamed_to', label: 'Renamed to' },
  { value: 'brand_to', label: 'Brand moved to' },
  { value: 'assets_to', label: 'Assets moved to' },
] as const;

// Mirrors the airline_name_kind enum in the database.
export const AIRLINE_NAME_KINDS = [
  { value: 'brand', label: 'Brand name' },
  { value: 'legal', label: 'Legal name' },
] as const;

const optionalText = (subject: string) =>
  z
    .string()
    .trim()
    .max(255, { message: `${subject} must be 255 or less characters long` })
    .nullable()
    .transform((value) => value || null);

const optionalDate = z.iso
  .date({ message: 'Date must be in YYYY-MM-DD format' })
  .nullable();

const year = z
  .number()
  .int()
  .min(1900, { message: 'Year must be 1900 or later' })
  .max(2100, { message: 'Year must be 2100 or earlier' })
  .nullable();

type DateRange = { validFrom: string | null; validTo: string | null };

// Ranges are half-open, validTo is the first day no longer in use.
const validRange = (value: DateRange) =>
  !value.validFrom || !value.validTo || value.validFrom < value.validTo;

export const dateRangesOverlap = (a: DateRange, b: DateRange) =>
  (!a.validFrom || !b.validTo || a.validFrom < b.validTo) &&
  (!b.validFrom || !a.validTo || b.validFrom < a.validTo);

const rangeMessage = { message: 'End date must be after the start date' };

// Whether the same code is listed twice for overlapping periods.
const hasOverlappingCodes = <T extends DateRange>(
  rows: T[],
  code: (row: T) => string,
) =>
  rows.some((row, i) =>
    rows
      .slice(i + 1)
      .some(
        (other) => code(row) === code(other) && dateRangesOverlap(row, other),
      ),
  );

const airlineDesignator = z
  .object({
    icao: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{3}$/, { message: 'ICAO code must be 3 letters' }),
    callsign: optionalText('Callsign').transform(
      (value) => value?.toUpperCase() ?? null,
    ),
    isPrimary: z.boolean(),
    note: optionalText('Note'),
    validFrom: optionalDate,
    validTo: optionalDate,
  })
  .refine(validRange, rangeMessage);

const airlineIataCode = z
  .object({
    iata: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{2}$/, {
        message: 'IATA code must be 2 letters or digits',
      }),
    isPrimary: z.boolean(),
    validFrom: optionalDate,
    validTo: optionalDate,
  })
  .refine(validRange, rangeMessage);

const airlineName = z
  .object({
    kind: z.enum(AIRLINE_NAME_KINDS.map(({ value }) => value)),
    name: catalogName('Other'),
    validFrom: optionalDate,
    validTo: optionalDate,
  })
  .refine(validRange, rangeMessage);

const airlineRelation = z
  .object({
    kind: z.enum(AIRLINE_RELATION_KINDS.map(({ value }) => value)),
    relatedAirlineId: catalogId,
    validFrom: optionalDate,
    validTo: optionalDate,
  })
  .refine(validRange, rangeMessage);

export const airlineSchema = z
  .object({
    name: catalogName('Airline'),
    legalName: optionalText('Legal name'),
    type: z.enum(AIRLINE_TYPES.map(({ value }) => value)).nullable(),
    country: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{2}$/, { message: 'Country must be an ISO country code' })
      .nullable(),
    foundedYear: year,
    // Set once the airline has stopped flying, NULL while active
    ceasedYear: year,
    parentId: catalogId.nullable(),
    // Brands flown by other operators (United Express) have no codes
    designators: z
      .array(airlineDesignator)
      .max(20, { message: 'An airline can list 20 designators at most' }),
    iataCodes: z
      .array(airlineIataCode)
      .max(20, { message: 'An airline can list 20 IATA codes at most' }),
    names: z
      .array(airlineName)
      .max(20, { message: 'An airline can list 20 other names at most' }),
    relations: z
      .array(airlineRelation)
      .max(50, { message: 'An airline can list 50 relations at most' }),
  })
  .superRefine((data, ctx) => {
    for (const field of ['designators', 'iataCodes'] as const) {
      const rows = data[field];
      if (rows.length > 0 && rows.filter((r) => r.isPrimary).length !== 1) {
        ctx.addIssue({
          code: 'custom',
          message: 'Mark exactly one code as primary',
          path: [field],
        });
      }
    }
    if (hasOverlappingCodes(data.designators, (d) => d.icao)) {
      ctx.addIssue({
        code: 'custom',
        message: 'The same ICAO code is listed twice for overlapping dates',
        path: ['designators'],
      });
    }
    if (hasOverlappingCodes(data.iataCodes, (c) => c.iata)) {
      ctx.addIssue({
        code: 'custom',
        message: 'The same IATA code is listed twice for overlapping dates',
        path: ['iataCodes'],
      });
    }
    if (
      data.foundedYear &&
      data.ceasedYear &&
      data.ceasedYear < data.foundedYear
    ) {
      ctx.addIssue({
        code: 'custom',
        message: "Ceased year can't be before the founded year",
        path: ['ceasedYear'],
      });
    }
  });

export type AirlineInput = z.infer<typeof airlineSchema>;

const draftText = z.string().trim().max(255).nullable();
const draftYear = z.number().int().nullable();

// Airline form values sent to the AI lookup. Loose, as the form may be half
// filled, related airlines go by name since the AI doesn't know our IDs.
export const airlineLookupSchema = z.object({
  // Set when improving an airline already in the database
  airlineId: catalogId.nullable(),
  draft: z.object({
    name: catalogName('Airline'),
    legalName: draftText,
    type: z.enum(AIRLINE_TYPES.map(({ value }) => value)).nullable(),
    country: z.string().trim().max(2).nullable(),
    foundedYear: draftYear,
    ceasedYear: draftYear,
    parentName: draftText,
    designators: z
      .array(
        z.object({
          icao: z.string().trim().max(3),
          callsign: draftText,
          note: draftText,
          isPrimary: z.boolean(),
          validFrom: optionalDate,
          validTo: optionalDate,
        }),
      )
      .max(20),
    iataCodes: z
      .array(
        z.object({
          iata: z.string().trim().max(2),
          isPrimary: z.boolean(),
          validFrom: optionalDate,
          validTo: optionalDate,
        }),
      )
      .max(20),
    names: z
      .array(
        z.object({
          kind: z.enum(AIRLINE_NAME_KINDS.map(({ value }) => value)),
          name: draftText,
          validFrom: optionalDate,
          validTo: optionalDate,
        }),
      )
      .max(20),
    relations: z
      .array(
        z.object({
          kind: z.enum(AIRLINE_RELATION_KINDS.map(({ value }) => value)),
          airlineName: draftText,
          validFrom: optionalDate,
          validTo: optionalDate,
        }),
      )
      .max(50),
  }),
});

export type AirlineLookupInput = z.infer<typeof airlineLookupSchema>;

type RelatedAirline = { id: number; name: string };

// AI lookup answer in the shape of the airline form, related airlines
// resolved to database entries.
export type AirlineLookupResult = {
  found: boolean;
  airline: Omit<
    AirlineInput,
    'parentId' | 'relations' | 'designators' | 'iataCodes' | 'names'
  > & {
    parent: RelatedAirline | null;
    designators: AirlineInput['designators'];
    iataCodes: AirlineInput['iataCodes'];
    names: AirlineInput['names'];
    relations: (Omit<AirlineInput['relations'][number], 'relatedAirlineId'> & {
      airline: RelatedAirline;
    })[];
  };
  // Things the AI asks the manager to check
  notes: string[];
  // Problems found checking the answer against the database
  warnings: string[];
  sources: { url: string; title: string | null }[];
};

// Poll of a started lookup, result is null while the AI is still working
export type AirlineLookupStatus = { result: AirlineLookupResult | null };

// Mirrors the developer_type enum in the database.
export const DEVELOPER_TYPES = [
  { value: 'company', label: 'Company' },
  { value: 'individual', label: 'Individual' },
  { value: 'community', label: 'Community' },
] as const;

// Mirrors the developer_link_kind enum in the database.
export const DEVELOPER_LINK_KINDS = [
  { value: 'website', label: 'Website' },
  { value: 'store', label: 'Store' },
  { value: 'social', label: 'Social media' },
  { value: 'other', label: 'Other' },
] as const;

// Mirrors the developer_name_kind enum in the database.
export const DEVELOPER_NAME_KINDS = [
  { value: 'brand', label: 'Brand name' },
  { value: 'legal', label: 'Legal name' },
] as const;

// Mirrors the addon_type enum in the database.
export const ADDON_TYPES = [
  { value: 'aircraft', label: 'Aircraft' },
  { value: 'aircraft_mod', label: 'Aircraft mod' },
  { value: 'aircraft_soundpack', label: 'Aircraft soundpack' },
  { value: 'airport_scenery', label: 'Airport scenery' },
  { value: 'global_scenery', label: 'Global scenery' },
  { value: 'local_scenery', label: 'Local scenery' },
  { value: 'mesh_terrain', label: 'Mesh and terrain' },
  { value: 'ground_handling', label: 'Ground handling' },
  { value: 'ai_traffic', label: 'AI traffic' },
  { value: 'weather_engine', label: 'Weather engine' },
  { value: 'visual_enhancement', label: 'Visual enhancement' },
  { value: 'miscellaneous', label: 'Miscellaneous' },
] as const;

export type AddonType = (typeof ADDON_TYPES)[number]['value'];

// Mirrors the addon_pricing enum in the database.
export const ADDON_PRICING = [
  { value: 'payware', label: 'Payware' },
  { value: 'freeware', label: 'Freeware' },
] as const;

// Mirror the addon_sim_label and addon_version_label enums in the database.
// Optional labels shown after an addon's name, e.g. Fenix A320 (MSFS2020, V2).
export const ADDON_SIM_LABELS = [
  'XP11',
  'XP12',
  'XP',
  'MSFS2020',
  'MSFS2024',
  'MSFS',
  'P3Dv4',
  'P3Dv5',
  'P3D',
  'DCS',
  'IF',
] as const;

export const ADDON_VERSION_LABELS = [
  'V1',
  'V2',
  'V3',
  'V4',
  'V5',
  'V6',
  'V7',
  'V8',
  'V9',
  'V10',
] as const;

// Mirrors the addon_compatibility enum in the database.
export const ADDON_COMPATIBILITY = [
  { value: 'native', label: 'Native' },
  { value: 'compatible', label: 'Compatible' },
  { value: 'partial', label: 'Partially compatible' },
  { value: 'needs_update', label: 'Needs update' },
  { value: 'older_versions', label: 'Supported by older versions' },
] as const;

// Mirrors the addon_developer_role enum in the database.
export const ADDON_DEVELOPER_ROLES = [
  { value: 'main', label: 'Main developer' },
  { value: 'secondary', label: 'Secondary developer' },
  { value: 'publisher', label: 'Publisher' },
] as const;

// Mirrors the addon_relation_kind enum in the database, read from the addon
// the relation starts at.
export const ADDON_RELATION_KINDS = [
  { value: 'modifies', label: 'Modifies' },
  { value: 'requires', label: 'Requires' },
  { value: 'version_of', label: 'Version of' },
] as const;

// Mirrors the addon_link_kind enum in the database.
export const ADDON_LINK_KINDS = [
  { value: 'store', label: 'Store' },
  { value: 'download', label: 'Download' },
  { value: 'official', label: 'Official page' },
] as const;

// Mirrors the addon_group_kind enum in the database.
export const ADDON_GROUP_KINDS = [
  { value: 'family', label: 'Family' },
  { value: 'series', label: 'Series' },
  { value: 'bundle', label: 'Bundle' },
] as const;

const webUrl = z
  .string()
  .trim()
  .max(2048, { message: 'Link must be 2048 or less characters long' })
  .regex(/^https?:\/\/[^\s/]+\.[^\s]+$/i, {
    message: 'Link must be a web address starting with https://',
  });

const optionalUrl = z
  .string()
  .nullable()
  .transform((value) => value?.trim() || null)
  .pipe(webUrl.nullable());

const longText = z
  .string()
  .trim()
  .max(2000, { message: 'Description must be 2000 or less characters long' })
  .nullable()
  .transform((value) => value || null);

const uniqueIds = (ids: number[]) => new Set(ids).size === ids.length;

const developerName = z.object({
  kind: z.enum(DEVELOPER_NAME_KINDS.map(({ value }) => value)),
  name: catalogName('Other'),
});

export const developerSchema = z.object({
  name: catalogName('Developer'),
  shortName: optionalText('Short name'),
  legalName: optionalText('Legal name'),
  type: z.enum(DEVELOPER_TYPES.map(({ value }) => value)).nullable(),
  names: z
    .array(developerName)
    .max(20, { message: 'A developer can list 20 other names at most' })
    .refine(
      (rows) =>
        new Set(rows.map((row) => `${row.kind}:${row.name.toLowerCase()}`))
          .size === rows.length,
      { message: 'The same name is listed twice' },
    ),
  links: z
    .array(
      z.object({
        kind: z.enum(DEVELOPER_LINK_KINDS.map(({ value }) => value)),
        url: webUrl,
      }),
    )
    .max(20, { message: 'A developer can list 20 links at most' }),
});

export type DeveloperInput = z.infer<typeof developerSchema>;

// Addon or bundle link. Only store links may go without a URL, for in-sim
// stores such as the MSFS Marketplace, and those need the sim.
const addonLink = z
  .object({
    kind: z.enum(ADDON_LINK_KINDS.map(({ value }) => value)),
    flightsimId: catalogId.nullable(),
    url: optionalUrl,
  })
  .refine(
    (link) => link.url !== null || (link.kind === 'store' && link.flightsimId),
    {
      message: 'Link is required, except for in-sim stores with a sim',
      path: ['url'],
    },
  );

const addonLinks = z
  .array(addonLink)
  .max(30, { message: 'List 30 links at most' });

export const addonSchema = z
  .object({
    name: catalogName('Addon'),
    types: z
      .array(z.enum(ADDON_TYPES.map(({ value }) => value)))
      .min(1, { message: 'Select at least one type' })
      .max(ADDON_TYPES.length),
    pricing: z.enum(ADDON_PRICING.map(({ value }) => value)).nullable(),
    releaseDate: optionalDate,
    simLabel: z.enum(ADDON_SIM_LABELS).nullable(),
    versionLabel: z.enum(ADDON_VERSION_LABELS).nullable(),
    developers: z
      .array(
        z.object({
          developerId: catalogId,
          role: z.enum(ADDON_DEVELOPER_ROLES.map(({ value }) => value)),
        }),
      )
      .min(1, { message: 'Add at least one developer' })
      .max(20, { message: 'An addon can list 20 developers at most' }),
    flightsims: z
      .array(
        z.object({
          flightsimId: catalogId,
          compatibility: z.enum(ADDON_COMPATIBILITY.map(({ value }) => value)),
          note: optionalText('Note'),
          includedWithSim: z.boolean(),
        }),
      )
      .min(1, { message: 'Add at least one flight simulator' })
      .max(50),
    aircraftTypeIds: z.array(catalogId).max(50, {
      message: 'An addon can list 50 aircraft types at most',
    }),
    airportIds: z.array(catalogId).max(50, {
      message: 'An addon can list 50 airports at most',
    }),
    relations: z
      .array(
        z.object({
          kind: z.enum(ADDON_RELATION_KINDS.map(({ value }) => value)),
          relatedAddonId: catalogId,
        }),
      )
      .max(50, { message: 'An addon can list 50 related addons at most' }),
    groupIds: z.array(catalogId).max(20, {
      message: 'An addon can be in 20 groups at most',
    }),
    links: addonLinks,
  })
  .superRefine((data, ctx) => {
    if (!data.developers.some((d) => d.role === 'main')) {
      ctx.addIssue({
        code: 'custom',
        message: 'Mark at least one developer as main developer',
        path: ['developers'],
      });
    }
    if (!uniqueIds(data.developers.map((d) => d.developerId))) {
      ctx.addIssue({
        code: 'custom',
        message: 'The same developer is listed twice',
        path: ['developers'],
      });
    }
    if (!uniqueIds(data.flightsims.map((f) => f.flightsimId))) {
      ctx.addIssue({
        code: 'custom',
        message: 'The same flight simulator is listed twice',
        path: ['flightsims'],
      });
    }
    const relationKeys = data.relations.map(
      (r) => `${r.kind}-${r.relatedAddonId}`,
    );
    if (new Set(relationKeys).size !== relationKeys.length) {
      ctx.addIssue({
        code: 'custom',
        message: 'The same relation is listed twice',
        path: ['relations'],
      });
    }
  })
  .transform((data) => ({
    ...data,
    types: [...new Set(data.types)],
    aircraftTypeIds: [...new Set(data.aircraftTypeIds)],
    airportIds: [...new Set(data.airportIds)],
    groupIds: [...new Set(data.groupIds)],
  }));

export type AddonInput = z.infer<typeof addonSchema>;

// Pricing, release date and links belong to bundles only and are dropped
// for other kinds.
export const addonGroupSchema = z
  .object({
    name: catalogName('Group'),
    kind: z.enum(ADDON_GROUP_KINDS.map(({ value }) => value)),
    description: longText,
    addonIds: z.array(catalogId).max(200, {
      message: 'A group can list 200 addons at most',
    }),
    pricing: z.enum(ADDON_PRICING.map(({ value }) => value)).nullable(),
    releaseDate: optionalDate,
    links: addonLinks,
  })
  .transform((data) => ({
    ...data,
    addonIds: [...new Set(data.addonIds)],
    ...(data.kind !== 'bundle' && {
      pricing: null,
      releaseDate: null,
      links: [],
    }),
  }));

export type AddonGroupInput = z.infer<typeof addonGroupSchema>;
