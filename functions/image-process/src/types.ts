/** Crop area in pixels on the original uploaded image */
export type CropArea = {
  width: number;
  height: number;
  x: number;
  y: number;
};

/**
 * S3 user metadata keys (all lowercase as stored by S3).
 * Presence of `process: "true"` marks a file for processing.
 * `crop` holds a JSON-serialized CropArea object.
 */
export type S3ObjectMetadata = Record<string, string> & {
  process: string;
  crop: string;
  'image-key': string;
  'image-type': string;
  'user-id': string;
};
