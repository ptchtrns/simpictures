/*
 * `description` is a short plain-text line for tooltips next to the label.
 * `details` is optional markdown for the guidelines page, which falls back to
 * `description` when absent.
 */
export const rejectionReasonGroups = [
  {
    id: 'general',
    label: 'General',
    column: 'left' as const,
    reasons: [
      {
        id: 'not-fs-screenshot',
        label: 'Not a flight simulator screenshot',
        description:
          'Submission is not a screenshot of a flight simulator, or does not relate to flight simulation.',
        active: true,
      },
      {
        id: 'duplicate',
        label: 'Duplicate',
        description:
          'An identical or near-identical screenshot has already been accepted by this author.',
        active: true,
      },
      {
        id: 'suspected-unoriginal',
        label: 'Suspected unoriginal content',
        description: "Screenshot may not be the author's own work.",
        details:
          'Screenshot may not have been taken by the author, or may have been uploaded without permission from the original creator. Requires further investigation or clarification from the author.',
        active: true,
      },
      {
        id: 'inaccurate-metadata',
        label: 'Inaccurate metadata',
        description:
          'Required metadata fields are missing, incomplete, or inaccurate.',
        active: true,
      },
      {
        id: 'inaccurate-livery',
        label: 'Inaccurate livery',
        description:
          'Livery does not match the stated airline, registration or era.',
        details:
          'The livery on the aircraft does not match the airline, registration or era stated in the metadata, or is a fictional livery presented as a real one.',
        active: true,
      },
      {
        id: 'intentionally-bad',
        label: 'Intentionally bad',
        description:
          'Screenshot appears deliberately low quality or is intended to portray an addon negatively.',
        active: true,
      },
      {
        id: 'pirated-content',
        label: 'Pirated content',
        description: 'Contains pirated or illegally modified addons.',
        details:
          'Screenshot contains addons obtained through piracy, addons with pirated elements, or illegally modified addons.',
        active: true,
      },
      {
        id: 'ui-overlay',
        label: 'UI/overlay/watermark',
        description:
          'Contains UI elements, aircraft labels or a custom watermark.',
        details:
          'Screenshot contains overlays, windows, or other user interface elements, including aircraft labels, or a custom watermark added by author outside of SimPictures UI. Exception: product-related licensing marks (e.g., Prepar3D License mark).\n\n![UI/overlay/watermark examples](https://cdn.simpictures.com/docs/guidelines/ui.webp)',
        active: true,
      },
      {
        id: 'bad-watermark',
        label: 'Bad watermark setting',
        description: 'Watermark is too prominent or distracting.',
        details:
          "Watermark is too prominent or distracting.\n\n- A. Watermark obstructs the aircraft or other key subject of the photo.\n- B. Watermark covers important details in the image.\n- C. Watermark draws too much attention, pulling focus away from the photo itself.\n\nAdjust the watermark's size, position, or transparency in settings.\n\n![Bad watermark setting examples](https://cdn.simpictures.com/docs/guidelines/watermark.webp)",
        active: true,
      },
      {
        id: 'not-real-life-aviation',
        label: 'Not real-life aviation',
        description: 'Does not accurately represent real-life aviation.',
        details:
          'Screenshot does not accurately represent real-life aviation.\n\n- A. Livery or registration does not exist or has not existed in real life.\n- B. Airline does not operate this aircraft type or registration in real life.\n- C. Route is not realistic for the airline or aircraft.\n- D. Aircraft is not operated safely or within its limits.\n- E. Aircraft has an unrealistic configuration (for example wrong engine type).',
        active: true,
      },
      {
        id: 'overprocessed',
        label: 'Overprocessed',
        description:
          'Screenshot was overprocessed or manipulated, producing an unnatural or heavily altered result.',
        active: true,
      },
      {
        id: 'ai',
        label: 'AI generated or enhanced',
        description:
          'Screenshot was generated using AI or is noticeably AI-enhanced.',
        active: true,
      },
      {
        id: 'community-guidelines',
        label: 'Community guidelines violation',
        description:
          'Screenshot or metadata violates the community guidelines.',
        details:
          'Screenshot or submission metadata violates the community guidelines (section 2), including but not limited to political statements, offensive imagery, hate speech, or other inappropriate content.',
        active: true,
      },
      {
        id: 'sensitive-region',
        label: 'Sensitive region',
        description: 'Depicts a politically sensitive or war-affected region.',
        details:
          'Screenshots depicting politically sensitive or war-affected regions are not allowed, unless the screenshot represents current or historical civil flight operations conducted in real life. Each situation is evaluated individually.',
        active: true,
      },
      {
        id: 'wrong-category',
        label: 'Wrong category',
        description:
          'The assigned category does not match the content of the screenshot.',
        active: true,
      },
      {
        id: 'no-category',
        label: 'No applicable category',
        description: 'The screenshot does not fit any available category.',
        active: true,
      },
      {
        id: 'addon-not-supported',
        label: 'Aircraft/addon not supported',
        description: 'Addon cannot be added to the database.',
        details:
          'Specified addon cannot be added to the database. This can be due to addon quality, copyright or other reasons.',
        active: true,
      },
      {
        id: 'custom',
        label: 'Custom reason',
        description:
          'None of the listed reasons fit. The author reads your text as written, so keep it about the picture.',
        active: true,
      },
    ],
  },
  {
    id: 'framing',
    label: 'Framing',
    column: 'right' as const,
    reasons: [
      {
        id: 'bad-composition',
        label: 'Bad composition',
        description:
          'Spacing around the aircraft is unequal, or the framing choice does not suit the subject.',
        details:
          'Spacing around the aircraft is unequal, or the framing choice does not suit the subject.\n\n![Bad composition examples](https://cdn.simpictures.com/docs/guidelines/bad_composition.webp)',
        active: true,
      },
      {
        id: 'bad-centering',
        label: 'Bad centering',
        description: 'Aircraft is not centered in the frame.',
        details:
          'Aircraft is not centered in the frame.\n\n![Bad centering examples](https://cdn.simpictures.com/docs/guidelines/bad_centering.webp)',
        active: true,
      },
      {
        id: 'bad-cropping',
        label: 'Bad cropping',
        description: 'Cropping leaves unused space or removes useful context.',
        details:
          'Image is cropped in a way that leaves unused space or removes useful context around the aircraft, without cutting off the subject itself.',
        active: true,
      },
      {
        id: 'cut-off',
        label: 'Cut off',
        description: 'Aircraft is cut off by the image boundary.',
        details:
          'Aircraft is cut off by the image boundary.\n\n![Cut off examples](https://cdn.simpictures.com/docs/guidelines/cut_off.webp)',
        active: true,
      },
      {
        id: 'too-far',
        label: 'Too far',
        description: 'Aircraft occupies only a small part of the frame.',
        details:
          'Aircraft occupies a small part of the frame, with a large empty area around it.',
        active: true,
      },
      {
        id: 'fov-too-wide',
        label: 'FOV too wide',
        description:
          "Field of view is too wide, causing visible distortion of the aircraft's proportions.",
        active: true,
      },
      {
        id: 'bad-leveling',
        label: 'Bad leveling',
        description: 'Horizon is not level.',
        details:
          "Horizon is not level. Picture must be leveled by the horizon, not the aircraft's pitch.",
        active: true,
      },
      {
        id: 'obstruction',
        label: 'Obstruction',
        description:
          'Subject is partially or fully obstructed by another object.',
        active: true,
      },
      {
        id: 'bad-angle',
        label: 'Bad angle',
        description: 'Viewpoint does not present the aircraft clearly.',
        details:
          'Viewpoint does not present the aircraft clearly, for example a steep overhead or tail-on view with little detail visible.',
        active: true,
      },
    ],
  },
  {
    id: 'sharpness',
    label: 'Sharpness',
    column: 'right' as const,
    reasons: [
      {
        id: 'blurry-soft',
        label: 'Blurry/soft',
        description: 'Screenshot is blurry or lacks sufficient sharpness.',
        active: true,
      },
      {
        id: 'oversharpened',
        label: 'Oversharpened',
        description:
          'Screenshot has been oversharpened, producing harsh or unnatural edges.',
        active: true,
      },
    ],
  },
  {
    id: 'lighting',
    label: 'Lighting',
    column: 'right' as const,
    reasons: [
      {
        id: 'backlit',
        label: 'Backlit',
        description:
          'Sun is behind the aircraft, leaving it dark or silhouetted.',
        details:
          'Light source (sun) is positioned behind the aircraft, causing the subject to appear dark or silhouetted against a bright background.\n\n![Backlit examples](https://cdn.simpictures.com/docs/guidelines/backlit.webp)',
        active: true,
      },
      {
        id: 'bad-lighting',
        label: 'Bad lighting',
        description: 'Lighting makes the subject hard to make out.',
        details:
          'Lighting makes the subject hard to make out.\n\n![Bad lighting examples](https://cdn.simpictures.com/docs/guidelines/bad_lighting.webp)',
        active: true,
      },
      {
        id: 'too-bright',
        label: 'Too bright/overexposed',
        description:
          'Screenshot is overexposed or too bright, washing out detail in the subject.',
        active: true,
      },
      {
        id: 'too-dark',
        label: 'Too dark/underexposed',
        description:
          'Screenshot is underexposed or too dark to clearly show the subject.',
        active: true,
      },
      {
        id: 'bad-contrast',
        label: 'Bad contrast',
        description:
          'Contrast is too low to separate the subject from the background.',
        details:
          'Screenshot has insufficient contrast, making the subject difficult to distinguish from the background.',
        active: true,
      },
      {
        id: 'oversaturated',
        label: 'Oversaturated',
        description:
          'Colors are unnaturally intense or saturated, giving the screenshot an artificial look.',
        active: true,
      },
    ],
  },
  {
    id: 'quality',
    label: 'Quality',
    column: 'right' as const,
    reasons: [
      {
        id: 'bad-quality',
        label: 'Bad quality',
        description:
          'Screenshot does not meet the minimum visual or technical quality standard.',
        active: true,
      },
      {
        id: 'low-graphics',
        label: 'Low graphics settings',
        description: 'Taken with low simulator graphics settings.',
        details:
          'Screenshot was taken with low simulator graphics settings, resulting in visibly reduced texture quality, shadows, or level of detail.',
        active: true,
      },
      {
        id: 'low-quality-scenery',
        label: 'Low quality scenery',
        description: 'Scenery or airport is low detail or inaccurate.',
        details:
          'Scenery or airport addon renders with low-detail textures or models, or differs noticeably from the real-world location.',
        active: true,
      },
    ],
  },
] as const;

