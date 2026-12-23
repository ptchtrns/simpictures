import {
  pgTable,
  foreignKey,
  bigint,
  timestamp,
  text,
  smallint,
  integer,
  varchar,
  unique,
  uuid,
  boolean,
  jsonb,
  numeric,
  doublePrecision,
  pgEnum,
  index,
  uniqueIndex,
  date,
  check,
} from 'drizzle-orm/pg-core';

export const screenerActionEnum = pgEnum('screener_action', [
  'accept',
  'reject',
  'edit',
  'escalate',
  'skip',
]);

export const userRoleEnum = pgEnum('user_role', [
  'email_verified',
  'screener',
  'admin',
  'banned',
  'patreon_supporter',
  'patreon_super_supporter',
  'patreon_sponsor',
  'database_manager',
  'senior_screener',
]);

export const highlightStatusEnum = pgEnum('highlight_status', [
  'highlighted',
  'submitted',
  'declined',
]);

// Tracks the image-process lambda run for a user's avatar/banner. 'ready' also
// covers "no image", so a user who never uploaded one is not stuck 'processing'.
export const userImageStatusEnum = pgEnum('user_image_status', [
  'ready',
  'processing',
  'failed',
  'rejected',
]);

export const pictureStatusEnum = pgEnum('picture_status', [
  'processing',
  'draft',
  'queued',
  'accepted',
  'rejected',
]);

export const pictureCategoryEnum = pgEnum('picture_category', [
  'formation_events',
  'aircraft_detail',
  'aircraft',
  'airport',
  'environment_scenery_atmosphere',
]);

export const pictureSubcategoryEnum = pgEnum('picture_subcategory', [
  'group_flight',
  'formation_flying',
  'airshow',
  'aerial_refueling',
  'multiplayer_event',
  'traffic',
  'cockpit',
  'passenger_cabin',
  'wing_view',
  'livery_detail',
  'other_detail',
  'ramp',
  'pushback',
  'taxi',
  'takeOff',
  'landing',
  'goAround',
  'approach',
  'climb',
  'descend',
  'cruise',
  'aerobatics',
  'airport_overview',
  'spotting_location',
  'terminal',
  'control_tower',
  'runway',
  'ground_handling',
  'military_operations',
  'emergency_services',
  'landscape',
  'cityscape',
  'weather',
  'sunset_sunrise',
  'moonshot',
  'other_environment',
]);

import { sql, type SQLWrapper } from 'drizzle-orm';

export const notifications = pgTable.withRLS(
  'notifications',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'notifications_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    link: text().notNull(),
    content: text().notNull(),
    codename: text().notNull(),
    image: text(),
    seen: timestamp({ withTimezone: true, mode: 'string' }),
    instance: smallint(),
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'notifications_user_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
  ],
);

export const blocklist = pgTable.withRLS('blocklist', {
  // You can use { mode: "bigint" } if numbers are exceeding js number limitations
  id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
    name: 'blocklist_id_seq',
    startWith: 1,
    increment: 1,
    minValue: 1,
    cache: 1,
  }),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
    .defaultNow()
    .notNull(),
  type: text().notNull(),
  value: text().notNull(),
  note: text(),
});

// How well an addon runs in a sim. Having no row means it doesn't, so there
// is no 'incompatible' value.
export const addonCompatibilityEnum = pgEnum('addon_compatibility', [
  // Built for this sim
  'native',
  // Works as is, e.g. an MSFS 2020 addon in MSFS 2024
  'compatible',
  // Works with issues or missing features
  'partial',
  // Needs a free or paid upgrade
  'needs_update',
  // Only older versions of the addon support this sim
  'older_versions',
]);

