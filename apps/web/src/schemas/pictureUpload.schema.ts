import { getRatioInfo } from '@simpictures/shared';
import { z } from 'zod';
import {
  aircraftRefine,
  idOrCustomRefine,
  locationAndDepartureRefine,
  pictureUploadBaseSchema,
} from './pictureBase.schema';

export const pictureSubmitSchema = pictureUploadBaseSchema
  .superRefine(aircraftRefine)
  .superRefine(locationAndDepartureRefine)
  .superRefine(idOrCustomRefine)
  .transform((data) => {
    const aspectRatio = getRatioInfo(data.crop.width / data.crop.height).ratio;

    return { ...data, aspectRatio };
  });

export type PictureSubmitPayload = z.infer<typeof pictureSubmitSchema>;

export const pictureUploadSchema = pictureUploadBaseSchema
  .pick({ crop: true, imageMimeType: true })
  .transform((data) => {
    const aspectRatio = getRatioInfo(data.crop.width / data.crop.height).ratio;

    return { ...data, aspectRatio };
  });

export type PictureUploadPayload = z.infer<typeof pictureUploadSchema>;

/*
 * Block time is optional everywhere: not every flight has (or needs) one
 * recorded, so neither draft saves nor queue submission should require it.
 */
const optionalBlockTimeSchema = z
  .union([pictureUploadBaseSchema.shape.blockTime, z.literal('')])
  .nullish();

/*
 * Draft save: the picture already exists (created at the initial image
 * upload step), so no crop/imageMimeType here. Fields that are required for
 * queue submission are relaxed to optional/nullable, since a draft can be
 * saved half-filled.
 */
export const pictureDraftSchema = pictureUploadBaseSchema
  .omit({ crop: true, imageMimeType: true })
  .extend({
    flightsim: pictureUploadBaseSchema.shape.flightsim.nullish(),
    category: pictureUploadBaseSchema.shape.category.nullish(),
    subcategory: pictureUploadBaseSchema.shape.subcategory.nullish(),
    blockTime: optionalBlockTimeSchema,
    license: pictureUploadBaseSchema.shape.license.nullish(),
  })
  .superRefine(idOrCustomRefine);

export type PictureDraftPayload = z.infer<typeof pictureDraftSchema>;

/*
 * Queue submission: same shape as the original upload's metadata half, minus
 * crop/imageMimeType which were already resolved at the initial upload step.
 */
export const pictureQueueSchema = pictureUploadBaseSchema
  .omit({ crop: true, imageMimeType: true })
  .extend({
    blockTime: optionalBlockTimeSchema,
  })
  .superRefine(aircraftRefine)
  .superRefine(locationAndDepartureRefine)
  .superRefine(idOrCustomRefine);

export type PictureQueuePayload = z.infer<typeof pictureQueueSchema>;