export type RejectionReasonGroup = (typeof rejectionReasonGroups)[number];
export type RejectionReasonId =
  (typeof rejectionReasonGroups)[number]['reasons'][number]['id'];

export const rejectionReasonIds = rejectionReasonGroups.flatMap((group) =>
  group.reasons.map((reason) => reason.id),
) as [RejectionReasonId, ...RejectionReasonId[]];

export function getRejectionReasonLabel(id: string): string {
  for (const group of rejectionReasonGroups) {
    const reason = group.reasons.find((r) => r.id === id);
    if (reason) return reason.label;
  }
  return id;
}

/*
 * Not a reason of its own — a marker that this screener wrote the reason by
 * hand, in `picture_screenings.custom_reason`.
 */
export const CUSTOM_REJECTION_REASON_ID = 'custom';

export const CUSTOM_REJECTION_REASON_MAX_LENGTH = 500;

/**
 * The rejection lines the author is shown, built from every screener who
 * rejected the picture.
 *
 * The 'custom' id is dropped: it is a marker, and its label ('Custom reason')
 * would tell the author nothing. The free texts take its place, whitespace
 * collapsed because the author reads them as one bullet each, and deduplicated
 * case-insensitively because two screeners rejecting for the same unlisted
 * reason tend to write the same sentence.
 */
export function buildRejectionLines(
  reasonIds: string[],
  customReasons: (string | null | undefined)[],
): string[] {
  const labels = reasonIds
    .filter((id) => id !== CUSTOM_REJECTION_REASON_ID)
    .map(getRejectionReasonLabel);

  const customLines = new Map<string, string>();
  for (const text of customReasons) {
    const collapsed = text?.replace(/\s+/g, ' ').trim();
    if (collapsed) customLines.set(collapsed.toLowerCase(), collapsed);
  }

  return [...labels, ...customLines.values()];
}

export function getRejectionReasonDescription(
  idOrLabel: string,
): string | undefined {
  for (const group of rejectionReasonGroups) {
    const reason = group.reasons.find(
      (r) => r.id === idOrLabel || r.label === idOrLabel,
    );
    if (reason) return reason.description;
  }
  return undefined;
}
