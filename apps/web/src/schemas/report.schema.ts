import { z } from 'zod';

export const REPORT_TARGET_TYPES = [
  'picture',
  'comment',
  'user',
  'addon',
  'airline',
  'developer',
] as const;

export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export const REPORT_KINDS = [
  { value: 'guidelines_violation', label: 'Guidelines violation' },
  { value: 'edit_request', label: 'Edit request' },
  { value: 'deletion_request', label: 'Deletion request' },
  { value: 'rejection_appeal', label: 'Rejection appeal' },
] as const;

export type ReportKind = (typeof REPORT_KINDS)[number]['value'];

export const REPORT_STATUSES = [
  { value: 'open', label: 'Open' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'dismissed', label: 'Dismissed' },
] as const;

export type ReportStatus = (typeof REPORT_STATUSES)[number]['value'];

// Mirrors the reports_kind_allowed_for_target constraint
export const REPORT_KINDS_BY_TARGET: Record<
  ReportTargetType,
  readonly ReportKind[]
> = {
  picture: [
    'guidelines_violation',
    'edit_request',
    'deletion_request',
    'rejection_appeal',
  ],
  comment: ['guidelines_violation'],
  user: ['guidelines_violation'],
  addon: ['guidelines_violation', 'edit_request'],
  airline: ['guidelines_violation', 'edit_request'],
  developer: ['guidelines_violation', 'edit_request'],
};

export const REPORT_MESSAGE_MAX = 1000;

export const createReportSchema = z
  .object({
    kind: z.enum(REPORT_KINDS.map(({ value }) => value)),
    targetType: z.enum(REPORT_TARGET_TYPES),
    targetId: z.number().int().positive(),
    message: z
      .string()
      .trim()
      .min(10, { message: 'Message should be at least 10 characters long' })
      .max(REPORT_MESSAGE_MAX, {
        message: `Message must be ${REPORT_MESSAGE_MAX} or less characters long`,
      }),
  })
  .refine(
    (data) => REPORT_KINDS_BY_TARGET[data.targetType].includes(data.kind),
    {
      message: 'This kind of report is not available here',
      path: ['kind'],
    },
  );

export type CreateReportInput = z.infer<typeof createReportSchema>;

export const resolveReportSchema = z.object({
  status: z.enum(['resolved', 'dismissed']),
  note: z
    .string()
    .trim()
    .max(REPORT_MESSAGE_MAX, {
      message: `Note must be ${REPORT_MESSAGE_MAX} or less characters long`,
    })
    .optional(),
});

export type ResolveReportInput = z.infer<typeof resolveReportSchema>;
