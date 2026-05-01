import type { S3Event } from 'aws-lambda';
import type { WatermarkPayload } from './types';
import { optimize } from './optimize';
import { applyWatermarkToImage } from './applyWatermark';

// Something
export const handler = async (
  event: S3Event | WatermarkPayload,
): Promise<void> => {
  if ('Records' in event) {
    await Promise.all(event.Records.map(optimize));
  } else {
    await applyWatermarkToImage(event);
  }
};
