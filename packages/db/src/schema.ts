import {
  pgTable,
  foreignKey,
  bigint,
  timestamp,
  text,
  smallint,
  varchar,
  unique,
  uuid,
  boolean,
  jsonb,
  numeric,
  doublePrecision,
  pgEnum,
  index,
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
]);

export const highlightStatusEnum = pgEnum('highlight_status', [
  'highlighted',
  'submitted',
  'declined',
]);

export const pictureStatusEnum = pgEnum('picture_status', [
  'processing',
  'draft',
  'queued',
  'escalated',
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
  'cockpit',
  'passenger_cabin',
  'cargo_hold',
  'wing_view',
  'engine',
  'landing_gear',
  'winglet',
  'nose',
  'wing_control_surfaces',
  'livery_detail',
  'weapon_bay',
  'other_exterior',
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
  'ground_operations',
  'landscape',
  'cityscape',
  'weather',
  'sunset_sunrise',
  'moonshot',
  'other_environment',
]);

import { sql } from 'drizzle-orm';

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

export const aircraftFlightsimsRelations = pgTable.withRLS(
  'aircraft_flightsims_relations',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'aircraft_flightsims_relations_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    flightsimId: bigint('flightsim_id', { mode: 'number' }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    aircraftId: bigint('aircraft_id', { mode: 'number' }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.aircraftId],
      foreignColumns: [aircraft.id],
      name: 'aircraft_flightsims_relations_aircraft_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.flightsimId],
      foreignColumns: [flightsims.id],
      name: 'aircraft_flightsims_relations_flightsim_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
  ],
);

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
  },
  (table) => [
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

export const airlines = pgTable.withRLS('airlines', {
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
  icao: varchar({ length: 255 }).notNull(),
  iata: varchar({ length: 255 }).notNull(),
  callsign: varchar().notNull(),
  name: varchar({ length: 255 }).notNull(),
  addedBy: text('added_by'),
});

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
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    developerId: bigint('developer_id', { mode: 'number' }).notNull(),
    addedBy: text('added_by'),
  },
  (table) => [
    foreignKey({
      columns: [table.developerId],
      foreignColumns: [developers.id],
      name: 'addons_developer_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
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
  name: varchar().notNull(),
  addedBy: text('added_by'),
});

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
    // Replaced by user_roles. Retained only so older versions still running
    // against this database keep working; new code neither reads nor writes
    // it.
    status: varchar().default('unverified').notNull(),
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
    submissionsLimit: smallint('submissions_limit')
      .default(sql`'5'`)
      .notNull(),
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
      })
      .notNull(),
    rekognitionIgnore: boolean('rekognition_ignore').default(false).notNull(),
    sharing: boolean().default(true).notNull(),
    changelogViewed: boolean('changelog_viewed').default(false).notNull(),
    pfpStorageVersion: smallint('pfp_storage_version')
      .default(sql`'1'`)
      .notNull(),
    bannerStorageVersion: smallint('banner_storage_version')
      .default(sql`'1'`)
      .notNull(),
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
    locationPrefix: varchar('location_prefix'),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    airlineId: bigint('airline_id', { mode: 'number' }),
    airlineString: text('airline_string'),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    aircraftId: bigint('aircraft_id', { mode: 'number' }),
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
    /*
     * Staff member currently holding this picture in the categorization
     * backfill tool. Temporary: pictures uploaded before categories existed
     * have no category/subcategory, and this column goes away with the tool
     * once the backlog is empty.
     */
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    categorizationResponsible: bigint('categorization_responsible', {
      mode: 'number',
    }),
    allowAppeals: boolean('allow_appeals').default(false).notNull(),
    notes: text().default('').notNull(),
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
  },
  (table) => [
    foreignKey({
      columns: [table.aircraftId],
      foreignColumns: [aircraft.id],
      name: 'pictures_aircraft_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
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
      columns: [table.categorizationResponsible],
      foreignColumns: [users.id],
      name: 'pictures_categorization_responsible_fkey',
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
    pictureId: bigint('picture_id', { mode: 'number' }).notNull(),
    screenerId: bigint('screener_id', { mode: 'number' }),
    action: screenerActionEnum().notNull(),
    reasons: text().array(),
    note: text().default('').notNull(),
    final: boolean().notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.pictureId],
      foreignColumns: [pictures.id],
      name: 'picture_screenings_picture_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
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

export const aircraftManufacturers = pgTable.withRLS('aircraft_manufacturers', {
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
  name: text().notNull(),
});

export const aircraft = pgTable.withRLS(
  'aircraft',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'aircraft_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    name: varchar({ length: 255 }).notNull(),
    code: varchar({ length: 255 }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    developerId: bigint('developer_id', { mode: 'number' }).notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    aircraftManufacturerId: bigint('aircraft_manufacturer_id', {
      mode: 'number',
    }),
    addedBy: text('added_by'),
  },
  (table) => [
    foreignKey({
      columns: [table.developerId],
      foreignColumns: [developers.id],
      name: 'aircraft_developer_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('restrict'),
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

export const airports = pgTable.withRLS('airports', {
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
});

export const highlightWeekAssignments = pgTable.withRLS(
  'highlight_week_assignments',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'highlight_week_assignments_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    year: smallint().notNull(),
    weekNumber: smallint('week_number').notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    userId: bigint('user_id', { mode: 'number' }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'highlight_week_assignments_user_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
  ],
);

export const loginAttempts = pgTable.withRLS(
  'login_attempts',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'login_attempts_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    ip: text().notNull(),
    location: text().notNull(),
    platform: text().notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    userId: bigint('user_id', { mode: 'number' }).notNull(),
    successful: boolean().notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'login_attempts_user_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
  ],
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

export const highlightedPictures = pgTable.withRLS(
  'highlighted_pictures',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'highlighted_pictures_id_seq',
      startWith: 1,
      increment: 1,
      minValue: 1,
      cache: 1,
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' })
      .defaultNow()
      .notNull(),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    pictureId: bigint('picture_id', { mode: 'number' }),
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    highlightedBy: bigint('highlighted_by', { mode: 'number' }),
  },
  (table) => [
    foreignKey({
      columns: [table.highlightedBy],
      foreignColumns: [users.id],
      name: 'highlighted_pictures_highlighted_by_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    foreignKey({
      columns: [table.pictureId],
      foreignColumns: [pictures.id],
      name: 'highlighted_pictures_picture_id_fkey',
    })
      .onUpdate('cascade')
      .onDelete('cascade'),
    unique('highlighted_pictures_picture_id_key').on(table.pictureId),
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

export const uploadLog = pgTable.withRLS(
  'upload_log',
  {
    // You can use { mode: "bigint" } if numbers are exceeding js number limitations
    id: bigint({ mode: 'number' }).primaryKey().generatedByDefaultAsIdentity({
      name: 'upload_logs_id_seq',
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
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [users.id],
      name: 'upload_log_user_id_fkey',
    })
      .onUpdate('restrict')
      .onDelete('cascade'),
  ],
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
    providerUserId: bigint('provider_user_id', { mode: 'string' }),
    username: text(),
    provider: text().notNull(),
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
  ],
);
