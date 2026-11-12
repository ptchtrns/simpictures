import { z } from 'zod';

/*
 * Contract of the public API. The route validates with these, the service
 * output is typed by them and the OpenAPI document on /docs/api and
 * /api/v1/public/openapi.json is generated from them, so descriptions here
 * are public documentation. Change the response only additively.
 */

export const PUBLIC_API_PICTURE_COUNT = 4;

export const publicAircraftPicturesQuerySchema = z.object({
  registration: z
    .string({ error: 'Missing registration.' })
    .max(255, { error: 'Invalid registration.' })
    .regex(/[A-Za-z0-9]/, { error: 'Invalid registration.' })
    .meta({
      description:
        'Aircraft registration. Letter case, hyphens, spaces and other separators are ignored, so `D-AIMA`, `d aima` and `DAIMA` return the same pictures.',
      examples: ['D-AIMA'],
    }),
});

export const publicAirportPicturesQuerySchema = z.object({
  icao: z
    .string({ error: 'Missing icao.' })
    .regex(/^[A-Za-z0-9]{4}$/, { error: 'Invalid icao.' })
    .meta({
      description:
        'ICAO code of the airport, any letter case, for example `EDDF`.',
      examples: ['EDDF'],
    }),
});

export const publicPictureSchema = z.object({
  id: z.number().int().meta({ description: 'Picture ID.' }),
  url: z.url().meta({
    description:
      'Picture page on SimPictures. The displayed image must link here.',
  }),
  title: z
    .string()
    .meta({ description: 'Title of the picture, as shown on SimPictures.' }),
  image: z.object({
    full: z.url().meta({ description: 'Full size JPEG.' }),
    small: z.url().meta({
      description: 'Smaller WebP version, suited for thumbnails and lists.',
    }),
  }),
  aspectRatio: z.string().nullable().meta({
    description: 'Aspect ratio of the image, for example `16/9`.',
  }),
  registration: z.string().nullable().meta({
    description:
      'Registration as entered on the picture, which may differ in format from the one you searched for.',
  }),
  aircraft: z.object({
    name: z.string().nullable().meta({
      description:
        'Name of the aircraft type, for example `AIRBUS A-380-800`. `null` when the picture has no aircraft from the SimPictures database.',
    }),
    typeDesignator: z.string().nullable().meta({
      description: 'ICAO type designator, for example `A388`.',
    }),
  }),
  airport: z.object({
    icao: z.string().nullable().meta({
      description: 'ICAO code of the airport where the picture was taken.',
    }),
    name: z.string().nullable().meta({
      description:
        'Airport name. Both airport fields are `null` when the picture is not linked to an airport.',
    }),
  }),
  airline: z.string().nullable().meta({ description: 'Airline name.' }),
  flightsim: z.string().nullable().meta({
    description: 'Flight simulator the picture was taken in.',
  }),
  author: z.object({
    username: z.string().meta({ description: 'Username of the author.' }),
    url: z.url().meta({
      description: 'Profile page of the author on SimPictures.',
    }),
  }),
  license: z.object({
    name: z
      .enum(['CC BY-ND 4.0', 'All Rights Reserved'])
      .meta({ description: 'License chosen by the author.' }),
    url: z.url().nullable().meta({
      description: 'License text, `null` for All Rights Reserved.',
    }),
  }),
  attribution: z
    .string()
    .meta({ description: 'Attribution text to show below the image.' }),
  publishedAt: z.iso.datetime().meta({
    description: 'When the picture was published, in UTC.',
  }),
});

export const publicApiErrorSchema = z.object({
  message: z.string().meta({ description: 'What went wrong.' }),
});

export type PublicPicture = z.infer<typeof publicPictureSchema>;