export const addonsFlightsimsRelations = pgTable.withRLS(
  'addons_flightsims_relations',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'addons_flightsims_relations_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    flightsimId: bigint('flightsim_id', { mode: 'number' }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    addonId: bigint('addon_id', { mode: 'number' }).notNull(),
    compatibility: addonCompatibilityEnum().notNull(),
    note: text(),
    // Default content shipped with the sim
    includedWithSim: boolean('included_with_sim').default(false).notNull(),
  },
  (table) => [
    unique('uq_addon_flightsim').on(table.addonId, table.flightsimId),
    index('addons_flightsims_relations_flightsim_id_idx').on(table.flightsimId),
    foreignKey({
      columns: [table.addonId],
      foreignColumns: [addons.id],
      name: 'addons_flightsims_relations_addon_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.flightsimId],
      foreignColumns: [flightsims.id],
      name: 'addons_flightsims_relations_flightsim_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
  ],
);

export const airlineTypeEnum = pgEnum('airline_type', [
  'scheduled',
  'charter',
  'cargo',
  'regional',
  'business',
  'military',
  'government',
  // Air ambulance, HEMS and search and rescue operators
  'medical_rescue',
]);

export const airlineNameKindEnum = pgEnum('airline_name_kind', [
  'brand',
  'legal',
]);

// Successions point from the predecessor to the successor. succeeded_by is
// for successions of unknown kind.
export const airlineRelationKindEnum = pgEnum('airline_relation_kind', [
  'succeeded_by',
  'merged_into',
  'renamed_to',
  'brand_to',
  'assets_to',
]);

// Airlines, operators and brands shown on pictures. Codes live in
// airline_designators and airline_iata_codes; brands flown by others (United
// Express, Delta Connection) may have none.
//
// Date ranges in the airline_* tables are half-open: valid_from is the first
// day in use and valid_to the first day no longer in use, NULL is unbounded.
export const airlines = pgTable.withRLS(
  'airlines',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'airlines_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    // Brand name, e.g. "British Airways"
    name: varchar({ length: 255 }).notNull(),
    // Registered company name, e.g. "British Airways plc"
    legalName: text('legal_name'),
    type: airlineTypeEnum(),
    // ISO 3166-1 alpha-2
    country: varchar({ length: 2 }),
    foundedYear: smallint('founded_year'),
    ceasedYear: smallint('ceased_year'),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    parentId: bigint('parent_id', { mode: 'number' }),
    addedBy: text('added_by'),
  },
  (table) => [
    foreignKey({
      columns: [table.parentId],
      foreignColumns: [table.id],
      name: 'airlines_parent_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
    index('airlines_parent_id_idx').on(table.parentId),
  ],
);

// ICAO designator and its radio callsign. An airline can hold several at once
// (British Airways: BAW SPEEDBIRD, SHT SHUTTLE) and codes get reassigned over
// time. The airline_designators_icao_excl exclusion constraint, written by
// hand in the migration, keeps one holder per code per period.
export const airlineDesignators = pgTable.withRLS(
  'airline_designators',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'airline_designators_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    airlineId: bigint('airline_id', { mode: 'number' }).notNull(),
    icao: varchar({ length: 3 }).notNull(),
    callsign: text(),
    isPrimary: boolean('is_primary').default(false).notNull(),
    // What the designator is used for, e.g. "UK domestic shuttle"
    note: text(),
    validFrom: date('valid_from', { mode: 'string' }),
    validTo: date('valid_to', { mode: 'string' }),
  },
  (table) => [
    foreignKey({
      columns: [table.airlineId],
      foreignColumns: [airlines.id],
      name: 'airline_designators_airline_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    index('airline_designators_airline_id_idx').on(table.airlineId),
    uniqueIndex('uq_airline_designator_primary')
      .on(table.airlineId)
      .where(sql`${table.isPrimary}`),
  ],
);

// IATA codes are not unique, subsidiaries fly under the parent's code and
// IATA issues controlled duplicates to airlines in separate markets.
export const airlineIataCodes = pgTable.withRLS(
  'airline_iata_codes',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'airline_iata_codes_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    airlineId: bigint('airline_id', { mode: 'number' }).notNull(),
    iata: varchar({ length: 2 }).notNull(),
    isPrimary: boolean('is_primary').default(false).notNull(),
    validFrom: date('valid_from', { mode: 'string' }),
    validTo: date('valid_to', { mode: 'string' }),
  },
  (table) => [
    foreignKey({
      columns: [table.airlineId],
      foreignColumns: [airlines.id],
      name: 'airline_iata_codes_airline_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    index('airline_iata_codes_airline_id_idx').on(table.airlineId),
    index('airline_iata_codes_iata_idx').on(table.iata),
    uniqueIndex('uq_airline_iata_code_primary')
      .on(table.airlineId)
      .where(sql`${table.isPrimary}`),
  ],
);

// Former and alternative brand or legal names, for search and history. A name
// can come back (Saudia), so the start date is part of the key.
export const airlineNames = pgTable.withRLS(
  'airline_names',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'airline_names_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    airlineId: bigint('airline_id', { mode: 'number' }).notNull(),
    kind: airlineNameKindEnum().notNull(),
    name: text().notNull(),
    validFrom: date('valid_from', { mode: 'string' }),
    validTo: date('valid_to', { mode: 'string' }),
  },
  (table) => [
    foreignKey({
      columns: [table.airlineId],
      foreignColumns: [airlines.id],
      name: 'airline_names_airline_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    unique('uq_airline_name')
      .on(table.airlineId, table.kind, table.name, table.validFrom)
      .nullsNotDistinct(),
  ],
);

// Dated successions between airlines (Varig: brand_to VRG, renamed_to
// Nordeste). Ownership stays in airlines.parent_id.
export const airlineRelations = pgTable.withRLS(
  'airline_relations',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'airline_relations_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    airlineId: bigint('airline_id', { mode: 'number' }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    relatedAirlineId: bigint('related_airline_id', {
      mode: 'number',
    }).notNull(),
    kind: airlineRelationKindEnum().notNull(),
    // Successions only use valid_from, the day the change took effect
    validFrom: date('valid_from', { mode: 'string' }),
    validTo: date('valid_to', { mode: 'string' }),
  },
  (table) => [
    foreignKey({
      columns: [table.airlineId],
      foreignColumns: [airlines.id],
      name: 'airline_relations_airline_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.relatedAirlineId],
      foreignColumns: [airlines.id],
      name: 'airline_relations_related_airline_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    unique('uq_airline_relation')
      .on(table.airlineId, table.relatedAirlineId, table.kind, table.validFrom)
      .nullsNotDistinct(),
    index('airline_relations_related_airline_id_idx').on(
      table.relatedAirlineId,
    ),
  ],
);

// Values can be added later but never removed, addons store them in arrays.
export const addonTypeEnum = pgEnum('addon_type', [
  'airport_scenery',
  // Object improvements for the whole world
  'global_scenery',
  // City or country enhancements
  'local_scenery',
  'mesh_terrain',
  'ground_handling',
  // Default aircraft included, see addons_flightsims_relations.included_with_sim
  'aircraft',
  'aircraft_mod',
  'aircraft_soundpack',
  'ai_traffic',
  'weather_engine',
  // Shaders, colors, lighting, clouds etc.
  'visual_enhancement',
  'miscellaneous',
]);

export const addonPricingEnum = pgEnum('addon_pricing', [
  'payware',
  'freeware',
]);

// Aircraft, scenery and other sim content, default content included. A
// product sold separately per sim (PMDG 737 for MSFS 2020 and 2024) gets a
// row per sim linked by a version_of relation, one product covering several
// sims stays one row. Aircraft variants (A319, A320, A321) get a row each,
// grouped as a family in addon_groups.
// Optional labels telling apart addons of the same name, shown after it.
export const addonSimLabelEnum = pgEnum('addon_sim_label', [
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
]);

export const addonVersionLabelEnum = pgEnum('addon_version_label', [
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
]);

export const addons = pgTable.withRLS(
  'addons',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'addons_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    name: varchar().notNull(),
    addedBy: text('added_by'),
    types: addonTypeEnum().array().notNull(),
    pricing: addonPricingEnum(),
    releaseDate: date('release_date', { mode: 'string' }),
    simLabel: addonSimLabelEnum('sim_label'),
    versionLabel: addonVersionLabelEnum('version_label'),
    // Row of the retired aircraft table this addon was copied from, keeps
    // 'aircraft' audit_log targets resolvable.
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    legacyAircraftId: bigint('legacy_aircraft_id', { mode: 'number' }),
  },
  (table) => [
    unique('uq_addon_legacy_aircraft_id').on(table.legacyAircraftId),
    index('addons_types_idx').using('gin', table.types),
    check('addons_types_not_empty', sql`cardinality(${table.types}) > 0`),
  ],
);

export const addonDeveloperRoleEnum = pgEnum('addon_developer_role', [
  'main',
  'secondary',
  'publisher',
]);

// Developers behind an addon. The app requires at least one main developer.
export const addonDevelopers = pgTable.withRLS(
  'addon_developers',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'addon_developers_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    addonId: bigint('addon_id', { mode: 'number' }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    developerId: bigint('developer_id', { mode: 'number' }).notNull(),
    role: addonDeveloperRoleEnum().notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.addonId],
      foreignColumns: [addons.id],
      name: 'addon_developers_addon_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.developerId],
      foreignColumns: [developers.id],
      name: 'addon_developers_developer_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('restrict'),
    unique('uq_addon_developer').on(table.addonId, table.developerId),
    index('addon_developers_developer_id_idx').on(table.developerId),
  ],
);

// Aircraft types an aircraft addon models, or that a mod or soundpack made
// for any aircraft of the type works with.
export const addonAircraftTypes = pgTable.withRLS(
  'addon_aircraft_types',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'addon_aircraft_types_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    addonId: bigint('addon_id', { mode: 'number' }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    aircraftTypeId: bigint('aircraft_type_id', { mode: 'number' }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.addonId],
      foreignColumns: [addons.id],
      name: 'addon_aircraft_types_addon_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.aircraftTypeId],
      foreignColumns: [aircraftTypes.id],
      name: 'addon_aircraft_types_aircraft_type_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('restrict'),
    unique('uq_addon_aircraft_type').on(table.addonId, table.aircraftTypeId),
    index('addon_aircraft_types_aircraft_type_id_idx').on(table.aircraftTypeId),
  ],
);

