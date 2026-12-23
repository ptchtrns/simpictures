import type { PgTable } from 'drizzle-orm/pg-core';
import type * as schema from '@simpictures/db';
import type { AuditMetadata } from '@simpictures/shared';

/*
 * Every table in the schema declares whether it is exported, and every
 * exported table declares a verdict for every column: true = included in the
 * export, false = excluded. `satisfies` makes this exhaustive: a new table or
 * column fails the typecheck until it is classified here, so nothing can leak
 * into or silently vanish from exports. The typecheck runs before
 * `pnpm db:generate` and in CI.
 *
 * Exclusion rationale (GDPR Art. 15 does not cover these, or Art. 15(4)
 * protects the rights of others): credentials and secrets (password hashes,
 * verification/reset keys, session tokens), internal staff-authored notes,
 * identities of other users, and derived internals users never see.
 */
type SchemaTables = {
  [
    K in keyof typeof schema as (typeof schema)[K] extends PgTable ? K : never
  ]: (typeof schema)[K];
};

interface TableExport<T extends { $inferSelect: unknown }> {
  /** File name in the archive, defaults to the table's export name. */
  file?: string;
  /** Column holding the subject's user ID, null needs an entry in customQueries. */
  subject: keyof T['$inferSelect'] | null;
  columns: Record<keyof T['$inferSelect'], boolean>;
}

