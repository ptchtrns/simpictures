/*
 * Catalogue of everything the audit log records. Shared because the GDPR
 * export lambda has to classify every metadata key as exportable or not, and
 * a key added here must break that classification until it is judged.
 */

import type { UserRole } from './roles';

export const AUDIT_ACTIONS = [
  'picture.upload',
  'picture.submit',
  'picture.processed',
  'picture.processing_failed',
  'picture.nsfw_detected',
  'picture.ai_detected',
  'picture.accept',
  'picture.accept_pending_second_opinion',
  'picture.reject',
  'picture.reject_pending_second_opinion',
  'picture.escalate',
  'picture.skip',
  'picture.ignore_reject_reasons',
  'picture.edit',
  // Retired with the category backfill tool; kept so existing log rows resolve.
  'picture.categorize',
  'picture.remove',
  'picture.dequeue',
  'picture.purge_rejected',
  'picture.highlight_vote',
  'picture.highlight_decision',
  'comment.create',
  'comment.edit',
  'comment.delete',
  'user.sign_up',
  'user.profile_update',
  'user.pfp_update',
  'user.banner_update',
  'user.image_processed',
  'user.image_processing_failed',
  'user.image_nsfw_detected',
  'user.image_ingest_superseded',
  'user.roles_update',
  'user.username_change',
  'user.email_change',
  'user.sessions_revoke',
  'user.two_factor_reset',
  'user.blocklist_add',
  'user.gdpr_export_request',
  'airline.create',
  'airline.update',
  'developer.create',
  'developer.update',
  'addon.create',
  'addon.update',
  // Aircraft are addons now; kept so existing log rows resolve.
  'aircraft.create',
  'addon_group.create',
  'addon_group.update',
  'report.create',
  'report.resolve',
  'report.dismiss',
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export type AuditTargetType =
  | 'picture'
  | 'comment'
  | 'user'
  | 'airline'
  | 'developer'
  | 'addon'
  | 'addon_group'
  // Retired aircraft table ID, resolved through addons.legacy_aircraft_id
  | 'aircraft'
  | 'report';

/*
 * Deliberately narrow: no free-form staff commentary (screener notes,
 * highlight vote messages) ever goes in here, because the log is read back
 * both by moderators and — filtered — by GDPR data subjects.
 */
export type AuditMetadata = {
  /** Author of the picture the action was taken on. */
  authorId?: number;
  authorUsername?: string;
  /** Internal preview link used by the moderation panel. */
  previewUuid?: string;
  /** Picture a comment-scoped action happened under. */
  pictureId?: number;
  /** Human-readable rejection reason labels shown to the author. */
  rejectionReasons?: string[];
  /** Whether the escalation override on rejection reasons was set or lifted. */
  ignoreRejectReasons?: boolean;
  /** An admin decided without waiting for the other screeners' votes. */
  forced?: boolean;
  /** An admin rejected a picture that had already been accepted. */
  revokedAcceptance?: boolean;
  /** AI provenance markers the image-process lambda found, e.g. 'c2pa:trainedAlgorithmicMedia'. */
  aiSignals?: string[];
  /** Why a lambda-side image job failed. */
  failureReason?: string;
  /** 'avatar' | 'banner' for profile image actions. */
  imageType?: string;
  /** S3 key of the image being processed. */
  imageKey?: string;
  /** Key the profile was waiting for when a stale ingest arrived. */
  pendingKey?: string;
  vote?: 'for' | 'against';
  decision?: 'highlighted' | 'declined';
  /** Username of the target user, for user-scoped actions. */
  username?: string;
  /** Roles granted and revoked by a moderation panel role change. */
  rolesAdded?: UserRole[];
  rolesRemoved?: UserRole[];
  /** Roles whose badge was hidden or unhidden by a moderator, when changed. */
  badgeHiddenAdded?: UserRole[];
  badgeHiddenRemoved?: UserRole[];
  /** Username the account carried before a moderator renamed it. */
  previousUsername?: string;
  /** E-mail addresses either side of a moderator-made change. */
  previousEmail?: string;
  newEmail?: string;
  /** How many sessions a moderator revoked in one go. */
  sessionsRevoked?: number;
  /** How many passkeys a moderator removed when resetting two-factor. */
  passkeysRemoved?: number;
  /** Which kinds of value a moderator added to the blocklist ('ip', ...). */
  blocklistTypes?: string[];
  /** Name of the airline, developer, addon, group or aircraft a catalog action is about. */
  catalogName?: string;
  /** Kind of a report or request, e.g. 'edit_request'. */
  reportKind?: string;
  /** Type of the entry a report or request is about, e.g. 'picture'. */
  reportTargetType?: string;
};

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  'picture.upload': 'Picture uploaded',
  'picture.submit': 'Picture submitted to queue',
  'picture.processed': 'Submission processed',
  'picture.processing_failed': 'Image processing failed',
  'picture.nsfw_detected': 'NSFW detected',
  'picture.ai_detected': 'AI content detected',
  'picture.accept': 'Picture accepted',
  'picture.accept_pending_second_opinion':
    'Picture accepted (awaiting second opinion)',
  'picture.reject': 'Picture rejected',
  'picture.reject_pending_second_opinion':
    'Picture rejected (awaiting second opinion)',
  'picture.escalate': 'Picture escalated',
  'picture.skip': 'Picture skipped',
  'picture.ignore_reject_reasons':
    "Other screeners' rejection reasons overridden",
  'picture.edit': 'Picture edited',
  'picture.categorize': 'Picture categorized',
  'picture.remove': 'Submission removed',
  'picture.dequeue': 'Submission removed from queue',
  'picture.purge_rejected': 'Rejected picture deleted',
  'picture.highlight_vote': 'Highlight vote cast',
  'picture.highlight_decision': 'Highlight decided',
  'comment.create': 'Comment created',
  'comment.edit': 'Comment edited',
  'comment.delete': 'Comment deleted',
  'user.sign_up': 'User signed up',
  'user.profile_update': 'Profile updated',
  'user.pfp_update': 'Profile picture updated',
  'user.banner_update': 'Profile banner updated',
  'user.image_processed': 'Profile image updated',
  'user.image_processing_failed': 'Profile image processing failed',
  'user.image_nsfw_detected': 'NSFW detected on profile image',
  'user.image_ingest_superseded': 'Profile image replaced before processing',
  'user.roles_update': 'Roles changed',
  'user.username_change': 'Username changed by moderator',
  'user.email_change': 'E-mail changed by moderator',
  'user.sessions_revoke': 'Sessions revoked by moderator',
  'user.two_factor_reset': 'Two-factor reset by moderator',
  'user.blocklist_add': 'Added to the blocklist',
  'user.gdpr_export_request': 'GDPR export requested',
  'airline.create': 'Airline added',
  'airline.update': 'Airline edited',
  'developer.create': 'Developer added',
  'developer.update': 'Developer edited',
  'addon.create': 'Addon added',
  'addon.update': 'Addon edited',
  'aircraft.create': 'Aircraft added',
  'addon_group.create': 'Addon group added',
  'addon_group.update': 'Addon group edited',
  'report.create': 'Report or request filed',
  'report.resolve': 'Report or request resolved',
  'report.dismiss': 'Report or request dismissed',
};