export const addonRelationKindEnum = pgEnum('addon_relation_kind', [
  'modifies',
  'requires',
  'version_of',
]);

// Links between addons, read from addon_id: a mod modifies an aircraft, a
// scenery requires a library, the MSFS 2024 release is a version_of the 2020
// one. Mods for any aircraft of a type link through addon_aircraft_types.
export const addonRelations = pgTable.withRLS(
  'addon_relations',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'addon_relations_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    addonId: bigint('addon_id', { mode: 'number' }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    relatedAddonId: bigint('related_addon_id', { mode: 'number' }).notNull(),
    kind: addonRelationKindEnum().notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.addonId],
      foreignColumns: [addons.id],
      name: 'addon_relations_addon_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.relatedAddonId],
      foreignColumns: [addons.id],
      name: 'addon_relations_related_addon_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    unique('uq_addon_relation').on(
      table.addonId,
      table.relatedAddonId,
      table.kind,
    ),
    index('addon_relations_related_addon_id_idx').on(table.relatedAddonId),
    check(
      'addon_relations_not_self',
      sql`${table.addonId} <> ${table.relatedAddonId}`,
    ),
  ],
);

export const addonGroupKindEnum = pgEnum('addon_group_kind', [
  // Variants of one product, e.g. Fenix A320 family
  'family',
  // Related products, e.g. Orbx TrueEarth GB parts
  'series',
  // Sold together, has its own pricing and links
  'bundle',
]);

// Pictures tag single addons, never groups.
export const addonGroups = pgTable.withRLS('addon_groups', {
  // You can use { mode: "bigint" } if numbers are exceeding js number limitations
  id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
    name: 'addon_groups_id_seq',
    startWith: 1,
    increment: 1,
    minValue: 1,
    cache: 1,
  }),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
    .defaultNow()
    .notNull(),
  name: varchar({ length: 255 }).notNull(),
  kind: addonGroupKindEnum().notNull(),
  // Bundles only
  pricing: addonPricingEnum(),
  releaseDate: date('release_date', { mode: 'string' }),
  description: text(),
  addedBy: text('added_by'),
});

export const addonGroupsAddonsRelations = pgTable.withRLS(
  'addon_groups_addons_relations',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'addon_groups_addons_relations_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    addonGroupId: bigint('addon_group_id', { mode: 'number' }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    addonId: bigint('addon_id', { mode: 'number' }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.addonGroupId],
      foreignColumns: [addonGroups.id],
      name: 'addon_groups_addons_relations_addon_group_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.addonId],
      foreignColumns: [addons.id],
      name: 'addon_groups_addons_relations_addon_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    unique('uq_addon_group_addon').on(table.addonGroupId, table.addonId),
    index('addon_groups_addons_relations_addon_id_idx').on(table.addonId),
  ],
);

export const addonLinkKindEnum = pgEnum('addon_link_kind', [
  'store',
  'download',
  'official',
]);

// Where to get an addon or a bundle, optionally per sim. A NULL url covers
// in-sim stores without a web page (MSFS Marketplace). The store name is
// derived from the URL host.
export const addonLinks = pgTable.withRLS(
  'addon_links',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'addon_links_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    addonId: bigint('addon_id', { mode: 'number' }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    addonGroupId: bigint('addon_group_id', { mode: 'number' }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    flightsimId: bigint('flightsim_id', { mode: 'number' }),
    kind: addonLinkKindEnum().notNull(),
    url: text(),
  },
  (table) => [
    foreignKey({
      columns: [table.addonId],
      foreignColumns: [addons.id],
      name: 'addon_links_addon_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.addonGroupId],
      foreignColumns: [addonGroups.id],
      name: 'addon_links_addon_group_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.flightsimId],
      foreignColumns: [flightsims.id],
      name: 'addon_links_flightsim_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('addon_links_addon_id_idx').on(table.addonId),
    index('addon_links_addon_group_id_idx').on(table.addonGroupId),
    check(
      'addon_links_one_owner',
      sql`num_nonnulls(${table.addonId}, ${table.addonGroupId}) = 1`,
    ),
  ],
);

export const addonsPicturesRelations = pgTable.withRLS(
  'addons_pictures_relations',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'addons_pictures_relations_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    pictureId: bigint('picture_id', { mode: 'number' }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    addonId: bigint('addon_id', { mode: 'number' }),
    addonString: text('addon_string'),
  },
  (table) => [
    foreignKey({
      columns: [table.addonId],
      foreignColumns: [addons.id],
      name: 'addons_pictures_relations_addon_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    foreignKey({
      columns: [table.pictureId],
      foreignColumns: [pictures.id],
      name: 'addons_pictures_relations_picture_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
    index('addons_pictures_relations_addon_id_idx').on(table.addonId),
  ],
);

export const pictureLikes = pgTable.withRLS(
  'picture_likes',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'picture_likes_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    pictureId: bigint('picture_id', { mode: 'number' }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.pictureId],
      foreignColumns: [pictures.id],
      name: 'picture_likes_picture_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'picture_likes_user_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
    // Likers of a picture, and the cascade when a picture is deleted.
    index('picture_likes_picture_id_idx').on(table.pictureId),
    // One like per user, so the stored like count matches the likers.
    unique('uq_picture_like').on(table.userId, table.pictureId),
  ],
);

export const sessions = pgTable.withRLS(
  'sessions',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'sessions_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    // SHA-256 hex of the session token; the raw token lives only in the cookie.
    uuid: varchar({ length: 64 }).notNull(),
    ip: varchar().notNull(),
    platform: varchar().notNull(),
    until: timestamp({ withTimezone: true, mode: 'string' }).notNull(),
    location: text(),
    publicUuid: uuid('public_uuid').defaultRandom().notNull(),
    lastActive: timestamp('last_active', {
      withTimezone: true,
      mode: 'string',
    }).defaultNow(),
    // Last passkey or recovery code check, sensitive actions need a recent one
    verifiedAt: timestamp('verified_at', {
      withTimezone: true,
      mode: 'string',
    }),
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'sessions_user_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
    unique('sessions_public_uuid_key').on(table.publicUuid),
    // Looked up on every authenticated request.
    unique('sessions_uuid_key').on(table.uuid),
    // Scanned by the hourly cleanup of idle sessions.
    index('sessions_last_active_idx').on(table.lastActive),
  ],
);