export const exportPlan = {
  users: {
    file: 'user',
    subject: 'id',
    columns: {
      id: true,
      createdAt: true,
      username: true,
      password: false,
      email: true,
      pfp: true,
      banner: true,
      quickBio: true,
      bio: true,
      newsletter: true,
      homeAirportId: true,
      emailVerifyKey: false,
      passwordChangeKey: false,
      passwordChangeAt: false,
      bannerPreviewHash: false,
      pfpPreviewHash: false,
      submissionsLimit: true,
      lastModified: true,
      agree: true,
      notificationOptions: true,
      // hashes of two-factor recovery codes, credentials
      recoveryCodes: false,
      rekognitionIgnore: false,
      sharing: true,
      changelogViewed: true,
      pfpStorageVersion: false,
      bannerStorageVersion: false,
      pfpStatus: false,
      bannerStatus: false,
      pfpPending: false,
      bannerPending: false,
      acceptedPhotosCount: true,
      rejectedPhotosCount: true,
    },
  },
  pictures: {
    subject: 'userId',
    columns: {
      id: true,
      createdAt: true,
      queuedAt: true,
      acceptedAt: true,
      userId: false,
      aspectRatio: true,
      previewHash: false,
      flightsimId: true,
      category: true,
      subcategory: true,
      callsign: true,
      locationAirportId: true,
      locationString: true,
      airlineId: true,
      airlineString: true,
      aircraftAddonId: true,
      aircraftString: true,
      aircraftRegistration: true,
      departureAirportId: true,
      arrivalAirportId: true,
      flightTime: true,
      flightDistance: true,
      flightNumber: true,
      image: true,
      locationAirportIcao: true,
      departureAirportIcao: true,
      arrivalAirportIcao: true,
      status: true,
      screeningMessage: true,
      description: true,
      lastModified: true,
      inappropriateDetected: false,
      previewUuid: false,
      screeningResponsible: false,
      claimedAt: false,
      accentColor: false,
      discordQueueMessageId: false,
      storageVersion: false,
      watermark: true,
      discordQueueThreadUrl: false,
      discordHighlightThreadUrl: false,
      discordHighlightMessageId: false,
      license: true,
      highlightStatus: true,
      likeCount: true,
      // derived tonal data computed by the image-process lambda, adds nothing
      // beyond the exported picture image
      histogram: false,
    },
  },
  comments: {
    subject: 'userId',
    columns: {
      id: true,
      createdAt: true,
      userId: false,
      pictureId: true,
      isReply: true,
      content: true,
      updatedAt: true,
      isDeleted: true,
      replyTo: true,
      originalReplyTo: true,
    },
  },
  pictureLikes: {
    subject: 'userId',
    columns: {
      id: true,
      createdAt: true,
      userId: false,
      pictureId: true,
    },
  },
  commentLikes: {
    subject: 'userId',
    columns: {
      id: true,
      createdAt: true,
      userId: false,
      commentId: true,
    },
  },
  notifications: {
    subject: 'userId',
    columns: {
      id: true,
      createdAt: true,
      userId: false,
      link: true,
      content: true,
      codename: true,
      image: true,
      seen: true,
      instance: true,
    },
  },
  sessions: {
    subject: 'userId',
    columns: {
      id: true,
      userId: false,
      uuid: false,
      ip: true,
      platform: true,
      until: true,
      location: true,
      publicUuid: false,
      lastActive: true,
      verifiedAt: true,
    },
  },
  securityEvents: {
    subject: 'userId',
    columns: {
      id: true,
      createdAt: true,
      userId: false,
      ip: true,
      location: true,
      type: true,
      platform: true,
      identifierHash: true,
      successful: true,
      resultCode: true,
      supportUuid: true,
    },
  },
  userConnections: {
    subject: 'userId',
    columns: {
      id: true,
      createdAt: true,
      userId: false,
      providerUserId: true,
      username: true,
      provider: true,
      // the subject's own Patreon member id
      providerMemberId: true,
    },
  },
  // public key and credential ID identify the authenticator, credentials
  userPasskeys: {
    subject: 'userId',
    columns: {
      id: true,
      createdAt: true,
      userId: false,
      name: true,
      credentialId: false,
      publicKey: false,
      counter: false,
      transports: true,
      lastUsedAt: true,
    },
  },
  // granted_by names the staff member who granted the role, Art. 15(4)
  userRoles: {
    subject: 'userId',
    columns: {
      id: true,
      userId: false,
      role: true,
      grantedAt: true,
      grantedBy: false,
      // internal admin-only badge override, never surfaced to the user
      badgeHidden: false,
    },
  },
  blogPosts: {
    subject: 'userId',
    columns: {
      id: true,
      createdAt: true,
      userId: false,
      uuid: true,
      slug: true,
      title: true,
      summary: true,
      content: true,
      imageUrl: true,
      visibility: true,
      keywords: true,
    },
  },
  highlightVotes: {
    subject: 'userId',
    columns: {
      id: true,
      createdAt: true,
      pictureId: true,
      userId: false,
      vote: true,
      message: true,
    },
  },
  /*
   * Reports the subject filed. resolved_by names the admin who handled it,
   * Art. 15(4). The resolution note is kept, it was sent to the subject.
   */
  reports: {
    subject: 'reporterId',
    columns: {
      id: true,
      createdAt: true,
      reporterId: false,
      kind: true,
      targetType: true,
      pictureId: true,
      commentId: true,
      userId: true,
      addonId: true,
      airlineId: true,
      developerId: true,
      message: true,
      status: true,
      resolvedBy: false,
      resolvedAt: true,
      resolutionNote: true,
    },
  },
  // Screening decisions the subject made. What authors get to see of them is
  // already in pictures.screeningMessage.
  pictureScreenings: {
    subject: 'screenerId',
    columns: {
      id: true,
      createdAt: true,
      pictureId: true,
      screenerId: false,
      action: true,
      reasons: true,
      customReason: true,
      // staff-only, can name other users
      note: false,
      final: true,
      // shown to screeners on their own activity page
      reasonsIgnored: true,
      claimedAt: true,
    },
  },
  gdprExportRequests: {
    subject: 'userId',
    columns: {
      // the key of the download link
      id: false,
      createdAt: true,
      userId: false,
      // names the staff member who started the export
      triggeredBy: false,
      completedAt: true,
      openedAt: true,
      downloadedAt: true,
      expiresAt: true,
    },
  },
  // Addons on the subject's pictures, exported with the addon's name
  addonsPicturesRelations: {
    file: 'pictureAddons',
    subject: null,
    columns: {
      id: true,
      pictureId: true,
      addonId: true,
      // typed by the subject when the addon is not in the catalog
      addonString: true,
    },
  },
  // Categories of the subject's blog posts, exported with the category's name
  blogPostCategoriesRelations: {
    file: 'blogPostCategories',
    subject: null,
    columns: {
      id: true,
      createdAt: true,
      postId: true,
      categoryId: true,
    },
  },
  /*
   * The audit log is exported twice: the actions the subject took (actor_id is
   * them) and the actions taken on them by someone else. actor_id is dropped
   * from both: in the first it is the subject themselves, in the second it
   * identifies the moderator who acted, which Art. 15(4) keeps out.
   */
  auditLog: {
    subject: null,
    columns: {
      id: true,
      actorId: false,
      action: true,
      targetType: true,
      targetId: true,
      // exported key by key, see auditMetadataPlan
      metadata: false,
      createdAt: true,
    },
  },

  // Short-lived sign-in secrets, purged after 10 minutes
  authChallenges: false,
  // Internal abuse prevention, not linked to an account
  blocklist: false,

  // Public catalog. added_by is not exported from here, entries a user added
  // are in their audit log.
  addonAircraftTypes: false,
  addonDevelopers: false,
  addonGroups: false,
  addonGroupsAddonsRelations: false,
  addonLinks: false,
  addonRelations: false,
  addons: false,
  addonsAirportsRelations: false,
  addonsFlightsimsRelations: false,
  aircraftManufacturerNames: false,
  aircraftManufacturers: false,
  aircraftTypeModels: false,
  aircraftTypes: false,
  airlineDesignators: false,
  airlineIataCodes: false,
  airlineNames: false,
  airlineRelations: false,
  airlines: false,
  airports: false,
  blogPostCategories: false,
  developerLinks: false,
  developerNames: false,
  developers: false,
  flightsims: false,
} satisfies { [K in keyof SchemaTables]: TableExport<SchemaTables[K]> | false };

