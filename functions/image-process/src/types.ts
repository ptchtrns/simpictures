import {
  WatermarkVariant,
  ImageType,
  HistogramBins,
} from '@simpictures/shared';

export type CropArea = {
  width: number;
  height: number;
  x: number;
  y: number;
};

export type S3ObjectMetadata = Record<string, string> & {
  process: string;
  crop: string;
  'image-key': string;
  'image-type': string;
  'user-id': string;
  environment: string;
};

export type WatermarkPayload = {
  image: string;
  x: number;
  y: number;
  scale: number;
  opacity: number;
  variant: WatermarkVariant;
};

export type IngestPayload =
  | {
      image_key: string;
      image_type: ImageType;
      user_id?: string;
      processing_failed: true;
      failure_reason: 'invalid_format' | 'processing_error';
    }
  | {
      image_key: string;
      image_type: 'picture';
      blurhash: string;
      inappropriate_detected: boolean;
      accent_color: string | null;
      histogram: HistogramBins;
      ai_signals: string[];
      processing_failed?: false;
    }
  | {
      image_key: string;
      image_type: 'avatar' | 'banner';
      user_id: string;
      blurhash: string;
      inappropriate_detected: boolean;
      processing_failed?: false;
    };

export type TranscodeResult = {
  fullJpeg: Buffer;
  lowWebp: Buffer;
  rawPixels: Buffer;
  rawInfo: { width: number; height: number };
};