export const developerTypeEnum = pgEnum('developer_type', [
  'company',
  'individual',
  // Open-source teams such as FlyByWire
  'community',
]);

// Individuals are natural persons, their name and links are personal data
// (covered in the privacy policy).
export const developers = pgTable.withRLS('developers', {
  // You can use { mode: "bigint" } if numbers are exceeding js number limitations
  id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
    name: 'developers_id_seq',
    startWith: 1,
    increment: 1,
    minValue: 1,
    cache: 1,
  }),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
    .defaultNow()
    .notNull(),
  // Full brand name, e.g. "PMDG Simulations"
  name: varchar().notNull(),
  // Name shown next to addon names, e.g. "PMDG". NULL shows the full name.
  shortName: text('short_name'),
  // Registered company name, e.g. "PMDG Simulations LLC"
  legalName: text('legal_name'),
  addedBy: text('added_by'),
  type: developerTypeEnum(),
});

export const developerNameKindEnum = pgEnum('developer_name_kind', [
  'brand',
  'legal',
]);

// Former and alternative names, for search and history.
export const developerNames = pgTable.withRLS(
  'developer_names',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'developer_names_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    developerId: bigint('developer_id', { mode: 'number' }).notNull(),
    kind: developerNameKindEnum().notNull(),
    name: text().notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.developerId],
      foreignColumns: [developers.id],
      name: 'developer_names_developer_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    unique('uq_developer_name').on(table.developerId, table.kind, table.name),
  ],
);

export const developerLinkKindEnum = pgEnum('developer_link_kind', [
  'website',
  'store',
  'social',
  'other',
]);

export const developerLinks = pgTable.withRLS(
  'developer_links',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'developer_links_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    developerId: bigint('developer_id', { mode: 'number' }).notNull(),
    kind: developerLinkKindEnum().notNull(),
    url: text().notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.developerId],
      foreignColumns: [developers.id],
      name: 'developer_links_developer_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    index('developer_links_developer_id_idx').on(table.developerId),
  ],
);

export const users = pgTable.withRLS(
  'users',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'users_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    username: varchar({ length: 255 }).notNull(),
    password: varchar().notNull(),
    email: varchar({ length: 255 }).notNull(),
    pfp: varchar(),
    banner: text().default('#1da4de').notNull(),
    quickBio: varchar('quick_bio').notNull(),
    bio: text().notNull(),
    newsletter: boolean(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    homeAirportId: bigint('home_airport_id', { mode: 'number' }),
    emailVerifyKey: text('email_verify_key'),
    passwordChangeKey: varchar('password_change_key'),
    passwordChangeAt: timestamp('password_change_at', {
      withTimezone: true,
      mode: 'string',
    }),
    bannerPreviewHash: text('banner_preview_hash'),
    pfpPreviewHash: text('pfp_preview_hash'),
    // Null means "derive from roles" (see selectUserUploadLimit) — only set
    // when an explicit per-user override is needed.
    submissionsLimit: smallint('submissions_limit'),
    lastModified: timestamp('last_modified', {
      withTimezone: true,
      mode: 'string',
    })
      .defaultNow()
      .notNull(),
    agree: boolean().default(false).notNull(),
    notificationOptions: jsonb('notification_options')
      .default({
        replies: 'all',
        comments: 'all',
        comment_likes: 'all',
        picture_likes: 'all',
        picture_highlighted: 'all',
        submission_accepted: 'all',
        submission_rejected: 'all',
        reports: 'all',
        sign_ins: 'email',
      })
      .notNull(),
    // SHA-256 hashes of the unused two-factor recovery codes, NULL while the
    // user has no passkey.
    recoveryCodes: text('recovery_codes').array(),
    rekognitionIgnore: boolean('rekognition_ignore').default(false).notNull(),
    sharing: boolean().default(true).notNull(),
    changelogViewed: boolean('changelog_viewed').default(false).notNull(),
    pfpStorageVersion: smallint('pfp_storage_version')
      .default(sql`'1'`)
      .notNull(),
    bannerStorageVersion: smallint('banner_storage_version')
      .default(sql`'1'`)
      .notNull(),
    pfpStatus: userImageStatusEnum('pfp_status').default('ready').notNull(),
    bannerStatus: userImageStatusEnum('banner_status')
      .default('ready')
      .notNull(),
    // Key an upload in flight will land under. The live image in pfp/banner is
    // kept until the lambda reports this key back, so a run that fails or is
    // superseded leaves the profile as it was.
    pfpPending: varchar('pfp_pending'),
    bannerPending: varchar('banner_pending'),
    acceptedPhotosCount: smallint('accepted_photos_count').default(0).notNull(),
    rejectedPhotosCount: smallint('rejected_photos_count').default(0).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.homeAirportId],
      foreignColumns: [airports.id],
      name: 'users_home_airport_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    unique('users_username_key').on(table.username),
    unique('users_email_key').on(table.email),
  ],
);

/*
 * Registration reduced to uppercase letters and digits, so D-AIMA, d aima and
 * DAIMA match. Queries must use this exact expression to hit the index on
 * pictures.aircraft_registration.
 */
export const normalizedRegistration = (value: SQLWrapper | string) =>
  sql`regexp_replace(upper(${value}), '[^A-Z0-9]', '', 'g')`;