/** Tables without a usable user column, each needs its own query. */
export type CustomQueryTable = {
  [K in keyof typeof exportPlan]: (typeof exportPlan)[K] extends {
    subject: null;
  }
    ? K
    : never;
}[keyof typeof exportPlan];

/*
 * metadata is free-form jsonb, so it gets its own verdict per key. Anything
 * naming or numbering another account, and anything that is purely an
 * internal moderation handle, stays out. 'aboutSubject' keeps a key only in
 * entries about the subject: in the actions staff took on other accounts, it
 * would expose those accounts' identifiers.
 */
export const auditMetadataPlan = {
  authorId: false,
  authorUsername: false,
  previewUuid: false,
  pictureId: true,
  rejectionReasons: true,
  // markers found in the subject's own upload
  aiSignals: true,
  failureReason: true,
  imageType: true,
  imageKey: true,
  pendingKey: true,
  vote: true,
  decision: true,
  // always the subject's own username, already in user.json
  username: false,
  // the subject's own roles, mirroring the exported user_roles rows
  rolesAdded: true,
  rolesRemoved: true,
  // internal admin-only badge override, mirrors userRoles.badgeHidden
  badgeHiddenAdded: false,
  badgeHiddenRemoved: false,
  // the subject's own former identifiers, which user.json no longer carries
  previousUsername: 'aboutSubject',
  previousEmail: 'aboutSubject',
  newEmail: 'aboutSubject',
  // counts the subject's own sessions
  sessionsRevoked: true,
  // counts the subject's own passkeys
  passkeysRemoved: true,
  // internal moderation handle
  blocklistTypes: false,
  // internal moderation flag, never surfaced to the author
  ignoreRejectReasons: false,
  // internal moderation flag
  forced: false,
  revokedAcceptance: false,
  // public catalog entry the subject added
  catalogName: true,
  // the subject's own reports, mirroring the exported reports rows
  reportKind: true,
  reportTargetType: true,
} satisfies Record<keyof AuditMetadata, boolean | 'aboutSubject'>;
