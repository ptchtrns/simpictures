import type { RatioString } from '@simpictures/shared';

/** Crop area in pixels on the original uploaded image */
export type CropArea = {
  width: number;
  height: number;
  x: number;
  y: number;
};

/** Parsed crop data from S3 object metadata */
export type CropData = {
  area: CropArea;
  ratio: RatioString;
};

/**
 * S3 user metadata keys (all lowercase as stored by S3).
 * Presence of `x-amz-meta-process: "true"` marks a file for processing.
 * `x-amz-meta-crop` holds a JSON-serialized CropData object.
 */
export type S3ObjectMetadata = Record<string, string> & {
  'x-amz-meta-process'?: string;
  'x-amz-meta-crop'?: string;
};