export const pictures = pgTable.withRLS(
  'pictures',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'pictures_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    /*
     * When the picture entered the screening queue. Distinct from `created_at`,
     * which is when the draft was uploaded — a draft can sit around for months
     * before being submitted, and ordering the queue by `created_at` would give
     * it priority over pictures submitted long before it.
     */
    queuedAt: timestamp('queued_at', { withTimezone: true, mode: 'string' }),
    // When the final accept published the picture, feeds sort by it.
    acceptedAt: timestamp('accepted_at', {
      withTimezone: true,
      mode: 'string',
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    aspectRatio: text('aspect_ratio'),
    previewHash: text('preview_hash'),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    flightsimId: bigint('flightsim_id', { mode: 'number' }),
    category: pictureCategoryEnum('category'),
    subcategory: pictureSubcategoryEnum('subcategory'),
    callsign: varchar(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    locationAirportId: bigint('location_airport_id', { mode: 'number' }),
    locationString: varchar('location_string'),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    airlineId: bigint('airline_id', { mode: 'number' }),
    airlineString: text('airline_string'),
    // Addon of type 'aircraft'.
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    aircraftAddonId: bigint('aircraft_addon_id', { mode: 'number' }),
    aircraftString: text('aircraft_string'),
    aircraftRegistration: varchar('aircraft_registration', { length: 255 }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    departureAirportId: bigint('departure_airport_id', { mode: 'number' }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    arrivalAirportId: bigint('arrival_airport_id', { mode: 'number' }),
    flightTime: smallint('flight_time'),
    flightDistance: smallint('flight_distance'),
    flightNumber: varchar('flight_number'),
    image: varchar({ length: 255 }).notNull(),
    locationAirportIcao: text('location_airport_icao'),
    departureAirportIcao: text('departure_airport_icao'),
    arrivalAirportIcao: text('arrival_airport_icao'),
    status: pictureStatusEnum('status'),
    screeningMessage: text('screening_message'),
    description: text().default('').notNull(),
    lastModified: timestamp('last_modified', {
      withTimezone: true,
      mode: 'string',
    })
      .defaultNow()
      .notNull(),
    inappropriateDetected: boolean('inappropriate_detected'),
    previewUuid: uuid('preview_uuid').defaultRandom().notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    screeningResponsible: bigint('screening_responsible', { mode: 'number' }),
    // When `screening_responsible` pulled the picture, cleared with it.
    claimedAt: timestamp('claimed_at', { withTimezone: true, mode: 'string' }),
    accentColor: text('accent_color').default('1DA4DE').notNull(),
    discordQueueMessageId: numeric('discord_queue_message_id'),
    storageVersion: smallint('storage_version')
      .default(sql`'1'`)
      .notNull(),
    watermark: jsonb(),
    discordQueueThreadUrl: text('discord_queue_thread_url'),
    discordHighlightThreadUrl: text('discord_highlight_thread_url'),
    discordHighlightMessageId: numeric('discord_highlight_message_id'),
    license: text(),
    highlightStatus: highlightStatusEnum('highlight_status'),
    // Tonal histogram written by the image-process lambda: one count per 0-255
    // level for red, green, blue and Rec. 709 luminance. Null until processed.
    histogram: jsonb().$type<{
      red: number[];
      green: number[];
      blue: number[];
      luminance: number[];
    }>(),
    // Kept by the picture_likes_count trigger on picture_likes, see the
    // picture_like_count migration. Stored so lists can sort by it.
    likeCount: integer('like_count').default(0).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.aircraftAddonId],
      foreignColumns: [addons.id],
      name: 'pictures_aircraft_addon_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    index('pictures_aircraft_addon_id_idx').on(table.aircraftAddonId),
    index('pictures_aircraft_registration_normalized_idx').on(
      normalizedRegistration(table.aircraftRegistration),
    ),
    index('pictures_location_airport_id_idx').on(table.locationAirportId),
    index('pictures_departure_airport_id_idx').on(table.departureAirportId),
    index('pictures_arrival_airport_id_idx').on(table.arrivalAirportId),
    // Feed order, the acceptedAt key of allowedSorts in the web app. Btree
    // scans either way, so ascending lists use the same indexes.
    index('pictures_feed_idx')
      .on(sql`COALESCE(${table.acceptedAt}, ${table.createdAt})`, table.id)
      .where(sql`${table.status} = 'accepted'`),
    // Member feeds include the author's unpublished pictures, so not partial.
    index('pictures_user_feed_idx').on(
      table.userId,
      sql`COALESCE(${table.acceptedAt}, ${table.createdAt})`,
      table.id,
    ),
    index('pictures_airline_feed_idx')
      .on(
        table.airlineId,
        sql`COALESCE(${table.acceptedAt}, ${table.createdAt})`,
        table.id,
      )
      .where(sql`${table.status} = 'accepted'`),
    index('pictures_flightsim_feed_idx')
      .on(
        table.flightsimId,
        sql`COALESCE(${table.acceptedAt}, ${table.createdAt})`,
        table.id,
      )
      .where(sql`${table.status} = 'accepted'`),
    // Most liked order, the likes key of allowedSorts.
    index('pictures_likes_feed_idx')
      .on(table.likeCount, table.id)
      .where(sql`${table.status} = 'accepted'`),
    foreignKey({
      columns: [table.airlineId],
      foreignColumns: [airlines.id],
      name: 'pictures_airline_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    foreignKey({
      columns: [table.arrivalAirportId],
      foreignColumns: [airports.id],
      name: 'pictures_arrival_airport_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    foreignKey({
      columns: [table.departureAirportId],
      foreignColumns: [airports.id],
      name: 'pictures_departure_airport_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    foreignKey({
      columns: [table.flightsimId],
      foreignColumns: [flightsims.id],
      name: 'pictures_flightsim_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    foreignKey({
      columns: [table.locationAirportId],
      foreignColumns: [airports.id],
      name: 'pictures_location_airport_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
    foreignKey({
      columns: [table.screeningResponsible],
      foreignColumns: [users.id],
      name: 'pictures_screening_responsible_fkey',
    })
      .onUpdate('restrict')
      .onDelete('set null'),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'pictures_user_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
  ],
);

export const pictureScreenings = pgTable.withRLS(
  'picture_screenings',
  {
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'picture_screenings_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    // Null once the picture is deleted, the row stays for screener statistics
    pictureId: bigint('picture_id', { mode: 'number' }),
    screenerId: bigint('screener_id', { mode: 'number' }),
    action: screenerActionEnum().notNull(),
    reasons: text().array(),
    // Free-text rejection reason written by this screener, shown to the author
    // once the picture is rejected. `note` stays staff-only.
    customReason: text('custom_reason'),
    note: text().default('').notNull(),
    final: boolean().notNull(),
    /*
     * Set by an admin resolving an escalation who judged this screener's
     * rejection grounds wrong. When true, a later final rejection leaves this
     * row's reasons out of what the author is shown — see rejectSubmission.
     */
    reasonsIgnored: boolean('reasons_ignored').default(false).notNull(),
    /*
     * When the screener pulled the picture this row decides on, copied from
     * `pictures.claimed_at`. Null for actions taken without a claim, such as
     * forced decisions, and for rows from before it was recorded.
     */
    claimedAt: timestamp('claimed_at', { withTimezone: true, mode: 'string' }),
  },
  (table) => [
    index('picture_screenings_picture_id_idx').on(table.pictureId),
    // Screener activity statistics are read by date range
    index('picture_screenings_created_at_idx').on(table.createdAt),
    foreignKey({
      columns: [table.pictureId],
      foreignColumns: [pictures.id],
      name: 'picture_screenings_picture_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('set null'),
    foreignKey({
      columns: [table.screenerId],
      foreignColumns: [users.id],
      name: 'picture_screenings_screener_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('set null'),
  ],
);

export const flightsims = pgTable.withRLS(
  'flightsims',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'flightsims_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    shortName: varchar('short_name', { length: 255 }).notNull(),
    name: varchar({ length: 255 }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    developerId: bigint('developer_id', { mode: 'number' }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.developerId],
      foreignColumns: [developers.id],
      name: 'flightsims_developer_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
  ],
);

export const comments = pgTable.withRLS(
  'comments',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'comments_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    pictureId: bigint('picture_id', { mode: 'number' }).notNull(),
    isReply: boolean('is_reply').notNull(),
    content: text().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }),
    isDeleted: boolean('is_deleted').notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    replyTo: bigint('reply_to', { mode: 'number' }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    originalReplyTo: bigint('original_reply_to', { mode: 'number' }),
  },
  (table) => [
    foreignKey({
      columns: [table.originalReplyTo],
      foreignColumns: [table.id],
      name: 'comments_original_reply_to_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.pictureId],
      foreignColumns: [pictures.id],
      name: 'comments_picture_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.replyTo],
      foreignColumns: [table.id],
      name: 'comments_reply_to_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'comments_user_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
  ],
);

export const commentLikes = pgTable.withRLS(
  'comment_likes',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'comment_likes_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    commentId: bigint('comment_id', { mode: 'number' }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.commentId],
      foreignColumns: [comments.id],
      name: 'comment_likes_comment_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'comment_likes_user_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
  ],
);

// Reference data from FAA Order JO 7360.1 (Aircraft Type Designators), see
// scripts/05-aircraft-types-parse.ts. Enum values follow the order's codes.
export const aircraftClassEnum = pgEnum('aircraft_class', [
  'fixed_wing',
  'gyroplane',
  'helicopter',
  'powered_lift',
]);

export const fixedWingTypeEnum = pgEnum('fixed_wing_type', [
  'landplane',
  'amphibian',
  'seaplane',
]);

export const engineTypeEnum = pgEnum('engine_type', [
  'electric',
  'jet',
  'piston',
  'rocket',
  'turboprop',
]);

export const faaWeightClassEnum = pgEnum('faa_weight_class', [
  'super',
  'heavy',
  'large',
  'small',
]);

export const wakeTurbulenceCategoryEnum = pgEnum('wake_turbulence_category', [
  'super',
  'heavy',
  'medium',
  'light',
]);

// Manufacturers as named in the FAA order (Appendix D), see
// scripts/06-aircraft-types-upsert.ts.
export const aircraftManufacturers = pgTable.withRLS(
  'aircraft_manufacturers',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'aircraft_manufacturer_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    // FAA common name, e.g. "FAIRCHILD (1)"
    name: text().notNull(),
  },
  (table) => [unique('uq_aircraft_manufacturer_name').on(table.name)],
);

// Full company names behind a manufacturer common name.
export const aircraftManufacturerNames = pgTable.withRLS(
  'aircraft_manufacturer_names',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'aircraft_manufacturer_names_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    aircraftManufacturerId: bigint('aircraft_manufacturer_id', {
      mode: 'number',
    }).notNull(),
    name: text().notNull(),
    // As written in the order, may list several countries ("France/Italy")
    country: text(),
  },
  (table) => [
    foreignKey({
      columns: [table.aircraftManufacturerId],
      foreignColumns: [aircraftManufacturers.id],
      name: 'aircraft_manufacturer_names_aircraft_manufacturer_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    unique('uq_aircraft_manufacturer_full_name').on(
      table.aircraftManufacturerId,
      table.name,
    ),
  ],
);

// ICAO aircraft type designators approved for the NAS (FAA Order Appendix A).
// Special designators (BALL, GLID, ZZZZ, etc.) have no class, engine or WTC.
export const aircraftTypes = pgTable.withRLS(
  'aircraft_types',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'aircraft_types_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    // Set when a later order revision no longer lists the designator. Rows are
    // kept since sim aircraft may still reference them.
    withdrawnAt: timestamp('withdrawn_at', {
      withTimezone: true,
      mode: 'string',
    }),
    designator: varchar({ length: 4 }).notNull(),
    // Asterisk in the order
    singlePilotMilitaryJet: boolean('single_pilot_military_jet')
      .default(false)
      .notNull(),
    class: aircraftClassEnum(),
    fixedWingType: fixedWingTypeEnum('fixed_wing_type'),
    engineCount: smallint('engine_count'),
    // Two engines driving a single propeller ("C" in the order)
    enginesCoupled: boolean('engines_coupled').default(false).notNull(),
    engineType: engineTypeEnum('engine_type'),
    // Not yet assigned for some recently added types
    weightClass: faaWeightClassEnum('weight_class'),
    // 12,500-41,000 pounds ("+" in the order)
    weightClassPlus: boolean('weight_class_plus').default(false).notNull(),
    // Two values when variants fall into different categories
    wtc: wakeTurbulenceCategoryEnum().array().default([]).notNull(),
    // Consolidated Wake Turbulence category, A-I
    cwt: varchar({ length: 1 }),
    // Same Runway Separation category, 1-3 (I-III in the order)
    srs: smallint(),
    // LAHSO group, 1-10
    lahso: smallint(),
  },
  (table) => [unique('uq_aircraft_type_designator').on(table.designator)],
);

// Manufacturer and model names sharing a designator. One type can be built
// under several manufacturers (license builds, renamed companies).
export const aircraftTypeModels = pgTable.withRLS(
  'aircraft_type_models',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'aircraft_type_models_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    aircraftTypeId: bigint('aircraft_type_id', { mode: 'number' }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    aircraftManufacturerId: bigint('aircraft_manufacturer_id', {
      mode: 'number',
    }).notNull(),
    model: text().notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.aircraftTypeId],
      foreignColumns: [aircraftTypes.id],
      name: 'aircraft_type_models_aircraft_type_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.aircraftManufacturerId],
      foreignColumns: [aircraftManufacturers.id],
      name: 'aircraft_type_models_aircraft_manufacturer_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('restrict'),
    unique('uq_aircraft_type_model').on(
      table.aircraftTypeId,
      table.aircraftManufacturerId,
      table.model,
    ),
    index('aircraft_type_models_aircraft_manufacturer_id_idx').on(
      table.aircraftManufacturerId,
    ),
  ],
);

export const addonsAirportsRelations = pgTable.withRLS(
  'addons_airports_relations',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'addons_airports_relations_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    addonId: bigint('addon_id', { mode: 'number' }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    airportId: bigint('airport_id', { mode: 'number' }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.addonId],
      foreignColumns: [addons.id],
      name: 'addons_airports_relations_addon_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.airportId],
      foreignColumns: [airports.id],
      name: 'addons_airports_relations_airport_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
  ],
);

export const blogPostCategoriesRelations = pgTable.withRLS(
  'blog_post_categories_relations',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'blog_post_categories_relations_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    postId: bigint('post_id', { mode: 'number' }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    categoryId: bigint('category_id', { mode: 'number' }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.categoryId],
      foreignColumns: [blogPostCategories.id],
      name: 'blog_post_categories_relations_category_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.postId],
      foreignColumns: [blogPosts.id],
      name: 'blog_post_categories_relations_post_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
  ],
);

export const airports = pgTable.withRLS(
  'airports',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'airports_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    name: text().notNull(),
    ident: text().notNull(),
    // OurAirports type (small_airport, heliport, ...) plus "carrier" for DCS naval ops
    type: text(),
    latitudeDeg: doublePrecision('latitude_deg').notNull(),
    longitudeDeg: doublePrecision('longitude_deg').notNull(),
    elevationFt: numeric('elevation_ft'),
    continent: text(),
    isoCountry: text('iso_country'),
    isoRegion: text('iso_region'),
    municipality: text(),
    scheduledService: boolean('scheduled_service'),
    gpsCode: text('gps_code'),
    iataCode: text('iata_code'),
    localCode: text('local_code'),
    homeLink: text('home_link'),
    wikipediaLink: text('wikipedia_link'),
    keywords: text(),
  },
  // ICAO code lookups, e.g. airport pictures in the public API
  (table) => [index('airports_gps_code_idx').on(table.gpsCode)],
);

export const blogPosts = pgTable.withRLS(
  'blog_posts',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'blog_posts_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    uuid: uuid().defaultRandom().notNull(),
    slug: text().notNull(),
    title: text().notNull(),
    summary: text().notNull(),
    content: text().notNull(),
    imageUrl: text('image_url').notNull(),
    visibility: text().default('link').notNull(),
    keywords: text().notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'blog_posts_user_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
    unique('blog_posts_uuid_key').on(table.uuid),
    unique('blog_posts_slug_key').on(table.slug),
  ],
);

export const highlightVoteEnum = pgEnum('highlight_vote', ['for', 'against']);

export const highlightVotes = pgTable.withRLS(
  'highlight_votes',
  {
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'highlight_votes_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    pictureId: bigint('picture_id', { mode: 'number' }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    vote: highlightVoteEnum().notNull(),
    message: text(),
  },
  (table) => [
    foreignKey({
      columns: [table.pictureId],
      foreignColumns: [pictures.id],
      name: 'highlight_votes_picture_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'highlight_votes_user_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    unique('highlight_votes_picture_id_user_id_key').on(
      table.pictureId,
      table.userId,
    ),
  ],
);

export const blogPostCategories = pgTable.withRLS(
  'blog_post_categories',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'blog_post_categories_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    displayName: text('display_name').notNull(),
    name: text().notNull(),
  },
  (table) => [unique('blog_post_categories_name_key').on(table.name)],
);

export const securityEvents = pgTable.withRLS(
  'security_events',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'security_events_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    userId: bigint('user_id', { mode: 'number' }),
    ip: text().notNull(),
    location: text().notNull(),
    type: text().notNull(),
    platform: text(),
    identifierHash: text('identifier_hash'),
    successful: boolean().notNull(),
    resultCode: text('result_code').notNull(),
    supportUuid: uuid('support_uuid'),
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'security_events_user_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    /*
     * The rate limiter counts recent failures bucketed by ip, identifier or
     * user, so each bucket is indexed together with the time window it is
     * always filtered on.
     */
    index('security_events_ip_created_at_idx').on(table.ip, table.createdAt),
    index('security_events_identifier_hash_created_at_idx').on(
      table.identifierHash,
      table.createdAt,
    ),
    index('security_events_user_id_created_at_idx').on(
      table.userId,
      table.createdAt,
    ),
  ],
);

export const gdprExportRequests = pgTable.withRLS(
  'gdpr_export_requests',
  {
    id: uuid().defaultRandom().primaryKey(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    triggeredBy: bigint('triggered_by', { mode: 'number' }).notNull(),
    completedAt: timestamp('completed_at', {
      withTimezone: true,
      mode: 'string',
    }),
    openedAt: timestamp('opened_at', { withTimezone: true, mode: 'string' }),
    downloadedAt: timestamp('downloaded_at', {
      withTimezone: true,
      mode: 'string',
    }),
    expiresAt: timestamp('expires_at', {
      withTimezone: true,
      mode: 'string',
    }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'gdpr_export_requests_user_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.triggeredBy],
      foreignColumns: [users.id],
      name: 'gdpr_export_requests_triggered_by_fkey',
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
  ],
);

export const auditLog = pgTable.withRLS(
  'audit_log',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'audit_log_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // null when the action was performed by the platform itself (lambda
    // callbacks, automated screening) rather than by a signed-in user
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    actorId: bigint('actor_id', { mode: 'number' }),
    action: text().notNull(),
    targetType: text('target_type').notNull(),
    // text rather than bigint so uuid-keyed targets fit the same column
    targetId: text('target_id'),
    metadata: jsonb().$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.actorId],
      foreignColumns: [users.id],
      name: 'audit_log_actor_id_fkey',
    })
      .onUpdate('cascade')
      // the trail has to outlive the account it describes
      .onDelete('set null'),
    index('audit_log_created_at_idx').on(table.createdAt.desc()),
    index('audit_log_actor_id_idx').on(table.actorId),
    index('audit_log_action_idx').on(table.action),
    index('audit_log_target_idx').on(table.targetType, table.targetId),
  ],
);

/*
 * Roles a user holds. Additive and independent — a user can hold any
 * combination, and holding one never implies another (an admin who also
 * screens needs both rows). Supersedes users.status, so 'banned' lives here
 * too and is checked before every other role.
 */
export const userRoles = pgTable.withRLS(
  'user_roles',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'user_roles_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    role: userRoleEnum().notNull(),
    grantedAt: timestamp('granted_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    // null when the role was granted by the platform itself (email
    // verification) rather than by a signed-in user
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    grantedBy: bigint('granted_by', { mode: 'number' }),
    // Admin-only override: hides the badge this role would otherwise grant,
    // without affecting the role itself or any other role's badge.
    badgeHidden: boolean('badge_hidden').default(false).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'user_roles_user_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.grantedBy],
      foreignColumns: [users.id],
      name: 'user_roles_granted_by_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
    unique('uq_user_role').on(table.userId, table.role),
    index('user_roles_user_id_idx').on(table.userId),
    index('user_roles_role_idx').on(table.role),
  ],
);

export const userConnections = pgTable.withRLS(
  'user_connections',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'user_connections_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    // Text, Google account IDs exceed the bigint range.
    providerUserId: text('provider_user_id'),
    username: text(),
    provider: text().notNull(),
    // The Patreon *member* id (distinct from provider_user_id, the Patreon user
    // id), used to resolve incoming webhooks to a local account without an API
    // round trip. Only set for the 'patreon' provider.
    providerMemberId: text('provider_member_id'),
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'user_connections_user_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    unique('uq_user_provider').on(table.userId, table.provider),
    unique('uq_provider_user').on(table.providerUserId, table.provider),
    unique('uq_provider_member').on(table.providerMemberId, table.provider),
  ],
);

// Passkeys asked for as the second factor after a password or Google sign-in.
export const userPasskeys = pgTable.withRLS(
  'user_passkeys',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'user_passkeys_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    name: text().notNull(),
    // Base64url WebAuthn credential ID and COSE public key
    credentialId: text('credential_id').notNull(),
    publicKey: text('public_key').notNull(),
    // Signature counter, 0 for authenticators that do not count
    counter: bigint({ mode: 'number' }).default(0).notNull(),
    transports: text().array(),
    lastUsedAt: timestamp('last_used_at', {
      withTimezone: true,
      mode: 'string',
    }),
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'user_passkeys_user_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    unique('user_passkeys_credential_id_key').on(table.credentialId),
    index('user_passkeys_user_id_idx').on(table.userId),
  ],
);

export const authChallengeKindEnum = pgEnum('auth_challenge_kind', [
  // Password or Google sign-in waiting for a passkey or recovery code
  'two_factor',
  // Google account waiting for the user to confirm the new account
  'google_sign_up',
  'passkey_registration',
  // Signed-in user confirming it is them before a sensitive action
  'identity_check',
]);

/*
 * Auth steps spanning several requests. The browser holds the raw token in a
 * cookie named after the kind, rows expire after 10 minutes and are purged by
 * the maintenance lambda.
 */
export const authChallenges = pgTable.withRLS(
  'auth_challenges',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'auth_challenges_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    expiresAt: timestamp('expires_at', {
      withTimezone: true,
      mode: 'string',
    }).notNull(),
    kind: authChallengeKindEnum().notNull(),
    // SHA-256 hex of the cookie token
    tokenHash: varchar('token_hash', { length: 64 }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    userId: bigint('user_id', { mode: 'number' }),
    // WebAuthn challenge of the latest options request, cleared when used
    webauthnChallenge: text('webauthn_challenge'),
    // Kind-specific state, see AuthChallengeData in the web app
    data: jsonb(),
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'auth_challenges_user_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    unique('auth_challenges_token_hash_key').on(table.tokenHash),
    index('auth_challenges_expires_at_idx').on(table.expiresAt),
  ],
);

/*
 * Reports cover guidelines violations, edit requests, deletion requests and
 * rejection appeals. The UI splits them into "Report" and "Request a change",
 * the table does not.
 */
export const reportKindEnum = pgEnum('report_kind', [
  'guidelines_violation',
  'edit_request',
  'deletion_request',
  'rejection_appeal',
]);

export const reportTargetTypeEnum = pgEnum('report_target_type', [
  'picture',
  'comment',
  'user',
  'addon',
  'airline',
  'developer',
]);

export const reportStatusEnum = pgEnum('report_status', [
  'open',
  'resolved',
  'dismissed',
]);

/*
 * One nullable column per target type keeps the foreign keys real. A deleted
 * target nulls its column instead of removing the report, so handled reports
 * outlive what they were about (approved deletion requests delete theirs).
 */
export const reports = pgTable.withRLS(
  'reports',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'reports_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    reporterId: bigint('reporter_id', { mode: 'number' }).notNull(),
    kind: reportKindEnum().notNull(),
    targetType: reportTargetTypeEnum('target_type').notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    pictureId: bigint('picture_id', { mode: 'number' }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    commentId: bigint('comment_id', { mode: 'number' }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    userId: bigint('user_id', { mode: 'number' }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    addonId: bigint('addon_id', { mode: 'number' }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    airlineId: bigint('airline_id', { mode: 'number' }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    developerId: bigint('developer_id', { mode: 'number' }),
    message: text().notNull(),
    status: reportStatusEnum().default('open').notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    resolvedBy: bigint('resolved_by', { mode: 'number' }),
    resolvedAt: timestamp('resolved_at', {
      withTimezone: true,
      mode: 'string',
    }),
    // Sent to the reporter with the resolution notification
    resolutionNote: text('resolution_note'),
  },
  (table) => [
    foreignKey({
      columns: [table.reporterId],
      foreignColumns: [users.id],
      name: 'reports_reporter_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.pictureId],
      foreignColumns: [pictures.id],
      name: 'reports_picture_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
    foreignKey({
      columns: [table.commentId],
      foreignColumns: [comments.id],
      name: 'reports_comment_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'reports_user_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
    foreignKey({
      columns: [table.addonId],
      foreignColumns: [addons.id],
      name: 'reports_addon_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
    foreignKey({
      columns: [table.airlineId],
      foreignColumns: [airlines.id],
      name: 'reports_airline_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
    foreignKey({
      columns: [table.developerId],
      foreignColumns: [developers.id],
      name: 'reports_developer_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
    foreignKey({
      columns: [table.resolvedBy],
      foreignColumns: [users.id],
      name: 'reports_resolved_by_fkey',
    })
      .onUpdate('cascade')
      .onDelete('set null'),
    // Only the column of target_type may hold a value, and it may be null
    // once the target is deleted. Developers are told by the other types, so
    // the new enum value is not used in the transaction that adds it.
    check(
      'reports_target_matches_type',
      sql`(${table.pictureId} IS NULL OR ${table.targetType} = 'picture')
        AND (${table.commentId} IS NULL OR ${table.targetType} = 'comment')
        AND (${table.userId} IS NULL OR ${table.targetType} = 'user')
        AND (${table.addonId} IS NULL OR ${table.targetType} = 'addon')
        AND (${table.airlineId} IS NULL OR ${table.targetType} = 'airline')
        AND (${table.developerId} IS NULL OR ${table.targetType} NOT IN ('picture', 'comment', 'user', 'addon', 'airline'))`,
    ),
    check(
      'reports_kind_allowed_for_target',
      // Lists the kinds allowed off pictures rather than the picture-only ones,
      // and the targets without edit requests, so a new enum value is not used
      // in the transaction that adds it
      sql`(${table.kind} <> 'edit_request' OR ${table.targetType} NOT IN ('comment', 'user'))
        AND (${table.targetType} = 'picture' OR ${table.kind} IN ('guidelines_violation', 'edit_request'))`,
    ),
    check(
      'reports_resolved_at_matches_status',
      sql`(${table.status} = 'open') = (${table.resolvedAt} IS NULL)`,
    ),
    // One open report per reporter, kind and target
    uniqueIndex('uq_reports_open_per_target')
      .on(
        table.reporterId,
        table.kind,
        table.targetType,
        sql`coalesce(${table.pictureId}, ${table.commentId}, ${table.userId}, ${table.addonId}, ${table.airlineId}, ${table.developerId})`,
      )
      .where(sql`${table.status} = 'open'`),
    index('reports_status_created_at_idx').on(
      table.status,
      table.createdAt.desc(),
    ),
    index('reports_reporter_id_idx').on(table.reporterId),
  ],
);
